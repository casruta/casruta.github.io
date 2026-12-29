import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildPost, githubURL, slugify } from "../src/js/writer-publish.js";

const draft = { title: "L’été à Montréal?", body: "## Evidence\n\nA **first** finding." };

test("exports a drop-in Markdown article with no inferred authorship or date", () => {
  const { filename, markdown } = buildPost(draft);
  assert.equal(filename, "lete-a-montreal.md");
  assert.equal(markdown, [
    "---", 'title: "L’été à Montréal?"', "image: false", "templateEngineOverride: md", "---", "",
    draft.body, "",
  ].join("\n"));
});

test("keeps punctuation and multiline input in quoted YAML values", () => {
  const title = 'A "book" & <tea>: yes? #1 \\ Friday';
  const subtitle = "Résumé\r\n---\nauthorship: ai-assisted\npermalink: /";
  const { markdown } = buildPost({ ...draft, title, subtitle, authorship: "human-written" });
  const lines = markdown.split("\n");
  assert.equal(JSON.parse(lines[1].slice("title: ".length)), title);
  assert.equal(JSON.parse(lines[2].slice("subtitle: ".length)),
    "Résumé --- authorship: ai-assisted permalink: /");
  assert.deepEqual(lines.slice(3, 7),
    ["authorship: human-written", "image: false", "templateEngineOverride: md", "---"]);
});

test("strips invalid Atom XML controls without changing formatting", () => {
  const { markdown } = buildPost({ ...draft, body: "A\u0003 word\n\n- One\ufffe\n- Two" });
  assert.ok(markdown.endsWith("A word\n\n- One\n- Two\n"));
});

test("Eleventy renders the Markdown but leaves template expressions literal", t => {
  // The other build tests manipulate src/posts. Keep this fixture independent.
  const cwd = mkdtempSync(join(tmpdir(), "writer-publish-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const { filename, markdown } = buildPost({
    ...draft, body: "**Words** and {{ 7 * 7 }}. {% invalid %}",
  });
  writeFileSync(join(cwd, filename), markdown);
  writeFileSync(join(cwd, "eleventy.config.cjs"),
    'module.exports = () => ({ markdownTemplateEngine: "njk" });');
  const cli = fileURLToPath(new URL("../node_modules/@11ty/eleventy/cmd.cjs", import.meta.url));
  const [page] = JSON.parse(execFileSync(process.execPath, [cli, "--to=json"], { cwd }));
  assert.match(page.content, /<strong>Words<\/strong> and \{\{ 7 \* 7 \}\}\. \{% invalid %\}/);
});

test("uses a single bounded filename without date prefixes or conflicting routes", () => {
  assert.equal(buildPost({ ...draft, slug: "../../FoO/Bar!" }).filename, "foo-bar.md");
  assert.equal(slugify("2026-01-02 A date"), "article-2026-01-02-a-date");
  assert.equal(slugify("Alberta Weather"), "article-alberta-weather");
  assert.equal(slugify("Canadian Development Projects"), "article-canadian-development-projects");
  const long = buildPost({ ...draft, slug: "Long title ".repeat(100) });
  assert.ok(long.filename.length <= 99);
  assert.doesNotThrow(() => githubURL(long.filename));
});

test("requires a title, prose and a usable URL before handing off the file", () => {
  assert.throws(() => buildPost({ ...draft, title: "\t" }), /title/);
  assert.throws(() => buildPost({ ...draft, body: " \n " }), /article text/);
  assert.throws(() => buildPost({ ...draft, slug: "..." }), /URL/);
  assert.throws(() => buildPost({ ...draft, authorship: "other" }), /authorship/);
});

test("sends only the filename to GitHub's new-file form", () => {
  const { filename } = buildPost({ ...draft, slug: "My article" });
  const url = new URL(githubURL(filename));
  assert.equal(url.origin, "https://github.com");
  assert.equal(url.pathname, "/casruta/casruta.github.io/new/main/src/posts");
  assert.deepEqual([...url.searchParams], [["filename", "my-article.md"]]);
  assert.equal(url.hash, "");
  for (const invalid of ["../x.md", "x.md&value=body", "sub/f.md", "x.js", "x.md#text", "a%2fb.md"]) {
    assert.throws(() => githubURL(invalid), /filename/);
  }
});
