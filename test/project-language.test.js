import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

test("The projects lexicon asks about units, stages, withdrawals and cause in context", () => {
  const run = spawnSync("python3", ["-B", "-c", String.raw`
import sys
sys.path.insert(0, "docs/analysis/tools")
from check_semantics import load, scan

book = load("reports/projects/review/lexicon.json")
for lang, phrase, rule in [
    ("en", "14 proposals across 17 disputes.", "unit"),
    ("fr", "17 dossiers de développement.", "unit"),
    ("en", "Then I checked how far each project got.", "progress"),
    ("fr", "J’ai vérifié jusqu’où chaque projet avait avancé.", "progress"),
    ("en", "Teck withdrew before a federal ruling.", "withdrawal-object"),
    ("fr", "Teck s’est retirée avant la décision.", "withdrawal-object"),
    ("en", "### Five developer withdrawals", "developer-outcomes"),
    ("fr", "### Cinq projets retirés par les promoteurs", "developer-outcomes"),
    ("en", "The opponents objected. Therefore the minister rejected the plan.", "causality"),
    ("fr", "Le conseil a protesté. Le ministre a donc refusé le projet.", "causality"),
    ("en", "The court overturned approval. The project therefore ended.", "appeal-effect"),
    ("fr", "La cour a annulé le permis. Le projet a donc été abandonné.", "appeal-effect"),
    ("en", "These cases show how often projects fail nationwide.", "national-rate"),
    ("fr", "Ces projets montrent à quelle fréquence les opposants gagnent au Canada.", "national-rate"),
]:
    assert rule in {f["rule"] for f in scan(phrase, lang, book)}, phrase
for lang, phrase in [
    ("en", "That got me thinking. The parties disputed the route. A legal dispute followed."),
    ("en", "Teck withdrew its application. The court overturned approval. Ottawa approved the expansion again."),
    ("fr", "Teck a retiré sa demande. Les parties ont réglé le litige."),
]:
    assert not list(scan(phrase, lang, book)), phrase
`], { encoding: "utf8" });
  assert.equal(run.status, 0, run.error?.message || run.stderr);
});
