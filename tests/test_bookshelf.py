import json
import struct
import unittest
from pathlib import Path
from urllib.parse import urljoin


class BookshelfTest(unittest.TestCase):
    def test_home_screen_installation(self):
        site = Path(__file__).resolve().parents[1] / 'docs'
        shelf = (site / 'index.html').read_text()
        self.assertIn('rel="manifest" href="./manifest.webmanifest"', shelf)
        self.assertIn('name="apple-mobile-web-app-capable" content="yes"', shelf)
        self.assertIn('rel="apple-touch-icon" sizes="180x180" href="./icon-180.png"', shelf)

        manifest = json.loads((site / 'manifest.webmanifest').read_text())
        self.assertEqual(manifest['display'], 'standalone')
        base = 'https://example.org/avi-start-storybooks/'
        for key in ('start_url', 'scope'):
            self.assertEqual(urljoin(base, manifest[key]), base)

        icons = {icon['sizes']: icon['src'] for icon in manifest['icons']}
        icons['180x180'] = 'icon-180.png'
        for size in (180, 192, 512):
            filename = icons[f'{size}x{size}']
            self.assertEqual(urljoin(base, filename), base + filename)
            png = (site / filename).read_bytes()
            self.assertEqual(png[:8], b'\x89PNG\r\n\x1a\n')
            self.assertEqual(struct.unpack('>II', png[16:24]), (size, size))
