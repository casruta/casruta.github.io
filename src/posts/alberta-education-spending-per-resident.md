---
title: "Alberta Spent More on Education. How Much Did That Buy?"
subtitle: "Reported education spending reached $18.20 billion in 2025–26. In 2025 dollars, that was $612 less per resident than in 2018–19."
date: 2026-12-09
hashtags:
  - alberta
  - education
  - public-policy
  - inflation
---

Alberta reported spending **$18.20 billion** on schools and post-secondary education in 2025–26, up from **$14.85 billion** in 2018–19. Over those seven years, the province grew and prices rose. Once both changes are accounted for, reported education spending fell from **$4,209 to $3,597 per resident** in 2025 dollars, a decline of **14.6%**.[^accounts]

The latest year moved in the other direction. From 2024–25 to 2025–26, inflation-adjusted education spending per resident rose **1.6%**. Revised school operating allocations per pupil rose **4.6%** after inflation over the same school years. Those figures answer different questions, and the second uses preliminary enrolment.[^allocations]

## What the province spent per resident

<figure>
  <img src="https://raw.githubusercontent.com/casruta/AB-Population-Increase-vs-Education-Spending/80af25e1787bae633ebf8d694a1fbd580e400ff1/plots/education_expense_per_resident.png" alt="Alberta’s education spending per resident fell from $4,209 in 2018–19 to $3,597 in 2025–26 in 2025 dollars, with a small increase in the final year." loading="lazy">
  <figcaption>Alberta’s reported education expenses per resident, in 2025 dollars. <a href="https://github.com/casruta/AB-Population-Increase-vs-Education-Spending/blob/80af25e1787bae633ebf8d694a1fbd580e400ff1/budget_data/education_per_resident.csv">Chart data</a>.</figcaption>
</figure>

From 2018–19 to 2025–26, Alberta’s fiscal-year population grew **17.1%** and consumer prices increased **22.5%**. Holding purchasing power per resident steady would have required roughly **43.5%** more spending in current dollars. Reported education expenses rose roughly **22.6%**. That is how the province could spend more overall and still spend less per person after inflation.[^methods]

I use 2018–19 as the baseline because it was the last full fiscal year before the United Conservative Party took office. Alberta cautions that changes in accounting policy limit comparisons across years. The figures describe the change in reported spending from that baseline. CPI captures general purchasing power, while the cost of running schools can move at a different pace.[^accounts][^methods]

## What school authorities received per pupil

Spending per resident includes post-secondary education and uses Alberta’s entire population as the denominator. To examine school funding, we can look directly at school-authority expenses or provincial operating allocations and divide by the corresponding enrolment.

| Measure | School years | Real change per pupil |
| --- | --- | ---: |
| School-authority expenses excluding amortization | 2018–19 to 2021–22 | −9.1% |
| Reported expenses excluding amortization in 79 continuing authorities | 2023–24 to 2024–25 | −1.3% |
| Revised provincial operating allocations | 2024–25 to 2025–26 | +4.6% |

The comparisons cover public, separate, francophone, and charter authorities, including Early Childhood Services and excluding the two Lloydminster boards. The rows use different periods and, in the latest row, a different measure. Establishing actual spending per pupil for 2025–26 requires board financial statements and enrolment for the same authorities.[^allocations]

## How to read a record budget announcement

Alberta’s 2026 budget planned **$10.755 billion** for school operations excluding child care, **7.2%** above the prior-year forecast available when the budget was tabled. That measures growth in the planned operating budget in current dollars. To find out how much purchasing power schools actually gained per pupil, the relevant comparison will use full-year expenses, matched enrolment, and inflation.[^budget]

[^accounts]: [Alberta Annual Report 2025–26, fiscal summary](https://open.alberta.ca/dataset/7714457c-7527-443a-a7db-dd8c1c8ead86/resource/3d001693-e3c4-47ac-824c-604440df2eb0/download/goa-annual-report-2025-2026.pdf#page=14) and [audited statement of operations](https://open.alberta.ca/dataset/7714457c-7527-443a-a7db-dd8c1c8ead86/resource/3d001693-e3c4-47ac-824c-604440df2eb0/download/goa-annual-report-2025-2026.pdf#page=28).

[^methods]: The analysis uses a four-quarter population average and April–March CPI to align with Alberta’s fiscal year. See [Statistics Canada’s quarterly population estimates](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1710000901), [monthly CPI](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810000401), and the [full analysis and methods](https://github.com/casruta/AB-Population-Increase-vs-Education-Spending/blob/80af25e1787bae633ebf8d694a1fbd580e400ff1/README.md).

[^allocations]: [Per-pupil definitions and methods](https://github.com/casruta/AB-Population-Increase-vs-Education-Spending/blob/a61ab886a14de3b63f3381af8e3226427a584cf6/docs/CURRENT_METHODS.md) and the [review of the 79-authority comparison](https://github.com/casruta/AB-Population-Increase-vs-Education-Spending/blob/a61ab886a14de3b63f3381af8e3226427a584cf6/docs/research/refresh-finance/comparative79_review.md). The latest per-pupil allocation calculation uses preliminary enrolment.

[^budget]: [Alberta Budget 2026 Fiscal Plan, pp. 78–79](https://open.alberta.ca/dataset/3393a7b5-07bf-4b9f-8aaf-a6d89273297b/resource/58a8d024-398f-482e-b1c2-81a754a97253/download/budget-2026-fiscal-plan-2026-29.pdf#page=81).
