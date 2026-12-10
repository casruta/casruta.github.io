---
title: Hello World
date: 2026-02-20
tags: post
layout: post.njk
hashtags:
  - typography
  - design
  - demo
---

<div class="abstract">
<p>This post is a living demonstration of the blog's typographic features: sidenotes, section anchors, a table of contents, first-line indentation on wider screens, and the Gwern-inspired light and dark palettes.</p>
</div>

Welcome to the blog. This first post demonstrates the layout and typography. The body and main headings use self-hosted Source Serif 4. The table of contents uses Source Sans 3, and code uses IBM Plex Mono.[^1] The palette follows your device’s light or dark setting.

The table of contents was generated automatically by JavaScript from the headings in this post. On wide screens, footnotes also appear as sidenotes in the right margin alongside the text that cites them.

## Typography

Main headings use small caps with a thin rule below. Subheadings are uppercase with a dotted rule. Hovering over a section heading or focusing its link reveals the section anchor (§) so you can copy a direct URL.

Body copy is justified on wider screens and left-aligned on phones. A first-line indent joins successive text paragraphs.[^2]

<div class="epigraph">
<p>The purpose of a writer is to keep civilization from destroying itself.</p>
<cite>Albert Camus</cite>
</div>

### Blockquotes and code

Blockquotes are set off by a thin border and a shaded background:

> A complex system that works is invariably found to have evolved from a simple system that worked.
> — John Gall

Inline `code` is set in monospace on a shaded background. Fenced code blocks get a bordered container:

```python
def greet(name: str) -> str:
    return f"Hello, {name}"
```

## Sidenotes

Every footnote you write also becomes a sidenote on wide screens.[^3] The standard footnote section is available on every screen size. Use standard Markdown footnote syntax.

## Adding new posts

Create a `.md` file in `src/posts/` with this front matter:

```markdown
---
title: My Post Title
date: 2026-03-01
tags: post
layout: post.njk
---
```

Push to `main` and the site redeploys automatically via GitHub Actions.

[^1]: Source Serif 4, Source Sans 3, and IBM Plex Mono are distributed under the SIL Open Font License. Gwern.net also uses these families.

[^2]: The typographic convention is: use margin *or* indent, never both. Indent signals "this paragraph continues the same topic"; a larger gap signals a break. Most long-form web writing ignores this, to its detriment.

[^3]: The script adds one margin note per footnote, beside its first reference. The original footnotes, including their links and formatting, remain at the bottom of the article.
