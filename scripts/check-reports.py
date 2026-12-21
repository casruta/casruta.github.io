"""Validate both rendered editions with the chosen site publication format."""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docs/analysis/tools"))
from report_outline import check
from check_semantics import verify

PIPELINES = "indigenous-pipeline-challenges"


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
            check(draft["text"], draft["lang"], draft.get("format"))
        except ValueError as error:
            sys.exit(f'{draft["path"]} ({draft["lang"]}): {error}')
    if {d["lang"] for d in drafts if d["path"] == f"/posts/{PIPELINES}/"} != {"en", "fr"}:
        sys.exit("Missing a required pipeline report edition")
    verify_pipelines()
