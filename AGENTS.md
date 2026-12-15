# Site maintenance

## Data analysis and charts

For analysis tasks, use the [data analysis harness](docs/analysis/data-analysis-harness.md) and [Velocity chart guide](docs/analysis/DATA_VISUALIZATION_STYLE.md#aligned-bar-values) from [the reviewed revision](https://github.com/casruta/DATA-HARNESS/tree/5941b334e08571747b5de70d1709d335ba4a6e26). Keep clean chart inputs separate from source data. Use Python for charts and align values under categories or in a right-hand column. Check the full image and a 375 px preview. Run `python -B docs/analysis/tools/check_release.py` with Matplotlib installed when changing the analysis tools.

The Alberta Weather post mirrors the upstream README. Keep its figure links, aspect ratios, captions and accessible table links intact. Make changes to its charts in the source repository and test the mirror with WEATHER_README set to the reviewed README path.

## AI-assisted essay headlines

Use a short, neutral question in sentence case. Aim for fewer than 12 words in English. Keep numbers when they clarify the question or distinguish the comparison. Give the exact period and result in the opening paragraph when they help answer the question.

Match the English title in scripts/reports.js to the source README heading and the French title to its translation. Keep existing URLs when a headline changes.

Follow the [data report standard](docs/analysis/PLAIN_LANGUAGE.md#data-report-structure) for imported articles. Run `npm test` to check both languages.
