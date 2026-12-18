import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkReports, needsOutline } from "../scripts/report-structure.js";

test("runs the pinned harness's positive and negative outline tests", () => {
  execFileSync("python3", ["-B", "-m", "unittest", "test_structure"], {
    cwd: "docs/analysis/tools",
  });
});

test("all report revisions use the current outline", () => {
  const check = data => needsOutline({ inputPath: "./src/posts/new.md", data });
  // Both of these published snapshots used to bypass validation.
  assert.equal(check({ reportKey: "weather", reportHash: "eef2bd89af7807aced424102d8b6a87d6bd41db8547886c5b0552036c99a8e9f" }), true);
  assert.equal(check({ reportKey: "projects", reportHash: "cd0fc857d0f2a047c1725b2d7f810f50d32655c83358da6e021177c59bdb4f21" }), true);
  assert.equal(check({ reportKey: "another" }), true);
  assert.equal(check({ researchReport: true, authorship: "human-written" }), true);
  assert.equal(check({ authorship: "ai-assisted" }), true);
  assert.equal(check({ french: { title: "Question" } }), true);
  assert.equal(check({ authorship: "human-written", research: { projects: [] } }), false);
});

test("checks the rendered French and English articles before deployment", t => {
  const output = mkdtempSync(join(tmpdir(), "report-outline-"));
  t.after(() => rmSync(output, { recursive: true, force: true }));
  const html = `<article><h1>What changed?</h1><div class="post-content">
    <h2>Introduction</h2><p>The board met.</p>
    <h2>Key Findings</h2><ul><li>First.</li><li>Second.</li><li>Third.</li></ul>
    <h2>Data</h2><p>Meeting records.</p>
    <h2>Results</h2><h3>Vote</h3><p>The motion passed.</p>
    <h2>Conclusion</h2><p>The rule changed.</p></div></article>`;
  const french = html.replace("Key Findings", "Faits saillants").replace("Data", "Données")
    .replace("Results", "Résultats");
  const run = (content, translation) => {
    writeFileSync(join(output, "fr", "index.html"), translation);
    checkReports({ dir: { output }, results: [{
      inputPath: "./src/posts/indigenous-pipeline-challenges.md",
      outputPath: join(output, "index.html"),
      url: "/posts/indigenous-pipeline-challenges/",
      data: { researchReport: true }, content,
    }] });
  };
  mkdirSync(join(output, "fr"));
  run(html, french);
  for (const bad of [
    html.replace("Key Findings", "Key findings"),
    html.replace("Conclusion", "Results"),
    html.replace("What changed?", "Findings"),
    html.replace("<li>Third.</li>", ""),
    html.replace("<h3>Vote</h3>", ""),
    html.replace("<p>Meeting records.</p>", "<!-- TODO -->"),
    html.replace("<h2>Data", "<h3>Scope</h3><p>Local.</p><h2>Data"),
    html.replace("<h2>Introduction", "<img src='chart.svg'><h2>Introduction"),
  ]) assert.throws(() => run(bad, french));
  for (const bad of [
    french.replace("Faits saillants", "Key Findings"),
    french.replace("<h2>Résultats", "<h2>Méthodes</h2><p>Test.</p><h2>Résultats"),
    french.replace("<h3>Vote", "<h2>Vote"),
    french.replace("Données", "Méthodes"),
    french.replace("<li>First.</li>", ""),
    french.replace("Résultats", "Conclusion"),
  ]) assert.throws(() => run(html, bad));
});
