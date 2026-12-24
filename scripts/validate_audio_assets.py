"""Validate the static voice pack and its exact embedded word map."""
import argparse
import json
import os
from pathlib import Path

from build_manifest import read_json, read_pack
from speech_inventory import ROOT, WORDS

def validate(book: str, folder: Path) -> dict:
    embedded = read_pack(book, folder / "audio")
    if read_json(folder / "src" / "words.json") != embedded:
        raise ValueError(f"{book}: src/words.json differs from the validated MP3s")
    return embedded


def load_for_build(book: str, folder: Path) -> dict:
    if os.environ.get("AVI_SILENT_PREVIEW") == "1" and not (folder / "audio").exists():
        return {"clips": {}, "generated": False}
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
                print(f"{book}: {len(validate(book, folder))} verified speech recordings")
        except (OSError, ValueError) as exc:
            parser.exit(1, f"{exc}\n")


if __name__ == "__main__":
    main()
