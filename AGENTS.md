# Site maintenance

For the owner’s personal notes, follow the [Notes instructions](README.md#notes). Only correct spelling on explicit request. Preserve the original language, punctuation, wording and structure; do not generate or translate notes.

## Data analysis and charts

For analysis tasks, use the [data analysis harness](docs/analysis/data-analysis-harness.md) and [Velocity chart guide](docs/analysis/DATA_VISUALIZATION_STYLE.md#aligned-bar-values) from [the reviewed revision](https://github.com/casruta/DATA-HARNESS/tree/8b0e94dad3a9c9efe386fdcb39a08094d178c95a). Keep clean chart inputs separate from source data. Use Python for charts and align values under categories or in a right-hand column. Check the full image and a 375 px preview. Run `python -B docs/analysis/tools/check_release.py` with Matplotlib installed when changing the analysis tools.

Write in the [active voice](docs/analysis/PLAIN_LANGUAGE.md#active-voice) whenever possible in both languages. Ask “Who did what?” Name unfamiliar actors on first mention in each edition, give their verified role in plain language, and place the original source link right beside the statement that uses the name or term. For a finding about a decision, read the opening alone and ask “Who made the decision?” Lead with those responsible and keep “I” for methods and limits. Keep the level of certainty the source supports. Run `python -B docs/analysis/tools/check_readability.py --check-attribution --check-active-voice reports/projects/README.md` on the Canadian projects draft. For other articles, substitute the draft path. When a passage says “a group”, ask “A group of who, or a group of what?” Check the names, actions and decision maker against the primary source in each edition before sign-off.

The Alberta Weather post mirrors the upstream README. Keep its figure links, aspect ratios, captions and accessible table links intact. Make changes to its charts in the source repository and test the mirror with WEATHER_README set to the reviewed README path.

## Review vocabulary and meaning

For Bill C-39, read the [project lexicon](reports/projects/review/lexicon.json) before drafting. Compare source usage with `python -B docs/analysis/tools/build_lexicon.py reports/projects/review/lexicon.json reports/projects/sources/passages.csv`. Run `python -B docs/analysis/tools/check_semantics.py reports/projects/review/lexicon.json en reports/projects/README.md` and repeat with `fr` and the translated Markdown. Follow the [independent review](docs/analysis/SEMANTIC_REVIEW.md). Run `npm run verify:projects` for both editions. Recheck changed evidence and both readings before recording new hashes. For the four mirrored articles, use their [reviewed vocabulary and sources](reports/language/README.md). Check the exact upstream README and French translation together. Build a [lexicon](docs/analysis/LEXICON.md) from the underlying records when adding a new report.

## Review AI assistance

Run `npm run review:ai -- projects` for the Bill C-39 drafts. Substitute any report key from `scripts/reports.js` or provide several keys. For mirrored reports, set `REPORT_DIR` to reuse local snapshots, otherwise the script reads the upstream README. The test suite scans both languages of all reports when snapshots are available. Read the [review guide](docs/analysis/templates/ai-writing-review.md). Verify the author’s account and disclosures from the drafting history. Never set the article label, edit quotations or block publication based on detector results.

For optional local classifiers, run `npm run setup:ai` once with Python 3.11 or 3.12. It installs dependencies and verifies model assets under the ignored `.ai-review/` directory. Run `npm run review:ai -- projects --models` or `npm run --silent review:ai -- projects --models --json`. The script uses English and French Markdown line numbers, with shared line positions across the two languages. Keep output out of the public site.

Check the [style review instructions](README.md#private-style-review) before comparing the author’s voice. Use only confirmed independent originals for profiles. Keep profiles, exports and detector results under the ignored `.ai-review/` folder. Leave comparisons off when samples are unavailable. Never submit an article to an external detector without explicit permission.

## AI-assisted essay headlines

For full research reports, use a short, neutral question in sentence case. For opt-in news analysis, put the subject first and state the finding without a teaser or stronger claim than the records support. Aim for fewer than 12 words in English. Keep numbers when they clarify the question or distinguish the comparison. Give the exact period and result in the opening paragraph when they help answer the question.

Match the English title in scripts/reports.js to the source README heading and the French title to its translation. Keep existing URLs when a headline changes.

## Research articles

Use the [question and research design](docs/analysis/RESEARCH_DESIGN.md), [writing guide](docs/analysis/WRITING_GUIDE.md) and [composition workflow](docs/analysis/templates/research/COMPOSITION.md). For a new article, confirm the question before starting. Preserve the confirmed question when revising an existing article.

Apply the [five-section outline](docs/analysis/PLAIN_LANGUAGE.md#data-report-structure) by default to research posts, including standalone Markdown and imports. Use the research question as the sole H1. Follow it with Introduction, Key Findings, Data, Results and Conclusion. Translate the headings as Introduction, Faits saillants, Données, Résultats and Conclusion. Provide three to five findings. Use H3 topics only within Results. Put sources and methods in Data. Check the ending against the opening question.

Use `publicationFormat: "news-analysis"` for the Bill C-39 narrative and any future posts explicitly adopted into this format. Keep Introduction, Key Findings, Results and Conclusion in both languages. Omit a standalone Data section; keep essential scope and source links beside the claims and preserve case headings and existing bookmarks. In the repository, document who acted, when a decision changed, and whether the final outcome supports causal attribution. Independently verify the evidence and read both editions before recording approval.

Edit the Bill C-39 [narrative drafts](reports/projects/narrative/README.md) in both languages. For the four external reports, review the [blog editions](src/js/blog-edition.js) and their French translations. Every published edition must pass the structure checks for its chosen format. Only the separate historical Bill C-39 source report uses its [original validator](reports/projects/verification/legacy_structure.py). Follow [the site instructions](README.md#report-structure) and run both `npm test` and `npm run build`.
