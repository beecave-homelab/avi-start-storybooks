import unittest

from scripts.check_screenshots import requirements


class Screenshots(unittest.TestCase):
    def test_new_and_existing(self):
        paths = ['books/pip/story.txt', 'books/poes/src/js/app.js', 'docs/poes.html']
        body = '![pip – leesversie](https://a)\n![poes – voor](https://b)'
        with self.assertRaises(ValueError):
            list(requirements(paths, {'poes'}, body))
        self.assertEqual(list(requirements(paths, {'poes'}, body + '\n![poes – na](https://c)')),
                         ['https://a', 'https://b', 'https://c'])

    def test_template_does_not_count(self):
        with self.assertRaises(ValueError):
            list(requirements(['books/pip/story.txt'], set(), '<!-- ![pip – leesversie](https://a) -->'))

    def test_documentation(self):
        self.assertEqual(list(requirements(['docs/index.html', 'books/pip/README.md'], set(), '')), [])
