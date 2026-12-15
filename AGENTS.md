# Site maintenance

Before editing or regenerating any writing, apply [Protect my words](docs/analysis/data-analysis-harness.md#protect-my-words). Respect passages between `#!#` and `\#!#` and human-written front matter even when a general rewrite is requested.

## Data analysis and charts

For analysis tasks, use the [data analysis harness](docs/analysis/data-analysis-harness.md) and [Velocity chart guide](docs/analysis/DATA_VISUALIZATION_STYLE.md#aligned-bar-values) from [the reviewed revision](https://github.com/casruta/data-analysis-harness/tree/b060d5377baee7f234b2b7e739c6b9d2d7bb5b0d). Keep clean chart inputs separate from source data. Use Python for charts and align values under categories or in a right-hand column. Check the full image and a 375 px preview. Run `python -B docs/analysis/tools/check_release.py` with Matplotlib installed when changing the analysis tools.

The Alberta Weather post mirrors the upstream README. Keep its figure links, aspect ratios, captions and accessible table links intact. Make changes to its charts in the source repository and test the mirror with WEATHER_README set to the reviewed README path.
