#!/usr/bin/env python3
"""Check a Dutch story draft against the avi start reading-level rules.

avi start is the first reading level of Dutch group 3. A text at this level uses
lower-case letters only and short, phonetically regular one-syllable words. This
script checks every word of a draft before any book code is written.

Usage:

    python3 scripts/avi_check.py story.txt
    python3 scripts/avi_check.py --json story.txt
    cat story.txt | python3 scripts/avi_check.py

Input format: one sentence per line. Blank lines separate pages, lines that
start with ``#`` are page headers or comments and are ignored.

Exit codes: 0 when every word passes, 1 when problems are found, 2 on a usage or
input error.

"""

from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import asdict, dataclass, field
from pathlib import Path

DEFAULT_MAX_LETTERS = 4
DEFAULT_MAX_WORDS = 5
# Letters taught in the first reading cores (kern start up to and including kern 4
# of "veilig leren lezen"): i k m s | p aa r e v | n t ee b oo | d oe z ij h | w o a u j.
# The diphthong ij is left out on purpose, as are l, g, f and c (later cores).
DEFAULT_LETTERS = frozenset("abdehijkmnoprstuvwz")
DEFAULT_VOWELS = ("aa", "ee", "oo", "oe")
# Multi-letter vowel spellings of Dutch; the ones outside DEFAULT_VOWELS arrive later.
KNOWN_VOWEL_TEAMS = (
    "aai",
    "ooi",
    "oei",
    "aa",
    "ee",
    "oo",
    "uu",
    "eu",
    "ie",
    "oe",
    "ui",
    "ij",
    "ei",
    "ou",
    "au",
)
SINGLE_VOWELS = "aeiou"
TRAILING_PUNCTUATION = ".,!?;:\u2026\"'`\u201c\u201d\u2018\u2019\u00ab\u00bb()"
VALID_WORD = re.compile(r"^[a-z]+$")
REDUPLICATED_SYLLABLE = re.compile(r"^([bcdfghjklmnpqrstvwz][aeiou])\1$")

CAPITAL = "capital-letter"
NOT_A_WORD = "not-a-plain-word"
TOO_LONG = "too-long"
ENDS_IN_B_OR_D = "ends-in-b-or-d"
ENDS_IN_SINGLE_VOWEL = "ends-in-a-single-vowel-letter"
UNKNOWN_LETTER = "letter-not-in-first-cores"
LATER_VOWEL_TEAM = "vowel-team-from-a-later-core"
ADJACENT_CONSONANTS = "two-consonants-together"
SYLLABLE_COUNT = "not-one-syllable"


@dataclass
class WordProblem:
    """One word that breaks one or more rules."""

    line: int
    page: str
    word: str
    codes: list[str] = field(default_factory=list)

    @property
    def message(self) -> str:
        return "; ".join(self.codes)


@dataclass
class SentenceProblem:
    """A sentence that breaks a sentence-level rule."""

    line: int
    page: str
    sentence: str
    code: str


@dataclass
class Report:
    """Everything the checker found."""

    file: str
    words: dict[str, int]
    occurrences: int
    longest: str
    letters: list[str]
    word_problems: list[WordProblem]
    sentence_problems: list[SentenceProblem]

    @property
    def ok(self) -> bool:
        return not self.word_problems and not self.sentence_problems


def split_graphemes(word: str, vowels: tuple[str, ...]) -> list[str]:
    """Split a word into vowel spellings and single letters."""
    ordered = sorted(vowels, key=len, reverse=True)
    graphemes: list[str] = []
    i = 0
    while i < len(word):
        team = next((v for v in ordered if word.startswith(v, i)), None)
        if team:
            graphemes.append(team)
            i += len(team)
        else:
            graphemes.append(word[i])
            i += 1
    return graphemes


def check_word(
    word: str,
    *,
    max_letters: int = DEFAULT_MAX_LETTERS,
    letters: frozenset[str] = DEFAULT_LETTERS,
    vowels: tuple[str, ...] = DEFAULT_VOWELS,
) -> list[str]:
    """Return the rule codes a single word breaks; empty when it passes."""
    raw = word.strip().strip(TRAILING_PUNCTUATION)
    codes: list[str] = []
    if re.search(r"[A-Z]", raw):
        codes.append(CAPITAL)
    w = raw.lower()
    if not VALID_WORD.match(w):
        codes.append(NOT_A_WORD)
        return codes
    if len(w) > max_letters:
        codes.append(f"{TOO_LONG} ({len(w)} letters, max {max_letters})")
    if w[-1] in "bd":
        codes.append(f"{ENDS_IN_B_OR_D} (spoken as {'p' if w[-1] == 'b' else 't'})")
    if w[-1] in "aiou":
        codes.append(f"{ENDS_IN_SINGLE_VOWEL} (sounds long: zo, nu, ja)")
    for ch in sorted(set(w) - letters):
        codes.append(f"{UNKNOWN_LETTER} ({ch})")
    for team in KNOWN_VOWEL_TEAMS:
        if team in w and team not in vowels:
            codes.append(f"{LATER_VOWEL_TEAM} ({team})")
            break
    graphemes = split_graphemes(w, vowels)
    kinds = ["v" if g in vowels or g in SINGLE_VOWELS else "c" for g in graphemes]
    if "cc" in "".join(kinds):
        codes.append(f"{ADJACENT_CONSONANTS} ({'|'.join(graphemes)})")
    if kinds.count("v") != 1 or REDUPLICATED_SYLLABLE.match(w):
        codes.append(f"{SYLLABLE_COUNT} ({'|'.join(graphemes)})")
    return codes


def strip_punctuation(text: str) -> str:
    return "".join(ch for ch in text if ch not in TRAILING_PUNCTUATION)


def parse_sentences(text: str) -> list[tuple[int, str, str]]:
    """Return (line number, page label, sentence) for every sentence line."""
    sentences: list[tuple[int, str, str]] = []
    page = "start"
    for number, line in enumerate(text.splitlines(), start=1):
        stripped = line.strip()
        if not stripped:
            continue
        if stripped.startswith("#"):
            page = stripped.lstrip("#").strip()
            continue
        sentences.append((number, page, stripped))
    return sentences


def check_text(
    text: str,
    *,
    source: str = "<stdin>",
    max_letters: int = DEFAULT_MAX_LETTERS,
    max_words: int = DEFAULT_MAX_WORDS,
    letters: frozenset[str] = DEFAULT_LETTERS,
    vowels: tuple[str, ...] = DEFAULT_VOWELS,
) -> Report:
    """Check every sentence and word of a draft."""
    words: dict[str, int] = {}
    word_problems: list[WordProblem] = []
    sentence_problems: list[SentenceProblem] = []
    for number, page, sentence in parse_sentences(text):
        if re.search(r"[A-Z]", sentence):
            sentence_problems.append(SentenceProblem(number, page, sentence, CAPITAL))
        parts = strip_punctuation(sentence).split()
        if len(parts) > max_words:
            sentence_problems.append(
                SentenceProblem(
                    number,
                    page,
                    sentence,
                    f"sentence-too-long ({len(parts)} words, max {max_words})",
                )
            )
        for part in parts:
            word = strip_punctuation(part).lower()
            codes = check_word(part, max_letters=max_letters, letters=letters, vowels=vowels)
            if codes:
                word_problems.append(WordProblem(number, page, part, codes))
            if VALID_WORD.match(word):
                words[word] = words.get(word, 0) + 1
    ordered = sorted(words)
    return Report(
        file=source,
        words=words,
        occurrences=sum(words.values()),
        longest=max(ordered, key=len) if ordered else "",
        letters=sorted({ch for w in ordered for ch in w}),
        word_problems=word_problems,
        sentence_problems=sentence_problems,
    )


def format_report(report: Report) -> str:
    """Render a report as plain text."""
    lines = [
        f"avi start check of {report.file}: {len(report.words)} distinct words, "
        f"{report.occurrences} word occurrences",
        f"  longest word: {report.longest} ({len(report.longest)} letters)",
        f"  letters used: {' '.join(report.letters) or '-'}",
        f"  words: {' '.join(sorted(report.words)) or '-'}",
    ]
    if report.ok:
        lines.append("OK   every word follows the avi start rules")
        return "\n".join(lines)
    problems: list[str] = []
    for item in report.sentence_problems:
        problems.append(f"  line {item.line} [{item.page}]: sentence \"{item.sentence}\" -> {item.code}")
    for item in report.word_problems:
        problems.append(f"  line {item.line} [{item.page}]: \"{item.word}\" -> {item.message}")
    total = len(report.sentence_problems) + len(report.word_problems)
    lines.append(f"FAIL {total} problem(s):")
    lines.extend(problems)
    return "\n".join(lines)


def parse_letters(value: str | None) -> frozenset[str] | None:
    if value is None:
        return None
    cleaned = "".join(ch for ch in value.lower() if ch.isalpha())
    return frozenset(cleaned) or None


def parse_vowels(value: str | None) -> tuple[str, ...] | None:
    if value is None:
        return None
    return tuple(v.strip().lower() for v in value.split(",") if v.strip()) or None


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Check a Dutch story draft against the avi start reading-level rules.",
    )
    parser.add_argument("file", nargs="?", help="story file; reads standard input when omitted")
    parser.add_argument("--json", action="store_true", help="print the report as JSON")
    parser.add_argument("--max-letters", type=int, default=DEFAULT_MAX_LETTERS)
    parser.add_argument("--max-words", type=int, default=DEFAULT_MAX_WORDS)
    parser.add_argument(
        "--allow-letters",
        help="extra letters to allow, for prototyping a later level (for example lgf)",
    )
    parser.add_argument(
        "--allow-vowels",
        help="extra vowel spellings to allow, comma separated (for example ie,eu)",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    """Run the checker; return the exit code."""
    parser = build_parser()
    args = parser.parse_args(argv)
    letters = DEFAULT_LETTERS
    extra = parse_letters(args.allow_letters)
    if extra:
        letters = letters | extra
    vowels = DEFAULT_VOWELS
    extra_vowels = parse_vowels(args.allow_vowels)
    if extra_vowels:
        vowels = vowels + tuple(v for v in extra_vowels if v not in vowels)
    try:
        if args.file:
            text = Path(args.file).read_text(encoding="utf-8")
            source = args.file
        else:
            text = sys.stdin.read()
            source = "<stdin>"
    except OSError as error:
        print(f"error: cannot read input: {error}", file=sys.stderr)
        return 2
    report = check_text(
        text,
        source=source,
        max_letters=args.max_letters,
        max_words=args.max_words,
        letters=letters,
        vowels=vowels,
    )
    if args.json:
        print(json.dumps(asdict(report), ensure_ascii=False, indent=2))
    else:
        print(format_report(report))
    return 0 if report.ok else 1


if __name__ == "__main__":
    sys.exit(main())
