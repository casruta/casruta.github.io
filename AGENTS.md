# Site maintenance

## Data analysis and charts

For analysis tasks, use the [data analysis harness](docs/analysis/data-analysis-harness.md) and [Velocity chart guide](docs/analysis/DATA_VISUALIZATION_STYLE.md#aligned-bar-values) from [the reviewed revision](https://github.com/casruta/data-analysis-harness/tree/1a3f3fc65b3a0516eefb46506b1e9720f1df59d4). Keep clean chart inputs separate from source data. Use Python for charts and align values under categories or in a right-hand column. Check the full image and a 375 px preview. Run `python -B docs/analysis/tools/check_release.py` with Matplotlib installed when changing the analysis tools.

The Alberta Weather post mirrors the upstream README. Keep its figure links, aspect ratios, captions and accessible table links intact. Make changes to its charts in the source repository and test the mirror with WEATHER_README set to the reviewed README path.

## AI-assisted essay headlines

Use a short, neutral question in sentence case. Aim for fewer than 12 words in English. Keep numbers when they clarify the question or distinguish the comparison. Give the exact period and result in the opening paragraph when they help answer the question.

Match the English title in scripts/reports.js to the source README heading and the French title to its translation. Keep existing URLs when a headline changes.
