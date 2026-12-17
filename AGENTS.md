# Site maintenance

## Data analysis and charts

For analysis tasks, use the [data analysis harness](docs/analysis/data-analysis-harness.md) and [Velocity chart guide](docs/analysis/DATA_VISUALIZATION_STYLE.md#aligned-bar-values) from [the reviewed revision](https://github.com/casruta/DATA-HARNESS/tree/7c345f306c956e6d6a3e473510e6890a714b8f3e). Keep clean chart inputs separate from source data. Use Python for charts and align values under categories or in a right-hand column. Check the full image and a 375 px preview. Run `python -B docs/analysis/tools/check_release.py` with Matplotlib installed when changing the analysis tools.

The local harness adds [attribution review](docs/analysis/templates/comprehension-review.md#review-attribution) to that revision. Run `python -B docs/analysis/tools/check_readability.py --check-attribution reports/projects/README.md` on the Canadian projects draft. For other articles, substitute the draft path. When a passage says “a group”, ask “A group of who, or a group of what?” Check the names, actions and decision maker against the primary source in each edition before sign-off.

The Alberta Weather post mirrors the upstream README. Keep its figure links, aspect ratios, captions and accessible table links intact. Make changes to its charts in the source repository and test the mirror with WEATHER_README set to the reviewed README path.

## AI-assisted essay headlines

Use a short, neutral question in sentence case. Aim for fewer than 12 words in English. Keep numbers when they clarify the question or distinguish the comparison. Give the exact period and result in the opening paragraph when they help answer the question.

Match the English title in scripts/reports.js to the source README heading and the French title to its translation. Keep existing URLs when a headline changes.

Follow the [data report standard](docs/analysis/PLAIN_LANGUAGE.md#data-report-structure) for imported articles. Run `npm test` to check both languages.
