import { readFileSync } from "node:fs";
import markdownIt from "markdown-it";
import { sectionAnchors } from "../../scripts/report-structure.js";

export default function () {
  const draft = readFileSync("translations/indigenous-pipeline-challenges.fr.md", "utf8");
  const [title, ...body] = draft.trim().split("\n");
  const sectionIds = [
    "introduction", "key-findings", "data", "results", "northern-gateway",
    "trans-mountain", "delays", "coastal-gaslink", "energy-east", "conclusion",
  ];
  return {
    researchReport: true,
    sectionIds,
    french: {
      title: title.slice(2),
      body: markdownIt({ html: true, typographer: true })
        .use(sectionAnchors).render(body.join("\n"), { sectionIds }),
    },
  };
}
