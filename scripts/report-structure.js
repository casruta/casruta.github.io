import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { JSDOM } from "jsdom";

export function needsOutline({ inputPath, data }) {
  if (!/(^|\/)src\/posts\//.test(inputPath)) return false;
  const { reportKey, authorship, researchReport, french } = data;
  return Boolean(reportKey || researchReport === true || french || authorship === "ai-assisted");
}

// Render the same bookmarks in both editions, including earlier shared URLs.
export function sectionAnchors(md) {
  md.core.ruler.after("inline", "section-anchors", ({ tokens, env }) => {
    if (!env?.sectionIds) return;
    const headings = tokens.filter(t => t.type === "heading_open");
    if (headings.length !== env.sectionIds.length) throw Error("Check the bilingual section bookmarks");
    headings.forEach((token, i) => token.attrSet("id", env.sectionIds[i]));
  });
}

// Reconstruct the outline from what readers actually see. Page furniture and
// the "Read next" heading must not count as part of the article.
export function outline(html) {
  const doc = JSDOM.fragment(html);
  const titles = doc.querySelectorAll("article h1");
  const body = doc.querySelector("article .post-content");
  if (titles.length !== 1 || !body) throw Error("Expected one article title and body");
  const lines = ["# " + titles[0].textContent.trim()];
  let section;
  for (const node of body.childNodes) {
    const text = node.textContent.trim().replace(/\s+/g, " ");
    if (node.nodeType === 8 || (node.nodeType === 3 && !text)) continue;
    if (node.matches?.("h1,h2,h3,h4,h5,h6")) {
      if (node.hidden) throw Error("Hidden heading");
      if (node.tagName === "H2") section = text;
      lines.push("#".repeat(Number(node.tagName[1])) + " " + text);
      continue;
    }
    if (!section) throw Error("Start the article with Introduction");
    if (node.querySelector?.("h1,h2,h3,h4,h5,h6")) throw Error("Nested article heading");
    if (node.matches?.("img,figure") || node.querySelector?.("img")) {
      if (!["Results", "Résultats"].includes(section)) throw Error("Place report charts in Results");
    }
    if (node.tagName === "UL") {
      for (const item of node.children) {
        if (item.tagName !== "LI" || !item.textContent.trim()) throw Error("Empty list item");
        lines.push("- " + item.textContent.trim().replace(/\s+/g, " "));
      }
    } else if (text && !node.hidden && !node.matches?.("script,style,template")) {
      lines.push(text);
    }
  }
  return lines.join("\n\n");
}

export function checkReports({ results, dir }) {
  const drafts = [];
  for (const page of results.filter(needsOutline)) {
    const fr = join(dir.output, "fr", relative(dir.output, page.outputPath));
    const editions = { en: page.content, fr: readFileSync(fr, "utf8") };
    for (const [lang, html] of Object.entries(editions)) {
      try {
        drafts.push({ path: page.url, lang, format: page.data.publicationFormat, text: outline(html) });
      } catch (error) {
        throw Error(page.url + " (" + lang + "): " + error.message);
      }
    }
  }
  execFileSync("python3", ["-B", "scripts/check-reports.py"], {
    input: JSON.stringify(drafts), stdio: "pipe",
  });
}
