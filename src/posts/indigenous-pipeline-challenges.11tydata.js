import { readFileSync } from "node:fs";
import markdownIt from "markdown-it";

export default function () {
  const draft = readFileSync("translations/indigenous-pipeline-challenges.fr.md", "utf8");
  const [title, ...body] = draft.trim().split("\n");
  return {
    french: {
      title: title.slice(2),
      body: markdownIt({ html: true, typographer: true }).render(body.join("\n")),
    },
  };
}
