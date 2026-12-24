"""Build the embedded word map from a complete, validated OpenAI manifest."""
import argparse
import hashlib
import json
import os
import tempfile
from base64 import b64encode
from pathlib import Path

from speech_inventory import PROFILE, ROOT, WORDS, clip_filename, clip_inventory, generation


def read_json(path: Path):
    def unique_keys(pairs):
        obj = dict(pairs)
        if len(obj) != len(pairs):
            raise ValueError(f"{path}: duplicate JSON key")
        return obj

    return json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=unique_keys)


def write_atomic(path: Path, data: bytes) -> None:
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as file:
        temporary = Path(file.name)
        try:
            file.write(data)
            file.close()
            os.replace(temporary, path)
        finally:
            temporary.unlink(missing_ok=True)


def json_bytes(data, *, indent=None) -> bytes:
    return (json.dumps(data, ensure_ascii=False, sort_keys=True, indent=indent) + "\n").encode()


def verify_mp3(data: bytes) -> None:
    """Check all MPEG-2 Layer III frames against the OpenAI CBR mono profile."""
    offset = 0
    if data.startswith(b"ID3"):
        if len(data) < 10 or any(byte & 0x80 for byte in data[6:10]):
            raise ValueError("invalid MP3 ID3 header")
        tag_size = 0
        for byte in data[6:10]:
            tag_size = (tag_size << 7) | byte
        offset = 10 + tag_size
        if data[3] == 4 and data[5] & 0x10:
            offset += 10

    if offset + 384 > len(data):
        raise ValueError("missing MP3 frames")
    while offset < len(data):
        header = data[offset:offset + 4]
        if (
            len(header) != 4
            or header[0] != 0xff
            or header[1] & 0xfe != 0xf2  # MPEG-2, Layer III
            or header[2] & 0xfc != 0xc4  # 128 kbps, 24 kHz
            or header[3] & 0xc0 != 0xc0  # mono
        ):
            raise ValueError("expected MP3 at 24 kHz, 128 kbps CBR, mono")
        offset += 384 + ((header[2] >> 1) & 1)
    if offset != len(data):
        raise ValueError("truncated MP3 frame")


def describe_clip(key: str, word: str, data: bytes) -> dict:
    verify_mp3(data)
    return {
        "file": clip_filename(key),
        "text": word,
        "bytes": len(data),
        "sha256": hashlib.sha256(data).hexdigest(),
        **PROFILE,
    }


def manifest_for(book: str, clips: dict) -> dict:
    return {"version": 2, "book": book, "generation": generation(), "clips": clips}


def read_manifest(book: str, audio: Path) -> dict:
    manifest = read_json(audio / "manifest.json")
    if not isinstance(manifest, dict) or not isinstance(manifest.get("clips"), dict):
        raise ValueError(f"{book}: invalid audio manifest")
    if json_bytes(manifest) != json_bytes(manifest_for(book, manifest["clips"])):
        raise ValueError(f"{book}: unexpected audio manifest version, book or generation settings")
    return manifest["clips"]


def read_pack(book: str, audio: Path) -> dict[str, str]:
    words = clip_inventory(book)
    clips = read_manifest(book, audio)
    if clips.keys() != words.keys():
        raise ValueError(f"{book}: manifest clip keys differ from the speech inventory")
    if {path.name for path in audio.glob("*.mp3")} != {clip_filename(key) for key in words}:
        raise ValueError(f"{book}: MP3 files differ from the speech inventory")
    embedded = {}
    for key, word in words.items():
        data = (audio / clip_filename(key)).read_bytes()
        try:
            expected = describe_clip(key, word, data)
        except ValueError as exc:
            raise ValueError(f"{book}/{key}: {exc}") from exc
        if json_bytes(clips[key]) != json_bytes(expected):
            raise ValueError(f"{book}/{key}: MP3 hash or metadata differs from the manifest")
        embedded[key] = b64encode(data).decode("ascii")
    return embedded


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("books", nargs="*", metavar="book")
    args = parser.parse_args()
    for book in args.books or WORDS:
        if book not in WORDS:
            parser.error(f"unknown book: {book}")
        folder = ROOT / "books" / book
        try:
            embedded = read_pack(book, folder / "audio")
            write_atomic(folder / "src" / "words.json", json_bytes(embedded))
        except (OSError, ValueError) as exc:
            parser.exit(1, f"{exc}\n")
        print(f"{book}: embedded {len(embedded)} speech recordings")


if __name__ == "__main__":
    main()
