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


## Report structure

The English research README supplies the article and its section order. Follow the [report standard](docs/analysis/PLAIN_LANGUAGE.md#data-report-structure). Translate each changed line and check both outlines with `npm test`. Keep the public slug when a repository changes its name.

## Mirrored research

The five entries in `scripts/reports.js` set the public questions, URLs and source
repositories. Only the top-level heading is replaced. Four reports come from
external main-branch READMEs. The [Canadian development projects article](reports/projects/README.md)
and its supporting files live here. For this entry, `directory` sets the folder
for the local build, GitHub links, images and browser refresh. Keep the trailing
slash. Check the published extracts with `python3 reports/projects/check.py`.

For a reproducible local build set `REPORT_DIR` to a folder containing weather.md,
police.md, csi.md, education.md and projects.md. Individual paths such as
`WEATHER_README` take precedence. Without overrides the build downloads the
external reports and reads the local article directly. GitHub Actions checks
all five hashes every 15 minutes. For each mirrored report, the build checks both editions against its
[reviewed terminology and sources](reports/language/README.md). A changed
draft requires a fresh review. Browser refreshes keep the published article
until the incoming README matches the latest deployed report hash.
