# Reading the narrative editions

## December 21, 2026: point-first edition

Claude, an AI model, rewrote the article at the author's request. Two separate AI agents then reviewed it. Neither wrote it, and neither saw the drafting conversation. No human peer, legal or language review took place.

The reader first read the title, introduction and key findings, then both full editions and the chart, without access to the records. After corrections, the reader gave this account:

> Among 17 contested projects, governments, regulators, courts or developers made every final decision, while opponents sometimes shaped those decisions, most clearly in three cases. The sample was chosen for its objections, so it gives no national rate, and the blame placed on opponents is the author's judgment, which the records cannot prove.

The first reading returned "fix first". The reader asked for the three clearest cases to be named, for federal and provincial decisions to be separated, for the lifted Keystone XL order and Teck's full reason to be stated, and for several French corrections. The reader's rereadings were no longer blind. The final one passed.

The source verifier worked offline from the register, excerpts and data tables. The first check also returned "fix first" and found four errors:

- The draft said no blockade had stopped a project. Item R1-22 and sources C104 and C105 link Pictou Landing First Nation's 2014 blockade to the Boat Harbour deadline. The article now explains this and keeps the limit that the province set the deadline.
- The counting rule omitted the requirement that the objection fall within the period.
- The Bill C-39 transition was tied to the wrong date.
- The Kiggavik warning had lost its 2015 date, which falls before the study period.

The verifier recomputed the outcomes, the 16 objections, 12 decisions and 10 projects, and the chart totals, and confirmed that the French matches. The final check passed. After it, one sentence in the conclusion changed to wording that both reviewers had proposed ("Unelected bodies had the final say on three").

**Later correction, same day.** The article had said the author's view did not fit Pacific NorthWest LNG, whose owners blamed prices. News reports outside the project data describe three federal court challenges and an occupation of the proposed site. The paragraph now mentions them, links to the [argument map](../narrative/argument.md), and says they were not counted. The same reader and verifier first returned "fix first" because the sentence cited no source. Both passed the corrected paragraph in English and French. The verifier worked from summaries of the news pages, not the pages themselves.

**Limits.** The verifier used excerpts, locators and review notes, not the original documents. The word "blockade" comes from the C104 locator and item R1-22. Nobody checked the author's personal statements in the introduction.

## December 21, 2026: timeline edition

The independent bilingual reader first checked the opening, then the timelines, causal wording, and chart. The reading was:

> Opponents made a documented difference where a community vote activated the developer’s commitment or a legal challenge persuaded a tribunal. A restarted review or overturned approval does not itself establish who caused a cancellation.

The reader confirmed that objections, authorizations, the later project outcome and the reason for that outcome stay distinct. The cases open with Kincardine and Ostrander Point, return to the named Indigenous and environmental actors, and contrast the two pipeline rulings with later executive decisions. Both editions specify the Kincardine commitment, the Coastal GasLink Section 8 timing, and the study’s time and decision criteria. The chart’s bars count projects and can overlap. Its French prose and alternative text match the English; the shared chart image labels remain English.

The separate source verifier checked new dates and attribution against the archived and public decision records. The [argument map](../narrative/argument.md) links the decisions. The verifier distinguished the 292 days to Cabinet’s Trans Mountain reapproval from the 295 days to the regulator’s certificate, and confirmed that the Energy East withdrawal letter does not attribute the decision to a named group. The prior review counts, source records, and figure inputs were not changed.

The original author’s opening is now [archived](../narrative/original-opening.md), not part of the results-first published edition. The prior review below is retained as history. No independent human peer or legal review took place.

On 18 December 2026 three AI reviewers independently checked the argument, the visuals and the evidence in English and French. No human peer review or legal review took place in this round.

## Five-section edition

On 18 December 2026 an independent AI reader checked the opening sentences in both languages, then read the full articles. A separate AI verifier checked the findings against the retained records and receipts, including the 210 actions and the 68 detailed reviews. Both checked the unchanged chart, captions and table. The original visual review below remains on file.

> The reader traced 16 objections to 12 decisions on 10 projects and distinguished the vote and two appeals from changes to the review process.

The introduction retains the author’s four paragraphs. Data explains how the cases were selected and which questions the records can answer. The five questions under Results lead from project outcomes to the proposed changes in Bill C-39.

## What the reader understood

After reading only the [opening sentences](openings.txt) in English and their French equivalents, the reader described the argument this way.

> The story turns on the difference between raising an objection, changing a decision and ending a project.

The reader identified the author’s initial expectation about unions and environmental groups. The French opening makes the question about political authority explicit in its second sentence. Reading the full article, the reviewer distinguished the Saugeen Ojibway Nation vote, which Ontario Power Generation promised to honour, from the change of hearing panel that left Energy East’s application open. The reader also identified who chose what to do after the Northern Gateway and Trans Mountain judgments.

The reader counted 12 decisions on 10 projects. Four dealt with procedure, six with authorizations, one was a board recommendation and one was a company notice. The two groups’ totals of nine and five include two shared decisions. The reviews found no basis for assigning a national cancellation rate or measuring the effect of restarting the Energy East review on the developers’ decision to withdraw.

## Chart and table

A separate reviewer saw the chart, captions and outcome tables in isolation.

> Each project counts once per bar and can appear in several bars. Environmental support at zero means no support was found in the records.

The bars alone imply an overlap of six to eight projects. The records show that all eight projects with Indigenous support also drew an Indigenous objection. Different people or different applications may account for the two positions. The table counts each project once. Six refusals, three overturned approvals without replacement and five developer exits account for 14 proposals. Two pipelines entered service and one operating mill closed.

## What changed after review

The revised French text identifies the Commission as the recipient of Cabinet’s instructions. It also makes the effect of the vote at Kincardine explicit and gives readers French labels for the supporting records. Both editions specify the limit for each consultation extension. The reader and verifier rechecked the revised passages.

The verifier compared the [requests](../data/participants.csv) and [decisions](../data/rulings-reviewed.csv), recalculated the chart and the count of explicit opposition, and checked the case evidence and parliamentary texts. The [verification report](../verification/review-report.md) records which online copies matched the archive. Checks of both rendered editions at 375 and 1,280 pixels found no horizontal overflow in the article or table.

## Preserving the introduction

The English opening reproduces the four author-written paragraphs from [the author’s revision](https://github.com/casruta/C-39/blob/32ac773bc2da79d67eb56b58c4ea733f19ebd61a/reports/projects/README.md). Only the editing delimiters and trailing whitespace were removed. A site test compares the Markdown and rendered wording, including emphasis. Collective pronouns in these paragraphs refer to citizens. The two active-voice advisories remain in the protected wording. The introduction expresses the author’s perspective. The study does not measure public funding for organizations or classify every project as a national interest project.

## Comparison with the full report

| Feature | Full report | Narrative article |
| --- | --- | --- |
| English prose words using the same readability tool | 3,242 | 2,984 |
| Links to external records, including repeat citations | 84 | 122 |
| Opening | Key findings and an introduction | The author’s question |
| Case coverage | Detailed accounts of 17 cases | Outcomes, named participants and their influence, including all five developer exits |
| End | Disclosure | Accountability, conclusion and disclosure |

Word counts exclude headings, tables and source-only citations. The remaining length and name prompts include the mine descriptions, corporate names, the Union of BC Indian Chiefs and the names of projects. Both editions explain what the liquefied natural gas terminal would handle. French readers have a translated caption, walkthrough and alternative text for the shared chart.
