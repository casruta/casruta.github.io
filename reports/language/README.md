# Editorial review of four research articles

I checked the English and French versions against the same evidence. Each row links to the exact article revision, the translation file and the records behind the wording. The figures and underlying calculations remain unchanged.

| Article | What the revision clarifies | Review material |
| --- | --- | --- |
| [Alberta climate](https://github.com/casruta/AB-WEATHER-CHANGE/blob/621a14c1b3c820bddd6aed1d0f6cf89d1ac88dc8/README.md) | The 56% drought figure averages the area in moderate or worse drought across twelve monthly maps in 2023. The five rainfall stations cannot establish a provincial rainfall trend. | [French](../../translations/weather.fr.json) · [Evidence](weather/passages.csv) · [Review](weather/semantic-review.json) |
| [Edmonton police spending](https://github.com/casruta/AB-EPS-SPENDING/blob/f0778fca4c3b115aecf5f33d1cebcb9ebdbe5e39/README.md) | The violent-crime rate fell in the budget year and again the next year for 4 of 13 budget increases in current dollars. Adjusting the budget for population and inflation gives 4 of 9. A separate analysis uses actual spending. | [French](../../translations/police.fr.json) · [Evidence](police/passages.csv) · [Review](police/semantic-review.json) · [PDF](https://github.com/casruta/AB-EPS-SPENDING/blob/f0778fca4c3b115aecf5f33d1cebcb9ebdbe5e39/output/edmonton-police-spending.pdf) |
| [Education spending](https://github.com/casruta/AB-EDUCATION-SPENDING/blob/16c7b9055bb98179c793e2875fb587eee3e907da/README.md) | The province-wide comparison counts residents. The school comparisons use pupils and distinguish expenses reported by 79 authorities from revised provincial allocations. | [French](../../translations/education.fr.json) · [Evidence](education/passages.csv) · [Review](education/semantic-review.json) |
| [Crime Severity Index](https://github.com/casruta/CRIME-SEVERITY-INDEX/blob/800679667116761f34a0bab7a289b24ccadc4b0c/README.md) | The 2016 survey found that 45% of all respondents and 58% of respondents who reported violent victimization thought crime had increased. The two percentages describe different groups in the same survey. | [French](../../translations/csi.fr.json) · [Evidence](csi/passages.csv) · [Review](csi/semantic-review.json) |

## Reviewing a revision

Each folder contains a bilingual [lexicon](../../docs/analysis/LEXICON.md), excerpts from retained records with links to exact lines, and the [independent readings](../../docs/analysis/SEMANTIC_REVIEW.md). Examples in the lexicons are editorial paraphrases. The excerpts include derived tables and methods notes. Follow each article’s source register for the original government records.

Use the research repository’s README to prepare the [blog edition](../../src/js/blog-edition.js), then translate it with the matching French file. Review and fingerprint both complete blog drafts, including the conclusion. For a coordinated review before the research branches reach main, put the four candidate READMEs in a temporary directory as `weather.md`, `police.md`, `education.md` and `csi.md`. Set `REPORT_DIR` to that directory. The Canadian projects report lives in this repository.

Run `npm test` and `npm run build` from the blog root. The build checks both drafts, the source excerpts and the review records. When wording or evidence changes, repeat the reading and source checks before recording the new hashes. The reader and verifier in this review were separate AI agents.
