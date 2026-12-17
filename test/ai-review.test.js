import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { digest, readReport, reports } from "../scripts/reports.js";

test("reviews both drafts locally without enabling a classifier or printing article text", () => {
  const keys = process.env.REPORT_DIR ? Object.keys(reports) : ["projects"];
  const output = execFileSync(process.execPath, ["scripts/review-ai.js", ...keys, "--json"], { encoding: "utf8" });
  const reviews = JSON.parse(output);
  assert.deepEqual(Object.keys(reviews), keys);
  for (const key of keys) {
    const { en, fr } = reviews[key];
    assert.equal(en.sha256, digest(readReport(key)));
    assert.notEqual(en.sha256, fr.sha256);
    for (const result of [en, fr]) {
      assert.ok(result.paragraphs > 0);
      assert.equal(result.detector.status, "not_requested");
      for (const flag of result.flags) console.log(key, result.language, flag);
    }
  }
  assert.doesNotMatch(output, /Ostrander Point/);
});
