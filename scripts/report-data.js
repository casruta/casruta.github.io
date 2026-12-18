import { blogEdition } from "../src/js/blog-edition.js";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import markdownIt from "markdown-it";
import { digest, readReport, reports, translateDraft } from "./reports.js";
import { renderReport } from "../src/js/report.js";

export function reportData(key) {
  const { title, repo, fr, hashtags, directory = "" } = reports[key];
  const source = readReport(key);
  const text = blogEdition(key, source);
  const translations = JSON.parse(readFileSync("translations/" + key + ".fr.json", "utf8"));
  // The local projects report already verifies both editions in verify:projects.
  // Use the exact upstream snapshot read here, without a second network request.
  if (!directory) {
    const drafts = { en: text, fr: translateDraft(key, text, translations) };
    execFileSync("python3", ["-B", "scripts/check-mirror.py", key], {
      input: JSON.stringify(drafts), stdio: ["pipe", "inherit", "inherit"],
    });
  }
  return {
    title, hashtags,
    reportKey: key,
    reportRepo: repo,
    reportDirectory: directory,
    french: { title: fr, body: renderReport(markdownIt, text, repo, translations, directory) },
    reportBody: renderReport(markdownIt, text, repo, null, directory),
    reportSource: "https://github.com/casruta/" + repo + "/blob/main/" + directory + "README.md",
    reportHash: digest(source),
    authorship: "ai-assisted",
    date: "git Created",
  };
}
