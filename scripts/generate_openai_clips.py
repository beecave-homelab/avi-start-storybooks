"""Generate Dutch offline word recordings using OPENAI_API_KEY from the environment."""
import argparse
import fcntl
import json
import os
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

from build_manifest import describe_clip, json_bytes, manifest_for, read_manifest, write_atomic
from speech_inventory import (
    INSTRUCTIONS, MODEL, NARRATION_INSTRUCTIONS, RESPONSE_FORMAT, ROOT, SENTENCE_PREFIX,
    SPEECH_PATH, VOICE, WORDS, clip_filename, clip_inventory,
)

ENDPOINT = f"https://api.openai.com{SPEECH_PATH}"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def synthesize(word: str, api_key: str, *, instructions=INSTRUCTIONS) -> bytes:
    request = Request(
        ENDPOINT,
        data=json.dumps({
            "model": MODEL,
            "voice": VOICE,
            "input": word,
            "response_format": RESPONSE_FORMAT,
            "instructions": instructions,
        }).encode("utf-8"),
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
    )
    try:
        with build_opener(NoRedirect()).open(request, timeout=60) as response:
            return response.read()
    except HTTPError as exc:
        raise ValueError(f"OpenAI returned HTTP {exc.code}") from None
    except (URLError, TimeoutError, OSError):
        raise ValueError("could not complete the OpenAI audio request") from None


def existing_clip(key, word, path, clips):
    try:
        data = path.read_bytes()
        if json_bytes(clips.get(key)) == json_bytes(describe_clip(key, word, data)):
            return data
    except (OSError, ValueError):
        pass
    return None


def generate_book(book, ids, only_missing, api_key, recordings):
    folder = ROOT / "books" / book
    audio = folder / "audio"
    manifest_path = audio / "manifest.json"
    # Serialize writers for the same book. The OS releases the lock on exit,
    # including if an interrupted generation leaves an unpinned MP3 behind.
    directory = os.open(folder, os.O_RDONLY)
    try:
        fcntl.flock(directory, fcntl.LOCK_EX)
        clips = read_manifest(book, audio) if manifest_path.exists() else {}
        inventory = clip_inventory(book)
        for key, word in inventory.items():
            if ids and key not in ids:
                continue
            path = audio / clip_filename(key)
            data = existing_clip(key, word, path, clips) if only_missing else None
            if data is not None:
                recordings.setdefault(key, data)
                continue
            if key not in recordings:
                if not api_key:
                    raise ValueError("OPENAI_API_KEY is missing from the environment")
                instructions = NARRATION_INSTRUCTIONS if key.startswith(SENTENCE_PREFIX) else INSTRUCTIONS
                recordings[key] = synthesize(word, api_key, instructions=instructions)
            data = recordings[key]
            clips[key] = describe_clip(key, word, data)
            audio.mkdir(exist_ok=True)
            write_atomic(path, data)
            write_atomic(manifest_path, json_bytes(manifest_for(book, clips), indent=2))
            print(f"{book}/{key}: pinned recording", flush=True)

        # Only a complete run owns the whole inventory. Keep the old manifest
        # until removal succeeds so an interrupted cleanup can be retried.
        retired = clips.keys() - inventory.keys() if not ids else set()
        active_files = {clip_filename(key) for key in inventory}
        for key in retired:
            name = clip_filename(key)
            if name in active_files or os.path.basename(name) != name or clips[key].get("file") != name:
                raise ValueError("invalid retired clip filename")
            path = audio / name
            if path.exists() and existing_clip(key, clips[key]["text"], path, clips) is None:
                raise ValueError(f"refusing to remove modified recording {name}")
            path.unlink(missing_ok=True)
            del clips[key]
            print(f"{book}/{key}: removed retired clip", flush=True)
        if retired:
            write_atomic(manifest_path, json_bytes(manifest_for(book, clips), indent=2))
    finally:
        os.close(directory)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("books", nargs="*", metavar="book")
    parser.add_argument("--only-missing", action="store_true", help="reuse intact, manifest-pinned recordings")
    parser.add_argument("--ids", nargs="+", help="select word keys from a single book")
    args = parser.parse_args()
    books = args.books or list(WORDS)
    for book in books:
        if book not in WORDS:
            parser.error(f"unknown book: {book}")
    if args.ids and (
        len(books) != 1 or set(args.ids) - clip_inventory(books[0]).keys()
    ):
        parser.error("--ids requires one book and valid clip keys for that book")

    api_key = os.environ.get("OPENAI_API_KEY", "").strip()
    # All books use the same voice, instructions and audio profile.
    recordings = {}
    for book in books:
        try:
            generate_book(book, args.ids, args.only_missing, api_key, recordings)
        except (OSError, ValueError) as exc:
            parser.exit(1, f"{book}: {exc}\n")


if __name__ == "__main__":
    main()
