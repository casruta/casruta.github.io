import { readFileSync } from "node:fs";
import markdownIt from "markdown-it";

export default function () {
  const source = readFileSync("translations/canadian-pipeline-delays.fr.md", "utf8");
  const [heading, ...body] = source.split("\n");
  return {
    french: {
      title: heading.slice(2),
      body: markdownIt({ typographer: true }).render(body.join("\n")),
    },
  };
}
