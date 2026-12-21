import { readFileSync } from "node:fs";
import markdownIt from "markdown-it";

const text = readFileSync("translations/how-environmental-groups-fought-canadian-projects.fr.md", "utf8");

export default {
  french: {
    title: "Groupes environnementaux : leur rôle dans huit combats contre des projets canadiens",
    body: markdownIt().render(text),
  },
};
