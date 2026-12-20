## Add a title

Use Node.js 22+ and Python 3.9+. Start with the draft workflow below. Give each book its own folder and storage keys. Its build.js must generate index.html and cover.svg in that folder. Add publish.json only when the title is ready, following [this example](books/de-kat-op-de-maan/publish.json). Omit that file for drafts.

1. Run `python3 -m unittest discover -s tests -v` and `python3 scripts/publish.py`. The latter builds all listed books, copies standalone files to dist/ and generates the shelf in docs/.
2. From each book folder run `CHROME=/path/to/dedicated/chromium node tools/smoke-test.js`. Review the generated site and downloads. Remove obsolete docs files explicitly when retiring a title.
3. Commit reviewed sources and docs on main. Push main, then run `sh scripts/deploy.sh` to publish the committed docs tree on gh-pages. The site uses relative URLs and needs no server-side code.

## Start a book

Agents must follow the `avi-start-storybook` skill for book work. See [AGENTS.md](AGENTS.md) for setup and review requirements.

Use Python 3.9+ from the repository root. The checker uses only the standard library.

```sh
mkdir books/de-kat
cp books/template.txt books/de-kat/story.txt
python3 scripts/avi_check.py books/de-kat/story.txt
python3 -m unittest discover -s tests -v
```

Replace the example with your draft. Use one lowercase sentence per line and a blank line between pages. Lines starting with `#` are editorial notes. Include all visible and spoken words, including labels and controls, on ordinary lines.

The checker applies a conservative project vocabulary profile, with up to four letters per word and five words per line. It cannot certify an AVI level or judge natural Dutch. Read each page aloud and check the reader's known letters before illustrating.

The test suite checks the checker and every direct subdirectory of `books/`. For a detailed report run the checker on the individual draft with `--json`.

See [AGENTS.md](AGENTS.md) for the editorial and delivery workflow.
