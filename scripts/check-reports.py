"""Apply the pinned five-section harness to both rendered editions."""
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docs/analysis/tools"))
from check_structure import SECTIONS, validate
from check_semantics import verify

FRENCH = ("Introduction", "Faits saillants", "Données", "Résultats", "Conclusion")
PIPELINES = "indigenous-pipeline-challenges"


def check(text, lang):
    if lang == "fr":
        headings = re.findall(r"^## (.*)$", text, re.M)
        if headings != list(FRENCH):
            raise ValueError("Expected these French sections in order: " + ", ".join(FRENCH))
        labels = dict(zip(FRENCH, SECTIONS))
        text = re.sub(r"^## (.*)$", lambda m: "## " + labels[m[1]], text, flags=re.M)
    validate(text)


def verify_pipelines():
    folder = ROOT / "reports/language/pipelines"
    drafts = {
        "en": (ROOT / f"src/posts/{PIPELINES}.md").read_text(encoding="utf8"),
        "fr": (ROOT / f"translations/{PIPELINES}.fr.md").read_text(encoding="utf8"),
    }
    verify(drafts, folder / "lexicon.json", ROOT / "reports/projects/sources/passages.csv",
           folder / "semantic-review.json")


if __name__ == "__main__":
    drafts = json.load(sys.stdin)
    for draft in drafts:
        try:
            check(draft["text"], draft["lang"])
        except ValueError as error:
            sys.exit(f'{draft["path"]} ({draft["lang"]}): {error}')
    if {d["lang"] for d in drafts if d["path"] == f"/posts/{PIPELINES}/"} != {"en", "fr"}:
        sys.exit("Missing a required pipeline report edition")
    verify_pipelines()
