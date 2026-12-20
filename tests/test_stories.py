from pathlib import Path
import unittest

from scripts.avi_check import check_text

BOOKS = Path(__file__).resolve().parents[1] / "books"


class StoryTests(unittest.TestCase):
    def test_short_sentence_and_heading(self):
        self.assertTrue(check_text("# Titel\npoes zit op de mat.").ok)

    def test_reading_limits(self):
        for line in ("Poes zit.", "fiets", "mijn", "de kat zit op de mat."):
            with self.subTest(line=line):
                self.assertFalse(check_text(line).ok)

    def test_book_drafts(self):
        for folder in sorted(BOOKS.iterdir()):
            if folder.is_dir():
                with self.subTest(book=folder.name):
                    draft = folder / "story.txt"
                    text = draft.read_text(encoding="utf-8")
                    self.assertTrue(any(line.strip() and not line.lstrip().startswith("#")
                                        for line in text.splitlines()), "Empty draft")
                    report = check_text(text, source=str(draft))
                    self.assertTrue(report.ok, report)
