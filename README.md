# casruta.github.io

## Adding a post

Drop a `.md` file into `src/posts/`. Only a `title` is required:

```markdown
---
title: Post Title
authorship: human-written
subtitle: One-line summary shown beneath the article title.
---

Your content here.
```

- Set `authorship` to `human-written` for independent writing and research, or
  `ai-assisted` if AI helped with either. Omit it to leave the essay unclassified.
  The mirrors set this field in `scripts/report-data.js`,
  so updates to the source README preserve the classification.
- `layout` and `tags` are applied automatically.
- `date` defaults to the file's first git commit date if omitted.
- **Header image**: drop an image with the same basename next to the post
  (`post-title.md` + `post-title.png`) and it becomes the post's header and
  social-card image. Supported: png, jpg, jpeg, webp, gif.
  Override with `image: /path.png` in frontmatter, or disable with `image: false`.

Push to `main` — the site redeploys automatically via GitHub Actions.

## Local development

```bash
npm install
npm start   # http://localhost:8080
npm test    # build + integration tests
```

## Site styles

The reading design draws on [Gwern.net’s design notes](https://gwern.net/design)
and [public stylesheets](https://github.com/gwern/gwern.net/tree/master/css).

- `src/css/tokens.css` defines the light and dark palettes, type stacks, reading width, and gutters.
- `src/css/typography.css` styles headings, links, and Markdown inside `.prose`, including tables, figures, code, and footnotes.
- `src/css/style.css` styles the site shell, essay index, and reading controls.

Pages open in dark mode. The switch beside the language links saves the reader’s
choice under `casruta-theme` in local storage for both editions. When storage
is unavailable, the switch still works on the current page. Print uses light colours.

Load the files in that order. Apply `.prose` to long-form content. The typography
works with generated or hand-written HTML. Eleventy also copies the self-hosted
Source Serif 4, Source Sans 3, and IBM Plex Mono font files from Fontsource at
build time. The post index, archives, and topic pages share a title-only list.

## French edition

The language links connect each English page to its equivalent under `/fr/`.
Eleventy builds both versions and both Atom feeds together. Edit interface
translations in `translations/ui.fr.json`. Each mirrored report uses
`translations/<key>.fr.json`, keyed by the exact original Markdown line.
Keep link destinations unchanged. When the upstream wording changes, the new
English text appears with a notice until its translation is added. The browser
refresh uses the same dictionary as the build.

For another article, its Eleventy data can provide a `french` object with a
plain-text `title` and rendered HTML `body`. Without that object the French
page identifies the article as available in English only.


## Notes

Write personal notes under `src/notes/`. Give each Markdown file a short title; its filename becomes the URL. The date defaults to the first Git commit. Set `noteLanguage: en` (the default), `fr`, or `pl` to label the original language.

Notes are authored by the site owner. Aim for 200 words or fewer without a build limit or automatic truncation. Do not generate, translate, or rewrite Notes. If the owner explicitly requests a spelling correction, correct only the spelling; preserve the author's purpose, lexicon, word choice, syntax, punctuation and voice. The other site language displays the same original text with localized navigation and a language label.

Notes appear newest first in their own directory and on the home page. They are separate from essays, their authorship sections, and the essay feed.

## Report structure

Use the [current report template](docs/analysis/templates/research-report.md) by default for standalone research posts and mirrors. The blog uses [DATA-HARNESS at 8b0e94d](https://github.com/casruta/DATA-HARNESS/tree/8b0e94dad3a9c9efe386fdcb39a08094d178c95a). Give the article a question title and use the headings below in order.

| English | French |
| --- | --- |
| Introduction | Introduction |
| Key Findings | Faits saillants |
| Data | Données |
| Results | Résultats |
| Conclusion | Conclusion |

Include three to five bullet points under Key Findings. Explain source selection and calculations under Data. Use at least one H3 topic in Results and keep all H3s there. Answer the opening question in the Conclusion.

The [Bill C-39 narrative](reports/projects/narrative/README.md) opts into `publicationFormat: "news-analysis"`. Its subject-first headline states the finding. The article omits the standalone Data section, leads with dated outcomes and retains the case headings, links and necessary qualifications. The evidence and independent review remain in the repository.

Mark a research post with `researchReport: true`. Every mirror, bilingual post and AI-assisted article also gets this check automatically. Plain single-language notes still work with just a title. The build checks both rendered editions after translation, before GitHub Pages can publish. The [outline checker](scripts/report-structure.js) applies to all published reports, including Bill C-39, regardless of source revision. Check the English and French editions together when updating those reports.

The retired pipeline article is archived in [English](reports/language/pipelines/archived.en.md) and [French](reports/language/pipelines/archived.fr.md), alongside its existing research review. Its old URLs redirect to the corresponding language edition of the Canadian development projects article and are excluded from article lists and feeds.

Run `npm test` and `npm run build`. When upgrading the harness, copy the documented adoption bundle into `docs/analysis/`, update the revision in this file and `AGENTS.md`, and run `python -B docs/analysis/tools/check_release.py` with Matplotlib and the [research requirements](docs/analysis/tools/research-requirements.txt) installed.

## Mirrored research

The five entries in `scripts/reports.js` set the public questions, URLs and source
repositories. Four reports come from external main-branch READMEs.
The [blog adapter](src/js/blog-edition.js) reorganizes the original seven sections
and adds a reviewed conclusion for each report. It passes through sources that
already use the standard outline. The build and browser refresh use the same
adapter. Review the resulting English and French drafts together. The source
hash still identifies the original README. The [Canadian development projects article](reports/projects/README.md)
and its supporting files live here. Edit the [narrative drafts and citations](reports/projects/narrative/README.md) and regenerate both editions. The [complete report](reports/projects/report.md) preserves the case accounts. For this entry, `directory` sets the folder
for the local build, GitHub links, images and browser refresh. Keep the trailing
slash. Check the published extracts with `python3 reports/projects/check.py`.

For a reproducible local build set `REPORT_DIR` to a folder containing weather.md,
police.md, csi.md and education.md. Individual paths such as
`WEATHER_README` take precedence. Without overrides the build downloads the
external reports and reads the local article directly. GitHub Actions checks
all five hashes every 15 minutes. For each mirrored report, the build checks both editions against its
[reviewed terminology and sources](reports/language/README.md). A changed
draft requires a fresh review. Browser refreshes keep the published article
until the incoming README matches the latest deployed report hash.

## Private style review

Run the [bilingual writing checks](docs/analysis/templates/ai-writing-review.md) from the blog root. Report names are `projects`, `weather`, `police`, `education` and `csi`. For a review branch with unpublished upstream edits, use the [matching report snapshots](reports/language/README.md#reviewing-a-revision).

    npm run review:ai -- projects
    npm run --silent review:ai -- projects weather police education csi --json
    npm run review:ai -- police --language=fr

The report lists the starting line of each flagged paragraph. Use the numbers to find the same passage in either language. The frequencies and prompts are editorial aids. A repeated term may protect the meaning of a comparison. Preserve quotations, primary evidence and accurate AI disclosures.

### Compare with personal writing

Use at least three original, independently written samples per language. Each needs 200 words, eight sentences and three paragraphs of eligible prose. Keep all private files under `.ai-review/` and out of Git. The five AI-assisted articles are ineligible as references.

    npm run profile:style -- --language en --confirm-independent --output .ai-review/profiles/en.json .ai-review/samples/en/*.md
    npm run profile:style -- --language fr --confirm-independent --output .ai-review/profiles/fr.json .ai-review/samples/fr/*.md

Build only the profiles for which you have confirmed samples. The review automatically reads the matching profile when present. Without one, it reports `no_profile` and runs the general checks. Review the recorded ranges with the [comparison guide](docs/analysis/templates/ai-writing-review.md#personal-writing-profile).

### Compare with Pangram

Use one article and one language at a time. This optional workflow stays on your computer.

    npm run review:ai -- projects --language=en --export-prose

The command writes the eligible article text to `.ai-review/pangram/projects.en.txt`. Inspect it before deciding whether to use an external service. The script never uploads the text. If you obtain a completed [Pangram 4 task response](https://docs.pangram.com/api-reference/ai-detection) for that text, save the private JSON response as `.ai-review/pangram/projects.en.json`.

    npm run review:ai -- projects --language=en --pangram-result

The importer checks the text and offsets and displays the relevant paragraph lines. If the prose changed, archive the old export and result together before exporting again. Both files can contain the full draft. Never publish them.
