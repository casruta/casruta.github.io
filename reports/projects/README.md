# How did organized opposition change Canadian development projects?

## Abstract

**Organized opposition changed where some Canadian projects could go and whether others could proceed.** At Kincardine, Ontario Power Generation abandoned a proposed nuclear waste site after a vote. At Trans Mountain, a successful court challenge overturned the expansion’s approval. The pipeline later opened on a revised route.

We examined 27 Canadian project files from 4 November 2015 to 16 December 2026 and a separate set of 51 Alberta wind and solar rulings. The records show which decisions changed. They cannot tell us how much the objections changed Canadian income.

## Key findings

- In Alberta, the median wait for a ruling was 188 days longer when the regulator recorded an organized objection. Among files with a hearing notice, the gap fell to 10.5 days. Neither gap measures how much time objections added.
- Eight of 17 selected project files contained both Indigenous objections and Indigenous support for at least one part of the proposal. Different groups could take different positions.
- At an 8% discount rate, Northern Gateway’s sponsor projected a net benefit to Canada of $23.5 billion in 2012 dollars. Removing the assumed increase in oil prices turned that forecast into a net cost of $209 million at the same discount rate.
- [Bill C-39](#bill-c-39) could shorten some federal reviews. At Trans Mountain, work on two issues overlapped, so finishing one sooner might have saved no time overall.

## Introduction

A solar farm near Edmonton illustrates what an approval count can miss. The Lac Ste. Anne Métis Community Association asked the Alberta Utilities Commission to refuse Airport City Solar or impose conditions. The commission [approved the plant](https://prd-api-efiling20.auc.ab.ca/Anonymous/DownloadPublicDocumentAsync/803914) in March 2024. It also required a 30-metre setback from permanent watercourses and gave the association a say in weed control and reclamation plans.

A separate order put a dollar figure on participation. The commission [ordered the developer to reimburse the association](https://prd-api-efiling20.auc.ab.ca/Anonymous/DownloadPublicDocumentAsync/805551) $86,441.39 for participation costs, including an interim award. That amount tells us what the developer owed. It tells us little about the value of protecting a watercourse or how soon the plant could have opened.

## Data sources

We started with [17 projects selected because they were disputed](data/projects.csv). We added ten files to examine other outcomes, including investments that went ahead. We compared court reasons and regulatory decisions with statements from Indigenous governments, environmental organizations, unions and developers. We checked later financial reports for what happened after a ruling.

The Alberta comparison began with decision titles containing “wind”, “solar” or “photovoltaic”. We retained [51 initial rulings](data/rulings.csv) on generation proposals issued in 2023–25. The search missed some projects with other titles and excludes proposals withdrawn before a ruling.

[Printable research brief in English](brief.pdf) · [Sources and calculations](methods.md)

## Statistical methods

We counted each decision once, even when several organizations won the same court order. Each of 68 selected actions across 19 files received two AI ratings. The ratings agreed on 55 actions before a third review resolved the differences. We counted a request as successful if the decision granted the remedy sought or expressly gave weight to the participant’s evidence.

For Alberta, an organized objection included a request by a group or municipality to refuse, move or change a project. Only three rulings clearly recorded such a request from an Indigenous body, environmental organization or union. The wider comparison includes local groups. A ruling can omit concerns raised earlier.

We measured calendar days from the public notice of an application to the first ruling. A separate hearing notice sets out how the commission will hear the case. We compared the median, or middle wait, first for all files with a known start date and clear objection status, then for those that also had a hearing notice.

## Results

### Time to a ruling

**The difference in waiting times depended on which projects we compared.** Of the 44 files with the dates and classifications we needed, 20 of 21 with an organized objection had a hearing notice. Only five of 23 without a recorded objection had one.

![Median days with and without a recorded organized objection were 322 and 134 across 44 files, then 322.5 and 312 among 25 with both notices.](figures/time.png)

**Figure 1. The median wait for projects with objections changed from 322 to 322.5 days when we required both notices.** For projects without a recorded objection, it rose from 134 to 312 days. The bars cover Alberta wind and solar rulings in 2023–25. [Chart data](data/time.csv) · [Notice dates](data/notices.csv)

Westlock Solar was the middle case among the five with both notices and no recorded organized objection. The county expressed concern about development on good farmland but explicitly declined to oppose this proposal. The commission [refused the project](https://prd-api-efiling20.auc.ab.ca/Anonymous/DownloadPublicDocumentAsync/813746) 312 days after the [application notice](https://prd-api-efiling20.auc.ab.ca/Anonymous/DownloadPublicDocumentAsync/798232).

Neither comparison isolates the time an objection added. A difficult site can prompt both a longer review and more objections. An objection can itself prompt a hearing. Restricting the comparison to hearings can therefore hide part of the effect we want to measure.

### Refusals

**The refusal comparison reversed direction in 2025.** In 2023 and 2024 combined, the commission refused one of 15 projects with a recorded organized objection and three of 19 without one. In 2025, it refused three of nine with an objection and none of seven without one. One ruling in 2024 had an unclear classification. [Rulings by year](data/rulings.csv)

### Support and opposition

**A group could favour one route without endorsing the project.** The Coldwater Indian Band [favoured a western route](https://apps.cer-rec.gc.ca/REGDOCS/File/Download/4099855#page=10) for Trans Mountain to protect its drinking water. It expressly withheld support for the expansion itself. The [regulator chose the western route](https://publications.gc.ca/collections/collection_2022/rec-cer/NE22-1-2021-2-eng.pdf#page=7), 2.85 kilometres longer than the eastern option.

![Among 17 disputed files, Indigenous participants raised objections in 15 and recorded support in eight. Environmental groups did so in 15 and zero, and labour groups in four and seven.](figures/positions.png)

**Figure 2. All eight files with recorded Indigenous support also contained an Indigenous objection.** Counts cover 17 selected disputes from November 2015 through December 2026. Support includes conditional backing and preferences about a single step. A file can include several organizations and positions at different times. Zero means we found no record. [Chart data](data/positions.csv) · [Project key](data/projects.csv)

Requiring an organization to endorse the development itself in its own name narrowed the Indigenous count to four files. Labour organizations backed development in seven. Both counts include conditional endorsements. [Support definitions and counts](data/support.csv)

### Decisions and construction

**We traced 16 objections to 12 Canadian decisions across ten project files.** We required both the objection and decision to fall within the study period and the outcome of the request to be clear. Only one of those decisions concerned a project for which we could confirm an initial Canadian cost above $100 million. That was the 2018 Trans Mountain judgment. A large project can drop out of this count simply because its first budget is missing. [How the count changes](data/decisions.csv)

At Trans Mountain, the Federal Court of Appeal [set aside federal approval](https://gazette.gc.ca/rp-pr/p1/2019/2019-06-22/html/sup1-eng.html) over shortcomings in Indigenous consultation and the assessment of marine shipping. A [new certificate](https://apps.cer-rec.gc.ca/REGDOCS/File/Download/3797390) followed 295 days later. The expanded pipeline [entered service on 1 May 2024](https://docs.transmountain.com/Corporate-Reports/TMC-12.31.24-Management-Report-Final.pdf#page=3). We know how long it took to restore the authorization. We cannot tell how much earlier oil would have flowed without the challenge.

At Kincardine, Ontario Power Generation had agreed to respect the Saugeen Ojibway Nation’s decision on a proposed repository for low- and intermediate-level radioactive waste. On 31 January 2020, [1,058 voted against the proposal and 170 in favour](https://www.saugeenojibwaynation.ca/sites/default/files/inline-images/Press-Release-Vote_Page_1-791x1024.jpg). On 20 February, the utility [gave notice to end the host agreement](https://www.kincardine.ca/media/in4djzfo/2020auditedfinancialstatements.pdf#page=28). The vote settled the choice of that site. The utility still had to manage the waste.

### Northern Gateway’s price assumption

**One assumption about oil prices changed the sign of the estimated benefit to Canada.** Northern Gateway’s consultants assumed access to another export market would raise the price producers received for western Canadian oil, even on barrels they shipped by other routes. They held Canadian oil production constant across the two alternatives.

| Oil price assumption | Canadian net benefit at 8% |
| --- | ---: |
| Sponsor’s projected price increase | $23.533 billion |
| Half the price effect for five years | $3.651 billion |
| No price increase | −$209 million |

The [sponsor’s 2012 study](https://apps.cer-rec.gc.ca/REGDOCS/File/Download/832978#page=88) used an 8% discount rate to express future benefits and costs in 2012 Canadian dollars. The $23.742 billion difference between the first and last rows includes gains to producers and governments, less higher costs for refiners. At a 5% discount rate, even the case without a price increase showed a positive benefit of $1.632 billion. [Alternative assumptions](data/gateway.csv)

The amount Enbridge recorded after cancellation answered a different question. After the court overturned approval and [Cabinet directed rejection](https://gazette.gc.ca/rp-pr/p1/2016/2016-12-10/html/order-decret-eng.html), [Enbridge reduced the value of its investment](https://www.sec.gov/Archives/edgar/data/895728/000110465917010184/a16-23211_1ex99d6.htm) by $373 million before tax, allowing for recoveries from potential shippers. That accounting loss cannot establish which oil price forecast would have come true.

### Bill C-39

**A faster federal review would bring a project into service sooner only if that review held up the work.** The Carney government’s [Bill C-39, the *Building Canada Strong Act*](https://www.parl.ca/legisinfo/en/bill/45-1/c-39), received royal assent on 16 December 2026. Its federal pipeline provisions address a different process from the Alberta wind and solar rulings. The 188-day gap in Alberta gives us no estimate of how much time the law could save.

The [text passed by the House](https://www.parl.ca/DocumentViewer/en/45-1/bill/C-39/third-reading) sets deadlines for the regulator’s report on a new pipeline application. The deadline depends on the length of new right of way the pipeline requires. The minister can extend it by up to 90 days when necessary to meet the Crown’s duty to consult Indigenous peoples. [Timing rules and French text](methods.md#bill-c-39)

Trans Mountain illustrates why the distinction matters. After the 2018 judgment, the National Energy Board spent 155 days reconsidering the effects of marine shipping. The federal government [reopened consultation with Indigenous groups](https://gazette.gc.ca/rp-pr/p1/2019/2019-06-22/html/sup1-eng.html) while that work was underway. Cabinet later extended its decision deadline to 18 June 2019 to allow more time for consultation. Even if the Board had finished a month earlier, Cabinet could still have needed until June 2019 to decide.

At Kincardine, a shorter review would still have left Ontario Power Generation’s commitment to respect the Nation’s vote in place.

## Disclosures

The study used AI agents to collect records, check calculations and review classifications. It has had no independent human peer review. The 17 disputes and the Alberta rulings cannot establish a Canadian cancellation rate or a national dollar loss attributable to opposition. [Review limits and supporting records](methods.md)
