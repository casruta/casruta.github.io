// These four research repositories publish a seven-section README. Keep their
// evidence, links and disclosures together with the blog's reviewed endings.
const conclusions = {
  weather: "Alberta warmed by an estimated 0.31 °C per decade from 1948 to 2024, even though 39 of the 76 year-to-year comparisons showed a drop in temperature. Winters warmed fastest. From 1949 to 2023, total precipitation showed no clear trend. That provincial measure combines rain and snow, so it cannot show how rainfall alone changed.",
  police: "From 2011 to 2024, Edmonton’s total police operating budget rose 13 times in current dollars. In four of those cases, the violent-crime rate fell that year and again the next year. Actual spending gave little indication of what would happen the following year. Across 14 comparisons, the correlation between changes in spending per resident after inflation and changes in the violent-crime rate a year later was −0.05. These comparisons cannot establish what effect any one budget decision had on crime.",
  csi: "Canada’s overall Crime Severity Index fell 5.9% from 2019 to 2025. A drop of 11.8% in the non-violent index more than offset a 7.7% rise in the violent index. British Columbia, Saskatchewan, Manitoba and Yukon also recorded a lower overall index alongside a higher violent index.",
  education: "Alberta’s education spending grew faster than its population from 2018–19 to 2025–26. The extra 4.7% per resident fell short of the 22.5% rise in prices. After inflation, Alberta spent 14.6% less per resident. The separate figures for school operating allocations show how much the province assigned per pupil. The school authorities’ accounts show how much they spent.",
};

export function blogEdition(key, source) {
  if (!Object.hasOwn(conclusions, key)) return source;
  const parts = source.replaceAll("\r\n", "\n").split(/^## (.+)$/m);
  const headings = parts.filter((_, i) => i % 2 === 1);
  const original = ["Abstract", "Key findings", "Introduction", "Data sources",
    "Statistical methods", "Results", "Disclosures"];
  // Pass through new outlines for the same bilingual checks as local articles.
  if (headings.length !== original.length || headings.some((h, i) => h !== original[i])) return source;

  const [title, abstract, findings, intro, sources, methods, results, disclosures] =
    parts.filter((_, i) => i % 2 === 0).map(s => s.trim());
  // CSI defines the index in its abstract. The second police paragraph explains
  // the comparison. Keep that context in the introduction, ahead of the findings.
  const paragraphs = abstract.split(/\n\n+/);
  const highlights = paragraphs.splice(0, key === "csi" ? 0 : key === "weather" ? 2 : 1);
  return [
    title, "## Introduction", ...paragraphs,
    intro.replace("[Check the six main findings](climate/results/primary.csv)",
      "[Check the six climate indicators](climate/results/primary.csv)"),
    "## Key Findings", [...highlights.map(p => "- " + p), findings].join("\n"),
    "## Data", sources, methods,
    "## Results", results,
    "## Conclusion", conclusions[key], disclosures,
  ].join("\n\n") + "\n";
}
