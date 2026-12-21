"""Validate both rendered editions with the chosen site publication format."""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docs/analysis/tools"))
from report_outline import check
from check_semantics import verify

def verify_archived_pipelines():
    folder = ROOT / "reports/language/pipelines"
    drafts = {
        "en": (folder / "archived.en.md").read_text(encoding="utf8"),
        "fr": (folder / "archived.fr.md").read_text(encoding="utf8"),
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
    verify_archived_pipelines()
