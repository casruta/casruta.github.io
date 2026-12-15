import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import markdownIt from "markdown-it";
import { renderReport, raw, source } from "../js/weather.js";

export default function () {
  const text = process.env.WEATHER_README
    ? readFileSync(process.env.WEATHER_README, "utf8")
    : execFileSync("curl", ["-fsSL", "--retry", "3", "--max-time", "30", raw + "README.md"], {encoding:"utf8"});
  const report = renderReport(markdownIt, text);
  return {
    title: markdownIt().utils.escapeHtml(report.title),
    french: renderReport(markdownIt, text, JSON.parse(readFileSync("translations/weather.fr.json", "utf8"))),
    reportBody: report.body,
    reportSource: source + "README.md",
    reportHash: createHash("sha256").update(text).digest("hex"),
    authorship: "ai-assisted",
    hashtags: ["alberta", "climate", "weather"],
    // The website publication date stays stable across README updates.
    date: "git Created",
  };
}
