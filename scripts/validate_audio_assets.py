"""Validate the static voice pack and its exact embedded word map."""
import argparse
import hashlib
import json
from pathlib import Path

from build_manifest import read_json, read_pack
from speech_inventory import ROOT, WORDS

# These three pre-migration maps have no provider metadata. During rollout only
# these exact snapshots can build without a pack, and never get the AI label.
LEGACY_SHA256 = {
    "de-kat-op-de-maan": "bdd970c62d482e0f0b96fdae7f5aaa68035343b65c51518ab5921c042a0f1367",
    "de-maan-in-de-pan": "822027c46787e14549ce8a96c9604fdce4592b5acce2804b89473faeec2142c2",
    "wat-zit-in-de-zak": "46f02864b373cb46ec6c830aba54e7c3457787f34e2b232e22ba40c90646019b",
}


def validate(book: str, folder: Path) -> dict:
    embedded = read_pack(book, folder / "audio")
    if read_json(folder / "src" / "words.json") != embedded:
        raise ValueError(f"{book}: src/words.json differs from the validated MP3s")
    return embedded


def load_for_build(book: str, folder: Path) -> dict:
    audio = folder / "audio"
    words = folder / "src" / "words.json"
    if not audio.exists():
        if book == "pim-met-de-pet" and not words.exists():
            return {"clips": {}, "generated": False}
        if words.is_file() and hashlib.sha256(words.read_bytes()).hexdigest() == LEGACY_SHA256.get(book):
            return {"clips": read_json(words), "generated": False}
    return {"clips": validate(book, folder), "generated": True}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("books", nargs="*", metavar="book")
    parser.add_argument("--bundle", action="store_true", help="emit the validated inputs for the Node build")
    args = parser.parse_args()
    books = args.books or WORDS
    if args.bundle and len(books) != 1:
        parser.error("--bundle requires a single book")
    for book in books:
        if book not in WORDS:
            parser.error(f"unknown book: {book}")
        folder = ROOT / "books" / book
        try:
            if args.bundle:
                print(json.dumps(load_for_build(book, folder), ensure_ascii=False))
            else:
                print(f"{book}: {len(validate(book, folder))} verified word recordings")
        except (OSError, ValueError) as exc:
            parser.exit(1, f"{exc}\n")


if __name__ == "__main__":
    main()
