import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { refreshReport } from "../src/js/refresh-report.js";
import { translateDraft } from "../scripts/reports.js";

test("the language review requires complete French prose", () => {
  assert.throws(() => translateDraft("police", "New paragraph.", {}), /police: missing French translation on line 1/);
});

test("each mirrored report checks its own terminology and reasoning", () => {
  const samples = {
    weather: ["Mapped drought coverage peaked.", "Les cinq stations représentent toute la province."],
    education: ["The last row shows a rise.", "Les allocations ont augmenté, donc les dépenses ont augmenté."],
    police: ["Four cases appear in both counts.", "Les hausses du budget ont réduit la criminalité."],
    csi: ["The survey covered 14 geographies.", "Cette proportion atteignait 58 % chez les victimes."],
  };
  for (const [key, [en, fr]] of Object.entries(samples)) {
    const check = spawnSync("python3", ["-B", "scripts/check-mirror.py", key], {
      input: JSON.stringify({ en, fr }), encoding: "utf8",
    });
    assert.equal(check.status, 1, key);
    for (const lang of ["en", "fr"]) assert.ok(check.stderr.includes('"language": "' + lang + '"'), check.stderr);
  }
});

test("the browser keeps the published copy when the source changes before review", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async url =>
    url === "/report-hashes.json" ? Response.json({ weather: "reviewed" }) : new Response("# New draft"));
  globalThis.document = {
    querySelector: () => ({ dataset: { reportKey: "weather", reportRepo: "AB-WEATHER-CHANGE", reportHash: "reviewed" } }),
  };
  try {
    await refreshReport();
    assert.equal(fetch.mock.calls.length, 2);
    assert.equal(fetch.mock.calls[1].arguments[0], "/report-hashes.json");
  } finally {
    delete globalThis.document;
  }
});
