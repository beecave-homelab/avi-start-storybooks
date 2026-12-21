import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


class StoryParser(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.book = Path(temp.name)
        shutil.copy(ROOT / 'books/de-maan-in-de-pan/story.js', self.book)
        (self.book / 'publish.json').write_text('{"pages":2}')

    def parse(self, text):
        (self.book / 'story.txt').write_text(text)
        return subprocess.run(['node', '-p', "JSON.stringify(require('./story.js'))"],
                              cwd=self.book, capture_output=True, text=True)

    def test_template_and_short_heading_with_notes(self):
        template = (ROOT / 'books/template.txt').read_text()
        text = template + '\n\n## 2\n## Prent\npip zit.\n  # notitie\nhik!'
        result = self.parse(text.replace('\n', '\r\n'))
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(json.loads(result.stdout), ['poes zit op de mat.', 'pip zit.\nhik!'])

    def test_draft_without_manifest_keeps_page_validation(self):
        (self.book / 'publish.json').unlink()
        result = self.parse('## 1\npip.')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(json.loads(result.stdout), ['pip.'])
        for text in ['## titel\npip.', '## 2\npip.', '## 1\n# notitie']:
            with self.subTest(text=text):
                self.assertNotEqual(self.parse(text).returncode, 0)

    def test_wrong_count_order_or_empty_page(self):
        for second in ['', '## 3\npip.', '## 2\n# alleen uitleg']:
            with self.subTest(second=second):
                result = self.parse('## 1\npip.\n\n' + second)
                self.assertNotEqual(result.returncode, 0)
                self.assertIn('story.txt', result.stderr)
