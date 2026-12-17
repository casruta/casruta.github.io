import { readFileSync } from "node:fs";
import markdownIt from "markdown-it";
import { digest, readReport, reports } from "./reports.js";
import { renderReport } from "../src/js/report.js";

export function reportData(key) {
  const { title, repo, fr, hashtags, directory = "" } = reports[key];
  const text = readReport(key);
  const translations = JSON.parse(readFileSync("translations/" + key + ".fr.json", "utf8"));
  return {
    title, hashtags,
    reportKey: key,
    reportRepo: repo,
    reportDirectory: directory,
    french: { title: fr, body: renderReport(markdownIt, text, repo, translations, directory) },
    reportBody: renderReport(markdownIt, text, repo, null, directory),
    reportSource: "https://github.com/casruta/" + repo + "/blob/main/" + directory + "README.md",
    reportHash: digest(text),
    authorship: "ai-assisted",
    date: "git Created",
  };
}
