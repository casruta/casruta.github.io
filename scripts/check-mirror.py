"""Verify the bilingual Markdown that Eleventy is about to publish."""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'docs/analysis/tools'))
from check_semantics import verify


if __name__ == '__main__':
    folder = ROOT / 'reports/language' / sys.argv[1]
    verify(json.load(sys.stdin), folder / 'lexicon.json', folder / 'passages.csv',
           folder / 'semantic-review.json')
