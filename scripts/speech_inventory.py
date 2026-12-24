"""Approved Dutch tap-word recordings, keyed by their browser lookup value."""
import hashlib
import json
import re
import subprocess
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PROVIDER = "openai"
SPEECH_PATH = "/v1/audio/speech"
MODEL = "gpt-4o-mini-tts"
VOICE = "marin"
RESPONSE_FORMAT = "mp3"
INSTRUCTIONS = (
    "Speak warmly, clearly, and encouragingly in Dutch for young children. "
    "Use a calm, moderate pace. Sound friendly and proud, never rushed or harsh. "
    "Say only the supplied Dutch word, once, in isolation. "
    "Pronounce it as a Dutch word, without spelling it out or adding a phrase."
)
NARRATION_INSTRUCTIONS = (
    "Read the supplied Dutch text naturally and clearly for young beginning readers. "
    "Use a calm pace and pronounce all the words in order. Say only the supplied text."
)
SENTENCE_PREFIX = "sentence:"
PROFILE = {
    "format": RESPONSE_FORMAT,
    "sample_rate_hz": 24000,
    "bit_rate_bps": 128000,
    "channels": 1,
}

WORDS = {
    "de-kat-op-de-maan": (
        "boom boot daar dak dat de een eet het hoor hop ik in is kat koek maan maar mat "
        "moe mok naar nee oor op pak poot raam rook roos tas van vis wat zee zit zoet"
    ),
    "de-maan-in-de-pan": "daar dat de een het ik in is maan maar mat mok nee op pak roos wat zit",
    "pim-met-de-pet": (
        "aan ben boe daar dat de dit een eet en hap hee het hoe is je kan kip koek maar me "
        "met mus ook op pet pim ruk tak te van ver waar was wat zet zit zoek"
    ),
    "wat-zit-in-de-zak": "daar dat de een het hoor hop ik in is kat maar mat nee oor op wat zit",
}


def clean_word(text: str) -> str:
    """Match cleanWord in the book's util.js for strings."""
    return re.sub(r"[^a-zà-ÿ'-]", "", text.lower())


@lru_cache(maxsize=None)
def spoken_text(book: str) -> dict:
    return json.loads(subprocess.check_output([
        "node", ROOT / "scripts" / "extract-spoken-text.js", ROOT / "books" / book,
    ], text=True))


def inventory(book: str) -> dict[str, str]:
    words = WORDS[book].split()
    entries = {clean_word(word): word for word in words}
    if "" in entries or len(entries) != len(words):
        raise ValueError(f"{book}: empty or duplicate clip key")
    words_in_book = {clean_word(word) for word in spoken_text(book)["words"]} - {""}
    return {key: key for key in sorted(entries.keys() | words_in_book)}


def clip_inventory(book: str) -> dict[str, str]:
    entries = inventory(book)
    entries.update({SENTENCE_PREFIX + line: line for line in sorted(spoken_text(book)["sentences"])})
    return entries


def clip_filename(key: str) -> str:
    if key.startswith(SENTENCE_PREFIX):
        return "line-" + hashlib.sha256(key.encode()).hexdigest() + ".mp3"
    return key + ".mp3"


def generation() -> dict:
    return {
        "provider": PROVIDER,
        "endpoint": f"POST {SPEECH_PATH}",
        "model": MODEL,
        "voice": VOICE,
        "instructions": INSTRUCTIONS,
        "narration_instructions": NARRATION_INSTRUCTIONS,
        "locale": "nl-NL",
    }
