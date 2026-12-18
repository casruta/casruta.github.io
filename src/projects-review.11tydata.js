import { readFileSync } from "node:fs";
import markdownIt from "markdown-it";
import { renderReport } from "./js/report.js";
import { reports } from "../scripts/reports.js";

const { slug, repo, directory } = reports.projects;
const post = "/posts/" + slug + "/";

function edition(lang) {
  const text = readFileSync(directory + "preview/" + lang + ".md", "utf8");
  const title = text.split("\n", 1)[0].slice(2);
  const compare = lang === "fr"
    ? `[Comparer avec l’article publié](/fr${post})`
    : `[Compare with the published article](${post})`;
  return {
    title,
    body: renderReport(markdownIt, text, repo) + markdownIt().render(compare),
  };
}

export default function () {
  const { title, body } = edition("en");
  return {
    title,
    subtitle: "Review draft",
    layout: "post.njk",
    permalink: post + "review/",
    date: new Date("2026-12-18T12:00:00Z"),
    authorship: "ai-assisted",
    eleventyExcludeFromCollections: true,
    noindex: true,
    reportBody: body,
    french: edition("fr"),
  };
}
