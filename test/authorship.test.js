import { test } from "node:test";
import assert from "node:assert/strict";
import markdownIt from "markdown-it";
import { renderReport } from "../src/js/weather.js";

test("hide author markers while keeping the text, code examples and HTML safety", () => {
  const text = "<!-- my-words-file -->\n\n# Report\n\n<!-- my-words -->\n\nMy phrasing.\n\n<!-- /my-words -->\n\n~~~\n<!-- my-words -->\n~~~\n\n<b>Example</b>";
  const { title, body } = renderReport(markdownIt, text);
  assert.equal(title, "Report");
  assert.match(body, /<p>My phrasing\.<\/p>/);
  assert.equal(body.match(/my-words/g).length, 1);
  assert.match(body, /&lt;b&gt;Example/);
});

test("keep the words, hide paired tags and preserve examples", () => {
  const text = "# Essay\n\nBefore #!#mine\\#!# after.\n\n#!#\nFirst.\n\nSecond.\n\\#!#\n\n~~~\n#!#\n~~~";
  const { body } = renderReport(markdownIt, text);
  assert.match(body, /Before mine after\./);
  assert.match(body, /<p>First\.<\/p>\s*<p>Second\.<\/p>/);
  assert.equal(body.match(/#!#/g).length, 1);
  assert.throws(() => renderReport(markdownIt, "# Essay\n#!#unfinished"), /Unclosed/);
});
