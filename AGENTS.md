# Working on AVI-Start storybooks

## Required skill

Before creating, revising, illustrating, building, testing or reviewing any book or shared book tooling, load and follow the **avi-start-storybook** skill. This includes single-word edits. Resolve it by name in the installed skills or read `~/.agents/skills/avi-start-storybook/SKILL.md`. If unavailable, report the missing dependency before proceeding with affected work. The local checker alone cannot replace the skill.

Read the skill’s reading rules and lessons before drafting. Use its starter kit inside the existing book folder after text review, preserving story.txt and existing edits. Run the release checklist before delivery. Record any unmet checks explicitly. User instructions take precedence, including local browser restrictions.

## Repository layout

- Keep each book in `books/<lowercase-hyphenated-title>/`. Use fictional names and omit identifying details about readers.
- Keep the complete reading text in `story.txt`. Place editable artwork and book code in the book's `src/` when implementation begins. Build `index.html` inside the book folder and copy it to `dist/<title>.html` at the repository root for delivery. Never hand-edit generated files.
- Keep original imported projects in `imports/` unchanged. Regenerate their tracked standalone editions with `python3 scripts/export.py`. The draft tests do not cover these snapshots. Document the first reproducible build and browser test commands in README.md when adding the engine.

## Editorial workflow

1. Establish the story idea and any known letter restrictions. Use the default profile in `scripts/avi_check.py` when the reader's progress is unknown. The checker comes from the avi-start-storybook skill v0.1.0 and runs independently. Compare it with the installed checker before updating either copy.
2. Follow `books/template.txt`. Keep story pages to three lines or fewer. Use the pictures to convey details that need harder words. Check dialogue, grammar and continuity aloud.
3. Run `python3 scripts/avi_check.py books/<title>/story.txt`. Rewrite failing lines. Change the profile only for an explicit pedagogical reason and cover the change with tests.
4. Share the complete draft, distinct word count, longest word and check result for review before illustration unless the user requested end-to-end delivery.

## Book style

Use one effective font size for all story sentences throughout each book at a given viewport and zoom. Never fit text by resizing individual pages, lines or words. Give each book its own colour palette and animation style. Before illustrating, compare both with existing titles. Follow the [style checks](DEVELOPMENT.md#book-style) before delivery and report the results in the PR.

## Implementation and verification

Use inline SVG and local assets. Keep navigation keyboard and touch accessible. Make narration optional and preserve reading and navigation when no Dutch voice is available. Compare rendered and spoken text with the reviewed draft, including hints, labels and discoveries.

Run `python3 -m unittest discover -s tests -v` from the root after edits. A missing story.txt usually means a non-book folder was placed under books/. Keep shared tooling outside that directory.

For a built book, open the exported file offline. Check every page, tap target, narration control and page boundary. Inspect phone and tablet layouts in both orientations and a desktop viewport. Report which devices were simulated and whether Dutch audio was actually heard.

## Verplichte screenshots bij verhalen

Elke PR die een verhaal toevoegt of wijzigt bevat per geraakt boek actuele screenshots in de PR-beschrijving. Dit geldt ook voor concept-PR's, tekstwijzigingen en gedeelde code die de weergave van boeken verandert. Bij een nieuw verhaal volstaat een representatieve opname. Toon bij wijzigingen dezelfde bladzijde op hetzelfde schermformaat vóór en na de wijziging. Toon alle relevante wijzigingen. Benoem bij een tekstconcept expliciet dat de tijdelijke leesweergave nog geen geïllustreerd boek is.

Volg de alt-teksten uit .github/pull_request_template.md. Gebruik uitsluitend fictieve gegevens. Upload via GitHub of gebruik een aparte screenshotbranch en een vaste commit-URL. Bewaar reviewbeelden buiten de boekenkast. Lees de gepubliceerde PR terug, open elk beeld en controleer de inhoud. Vervang verouderde beelden na nieuwe wijzigingen. Een mislukte controle of ontbrekend beeld blokkeert goedkeuring. Laat screenshots weg bij wijzigingen zonder effect op verhalen.
