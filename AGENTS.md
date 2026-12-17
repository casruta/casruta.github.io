# Site maintenance

## Data analysis and charts

For analysis tasks, use the [data analysis harness](docs/analysis/data-analysis-harness.md) and [Velocity chart guide](docs/analysis/DATA_VISUALIZATION_STYLE.md#aligned-bar-values) from [the reviewed revision](https://github.com/casruta/DATA-HARNESS/tree/a92664b6193fc8f5e6ba112ededc3c90eca906bf). Keep clean chart inputs separate from source data. Use Python for charts and align values under categories or in a right-hand column. Check the full image and a 375 px preview. Run `python -B docs/analysis/tools/check_release.py` with Matplotlib installed when changing the analysis tools.

Write in the [active voice](docs/analysis/PLAIN_LANGUAGE.md#active-voice) whenever possible in both languages. Ask “Who did what?” For a finding about a decision, read the opening alone and ask “Who made the decision?” Lead with those responsible and keep “I” for methods and limits. Keep the level of certainty the source supports. Run `python -B docs/analysis/tools/check_readability.py --check-attribution --check-active-voice reports/projects/README.md` on the Canadian projects draft. For other articles, substitute the draft path. When a passage says “a group”, ask “A group of who, or a group of what?” Check the names, actions and decision maker against the primary source in each edition before sign-off.

The Alberta Weather post mirrors the upstream README. Keep its figure links, aspect ratios, captions and accessible table links intact. Make changes to its charts in the source repository and test the mirror with WEATHER_README set to the reviewed README path.

## AI-assisted essay headlines

Use a short, neutral question in sentence case. Aim for fewer than 12 words in English. Keep numbers when they clarify the question or distinguish the comparison. Give the exact period and result in the opening paragraph when they help answer the question.

Match the English title in scripts/reports.js to the source README heading and the French title to its translation. Keep existing URLs when a headline changes.

Follow the [data report standard](docs/analysis/PLAIN_LANGUAGE.md#data-report-structure) for imported articles. The Bill C-39 article opens with three key findings and puts the personal opening in the introduction. Keep the approval diagram immediately before that introduction and omit the abstract for this article only. Run `npm test` to check both languages.
