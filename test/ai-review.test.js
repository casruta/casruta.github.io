import { blogEdition } from "../src/js/blog-edition.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { digest, readReport, reports } from "../scripts/reports.js";

test("reviews both drafts locally without enabling a classifier or printing article text", () => {
  const keys = Object.keys(reports);
  const output = execFileSync(process.execPath, ["scripts/review-ai.js", ...keys, "--json"], { encoding: "utf8" });
  const reviews = JSON.parse(output);
  assert.deepEqual(Object.keys(reviews), keys);
  for (const key of keys) {
    const { en, fr } = reviews[key];
    assert.equal(en.sha256, digest(blogEdition(key, readReport(key))));
    assert.notEqual(en.sha256, fr.sha256);
    const opening = blogEdition(key, readReport(key)).match(/^[A-Z][\w ,’-]{40,}/m)[0];
    assert.ok(!output.includes(opening), key);
    for (const result of [en, fr]) {
      assert.ok(result.paragraphs > 0);
      assert.ok(result.style.sentences > 0);
      assert.ok(result.style.metrics.words_per_sentence > 0);
      assert.equal(result.pangram.status, "not_requested");
      assert.equal(result.detector.status, "not_requested");
      for (const flag of result.flags) console.log(key, result.language, flag);
    }
  }
});

test("Pangram exports and imports are local and scoped to one language", async () => {
  const { mkdtempSync, mkdirSync, readFileSync, writeFileSync, symlinkSync, rmSync } = await import("node:fs");
  const { join, resolve } = await import("node:path");
  const { tmpdir } = await import("node:os");
  const cwd = mkdtempSync(join(tmpdir(), "style-review-"));
  try {
    // Exercise the CLI in an isolated project without using the editor's private files.
    symlinkSync(resolve("docs"), join(cwd, "docs"), "dir");
    mkdirSync(join(cwd, "translations"));
    writeFileSync(join(cwd, "translations/weather.fr.json"), JSON.stringify({ "Sample prose.": "Texte privé." }));
    const draft = join(cwd, "weather.md");
    writeFileSync(draft, "Sample prose.");
    const scan = (...opts) => JSON.parse(execFileSync(process.execPath, [
      resolve("scripts/review-ai.js"), "weather", "--language=fr", "--json", ...opts,
    ], { cwd, env: { ...process.env, WEATHER_README: draft }, encoding: "utf8" }));
    const output = scan("--export-prose");
    assert.deepEqual(Object.keys(output.weather), ["fr"]);
    assert.equal(output.weather.fr.profile.status, "no_profile");
    const base = join(cwd, ".ai-review/pangram/weather.fr");
    const text = readFileSync(base + ".txt", "utf8");
    assert.equal(text, "Texte privé.");
    writeFileSync(base + ".json", JSON.stringify({
      stage: "STAGE_SUCCESS", version: "4.1", text,
      windows: [{ text, label: "AI-Assisted", confidence: "Low", start_index: 0, end_index: text.length }],
    }));
    const result = scan("--pangram-result");
    assert.equal(result.weather.fr.pangram.status, "imported");
    assert.equal(result.weather.fr.detector.status, "not_requested");
    assert.doesNotMatch(JSON.stringify(result), /Texte privé/);
    assert.equal(scan().weather.fr.pangram.status, "not_requested");
  } finally {
    rmSync(cwd, { force: true, recursive: true });
  }
});
