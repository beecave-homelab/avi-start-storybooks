## Add a title

Use Node.js 22+ and Python 3.9+. Start with the draft workflow below. Give each book its own folder and storage keys. Its build.js must generate index.html and cover.svg in that folder. Add publish.json only when the title is ready, following [this example](books/de-kat-op-de-maan/publish.json). Omit that file for drafts.

1. Run `python3 -m unittest discover -s tests -v` and `python3 scripts/publish.py`. The latter builds all listed books, copies standalone files to dist/ and generates the shelf in docs/.
2. From each book folder run `CHROME=/path/to/dedicated/chromium node tools/smoke-test.js`. Review the generated site and downloads. Remove obsolete docs files explicitly when retiring a title.
3. Commit reviewed sources and docs on main. Push main, then run `sh scripts/deploy.sh` to publish the committed docs tree on gh-pages. The site uses relative URLs and needs no server-side code.

## Book style

Choose a palette and a way of moving that suit the story. Compare the cover and a moving scene with earlier books on the shelf. Describe the dominant colours, accents and how objects move in the review. For example, a moonlit scene might use indigo and silver with slow drifting arcs. A kitchen scene might use terracotta and mint with quick hops and pauses. Changing only an accent colour or playback speed leaves the same design in place. Keep the chosen style consistent across pages, preserve text contrast and keep navigation familiar.

Set the reading size once for the book. Try the longest sentence and the fullest page first. If a line does not fit, adjust the layout or revise the sentence through text review. Never shrink a single page or enlarge a short sentence. The whole book may scale with the screen. Cover titles, controls and labels may each have their own consistent size.

At each required screen size, wait for fonts to load and compare the computed font size of the rendered story words on every page at the same zoom. Check for local scaling too. Include story sentences on the final page. Fail the review if sizes differ or a sentence wraps, clips or overlaps the artwork. Record the size per viewport and identify any failing pages. Watch the animations in motion when comparing titles.

Check the small layouts at 640×600 (narrow spread), 844×390 (landscape phone) and 360×640 (portrait phone after dismissing the rotation hint). The two moon books currently render at 13.4, 15.1 and 18.3 effective pixels respectively. These are regression measurements, not validated minimum sizes for beginning readers. Check that the active word has a visible outline as well as a colour change and keeps its dimensions.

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

## Offline woordopnames

De woordopnames zijn Nederlandse MP3's van OpenAI `gpt-4o-mini-tts` met stem
`marin`. Elke opname bevat één tikwoord. Het profiel is 24 kHz, 128 kbps CBR,
mono. De [woordenlijst en spreekinstructie](scripts/speech_inventory.py)
liggen vast. Voorlezen van bladzijden gebruikt de lokale Nederlandse stem
van het apparaat. [OpenAI Speech API](https://developers.openai.com/api/docs/guides/text-to-speech)

Voer de generator uit in een omgeving die `OPENAI_API_KEY` via Hermes/BWS
injecteert. De sleutel is alleen nodig bij het genereren. De generator schrijft
een MP3 met de bijbehorende hash en opnamegegevens in `books/<boek>/audio/`.
Zonder boekargument lopen de opdrachten alle vier de boeken langs.

```sh
python3 scripts/generate_openai_clips.py --only-missing
python3 scripts/build_manifest.py
python3 scripts/validate_audio_assets.py
python3 scripts/publish.py
```

Gebruik bijvoorbeeld `python3 scripts/generate_openai_clips.py pim-met-de-pet --ids pet pim`
om twee opnames opnieuw te maken. `--only-missing` slaat alleen bestanden over
die nog overeenkomen met hun manifest. `build_manifest.py` maakt daarna
`src/words.json` uit de gevalideerde MP3's. Neem de MP3's, het manifest en de
woordenmap samen op in de wijziging. De gewone Node-build weigert een
onvolledige of gewijzigde set. Het HTML-bestand bevat de opnames en de
melding over AI-gegenereerd stemgeluid en werkt offline.

Zolang een boek nog op zijn oorspronkelijke audioversie staat, accepteert de
Node-build uitsluitend de drie vastgelegde oude woordenmappen of Pim zonder
woordenmap. De expliciete validator eist voor elk opgegeven boek een volledige,
gevalideerde OpenAI-set. Gebruik die validator als releasecontrole.
