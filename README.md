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
  The Alberta Weather mirror stores this field in `src/posts/alberta-weather.11tydata.js`,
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

Load the files in that order. Apply `.prose` to long-form content. The typography
works with generated or hand-written HTML. Eleventy also copies the self-hosted
Source Serif 4, Source Sans 3, and IBM Plex Mono font files from Fontsource at
build time. The post index, archives, and topic pages share a title-only list.

## Protect your own writing

The human-written authorship field also protects the whole post from automatic rewriting. In a mixed post, wrap your words in `#!#` and `\#!#` using the [author protection rule](docs/analysis/data-analysis-harness.md#protect-my-words). These tags do not set the public authorship label.
