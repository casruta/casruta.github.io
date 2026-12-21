import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

export const reports = {
  weather: {
    repo: "AB-WEATHER-CHANGE",
    slug: "alberta-weather",
    title: "How has Alberta’s climate changed?",
    fr: "Comment le climat de l’Alberta a-t-il changé?",
    hashtags: ["alberta", "climate", "weather"],
  },
  projects: {
    repo: "casruta.github.io",
    directory: "reports/projects/",
    slug: "canadian-development-projects",
    title: "Canadian projects: Indigenous and environmental challenges stopped some proposals",
    fr: "Projets canadiens : des recours autochtones et environnementaux ont fait échouer certains projets",
    hashtags: ["alberta", "canada", "energy"],
  },
  police: {
    repo: "AB-EPS-SPENDING",
    slug: "alberta-police-spending",
    title: "How does police spending relate to violent crime in Edmonton?",
    fr: "Quel est le lien entre les dépenses policières et les crimes violents à Edmonton?",
    hashtags: ["alberta", "crime", "spending"],
  },
  csi: {
    repo: "CRIME-SEVERITY-INDEX",
    slug: "crime-severity-index",
    title: "How has Canada’s Crime Severity Index changed?",
    fr: "Comment l’Indice de gravité de la criminalité a-t-il évolué au Canada?",
    hashtags: ["crime"],
  },
  education: {
    repo: "AB-EDUCATION-SPENDING",
    slug: "alberta-education-spending",
    title: "Has Alberta’s education spending kept pace with population growth?",
    fr: "Les dépenses en éducation de l’Alberta ont-elles suivi le rythme de la croissance démographique?",
    hashtags: ["alberta", "spending"],
  },
};

export function readReport(key) {
  const path = process.env[key.toUpperCase() + "_README"];
  if (key === "projects") return readFileSync(join(reports[key].directory, "README.md"), "utf8");
  if (path) return readFileSync(path, "utf8");
  if (process.env.REPORT_DIR) return readFileSync(join(process.env.REPORT_DIR, key + ".md"), "utf8");
  const { directory } = reports[key];
  if (directory) return readFileSync(join(directory, "README.md"), "utf8");
  // Fetch a fresh snapshot when several source reports land in one release.
  const run = process.env.GITHUB_RUN_ID;
  const suffix = run ? "?run=" + encodeURIComponent(run) : "";
  const url = "https://raw.githubusercontent.com/casruta/" + reports[key].repo + "/main/README.md" + suffix;
  return execFileSync("curl", ["-fsSL", "--retry", "3", "--max-time", "30", url], { encoding: "utf8" });
}

export const digest = text => createHash("sha256").update(text).digest("hex");

export function translateDraft(key, text, translations) {
  return text.split(/\r?\n/).map((line, i) => {
    if (Object.hasOwn(translations, line)) return translations[line];
    if (/[a-z]/i.test(line) && !["<details>", "</details>"].includes(line)) {
      throw Error(key + ": missing French translation on line " + (i + 1));
    }
    return line;
  }).join("\n");
}
