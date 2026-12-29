import test, { after } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import MarkdownIt from "markdown-it";
import { format, sanitizeHTML, toMarkdown } from "../src/js/writer-format.js";

const dom = new JSDOM("<!doctype html><article contenteditable></article>");
globalThis.document = dom.window.document;
after(() => {
  dom.window.close();
  delete globalThis.document;
});
const md = new MarkdownIt({ html: true, linkify: true, typographer: true });
const published = html => JSDOM.fragment(md.render(toMarkdown(html)));

test("only supported formatting survives paste and repeated draft restoration", () => {
  const original = '<h1 class="headline">Title</h1><p onclick="bad()"><b>Bold</b> <i>emphasis</i> <u>line</u></p>' +
    '<style>body{display:none}</style><script>alert(1)</script><img src="https://example.org/tracker">' +
    '<svg><text>graphic</text></svg><iframe src="https://example.org/">frame</iframe>';
  const clean = sanitizeHTML(original);
  assert.equal(clean, "<h2>Title</h2><p><strong>Bold</strong> <em>emphasis</em> <u>line</u></p>");
  assert.equal(sanitizeHTML(clean), clean);
  assert.equal(toMarkdown(original), "## Title\n\n**Bold** *emphasis* <u>line</u>");
});

test("adjacent and nested paste styles become a single emphasis span", () => {
  const rich = '<b>One</b><strong>Two</strong><span style="font-weight:bold"><b>Three</b></span>';
  assert.equal(sanitizeHTML(rich), "<strong>OneTwoThree</strong>");
  assert.equal(toMarkdown(rich), "**OneTwoThree**");
  assert.equal(published(rich).querySelector("strong").textContent, "OneTwoThree");
});

test("normal weight wrappers from Google Docs preserve paragraphs and inline styling", () => {
  const rich = '<b style="font-weight:normal"><p><span>Text</span></p>' +
    '<p><span style="font-weight:700">Finding</span></p></b>';
  assert.equal(toMarkdown(rich), "Text\n\n**Finding**");
});

test("browser-generated line breaks, paragraphs, quotations and nested lists survive export", () => {
  const rich = 'First<br>second<div>Another paragraph</div><div><br></div><h3>Section</h3>' +
    '<blockquote><p>Line one</p><p>Line two</p></blockquote>' +
    '<ul><li>Eggs</li><li>Milk<ol><li>Oat</li><li>Soy</li></ol></li></ul>';
  const article = published(rich);
  assert.equal(article.querySelectorAll("br").length, 1);
  assert.equal(article.querySelectorAll("blockquote p").length, 2);
  assert.equal(article.querySelector("h3").textContent, "Section");
  assert.equal(article.querySelectorAll("ul > li").length, 2);
  assert.equal(article.querySelectorAll("ul > li > ol > li").length, 2);
  assert.equal(toMarkdown("<div><br></div>"), "");
});

test("a formatted link keeps the correct destination but cannot become a remote image", () => {
  const body = '<p>Look!<a href="https://example.org/a_(b)?q=a&amp;lang=fr" target="_blank" onclick="bad()">' +
    '<span style="font-weight: bold; background: red">Citation</span></a></p>';
  const article = published(body);
  assert.equal(article.querySelector("img"), null);
  assert.equal(article.querySelector("a strong").textContent, "Citation");
  assert.equal(decodeURI(article.querySelector("a").getAttribute("href")), "https://example.org/a_(b)?q=a&lang=fr");
  assert.equal(article.querySelector("p").textContent, "Look!Citation");
  assert.equal(published(body.replace("!", "!\x01")).querySelector("img"), null);
  assert.equal(sanitizeHTML('<a href="mailto:name@example.org">Email</a>'), '<a href="mailto:name@example.org">Email</a>');
});

test("disallowed link destinations leave the author's label readable", () => {
  for (const url of ["javascript:alert(1)", "data:text/html,test", "//example.org", "/admin",
    "java&#x09;script:alert(1)", "mailto:me@example.org%0aBcc:user@example.org"]) {
    const dirty = '<a href="' + url + '"><em>Source</em></a>';
    assert.equal(sanitizeHTML(dirty), "<em>Source</em>");
    assert.equal(toMarkdown(dirty), "*Source*");
  }
});

test("typed HTML, templates and Markdown remain literal prose", () => {
  const body = '<p>{{ site.author }} {% include "private" %}</p><p># Heading</p>' +
    '<p>2. Text</p><p>![Picture](url)</p><p>**literal** &lt;script&gt;</p>';
  const markdown = toMarkdown(body);
  assert.doesNotMatch(markdown, /{{|{%|<script>/);
  const article = published(body);
  assert.equal(article.querySelector("h1, ol, img, strong, script"), null);
  assert.match(article.textContent, /{{ site.author }}/);
  assert.match(article.textContent, /\*\*literal\*\* <script>/);
});

test("toolbar restricts commands to safe actions on editor content", () => {
  const editor = document.querySelector("article");
  editor.textContent = "Text";
  const range = document.createRange();
  range.selectNodeContents(editor);
  const selection = document.getSelection();
  const commands = [];
  document.execCommand = (...args) => { commands.push(args); return true; };
  editor.focus();
  selection.removeAllRanges();
  selection.addRange(range);
  assert.equal(format(editor, "link", "https://example.org"), true);
  assert.deepEqual(commands.pop(), ["createLink", false, "https://example.org/"]);
  assert.throws(() => format(editor, "link", "javascript:bad()"), /link/);
  assert.equal(format(editor, "insertHTML", "<script>"), false);
  assert.equal(commands.length, 0);
});
