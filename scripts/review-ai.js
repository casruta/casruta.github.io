// Keep the article text on this machine. Only --prepare downloads dependencies and weights.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { readReport, reports } from "./reports.js";

const tool = "docs/analysis/tools/check_ai_writing.py";
const env = ".ai-review";
const python = process.platform === "win32" ? join(env, "Scripts", "python.exe") : join(env, "bin", "python");
const cache = join(env, "models");
const args = process.argv.slice(2);
const run = (cmd, params) => execFileSync(cmd, params, { stdio: "inherit" });

if (args.length === 1 && args[0] === "--prepare") {
  if (!existsSync(python)) run("python3", ["-m", "venv", env]);
  run(python, ["-m", "pip", "install", "--only-binary=:all:", "-r", "docs/analysis/tools/ai-requirements.txt"]);
  for (const lang of ["en", "fr"]) {
    run(python, ["-B", tool, "--prepare", "--language", lang, "--cache", cache]);
  }
  process.exit(0);
}

const models = args.includes("--models");
const json = args.includes("--json");
const keys = args.filter(a => !["--models", "--json"].includes(a));
if (!keys.length || keys.some(key => !Object.hasOwn(reports, key))) {
  console.error("Usage: npm run review:ai -- <" + Object.keys(reports).join("|") + "> [--models] [--json]");
  process.exit(2);
}
if (models && !existsSync(python)) {
  console.error("Run npm run setup:ai once to install the optional detectors.");
  process.exit(2);
}

const results = {};
for (const key of keys) {
  const text = readReport(key);
  const translations = JSON.parse(readFileSync("translations/" + key + ".fr.json", "utf8"));
  const french = text.split(/\r?\n/).map((line, i) => {
    if (Object.hasOwn(translations, line)) return translations[line];
    if (/[a-z]/i.test(line) && !["<details>", "</details>"].includes(line)) {
      throw Error(key + ": missing French translation on line " + (i + 1));
    }
    return line;
  }).join("\n");
  results[key] = {};
  for (const [lang, input] of Object.entries({ en: text, fr: french })) {
    const flags = models ? ["--models", "--cache", cache] : [];
    if (json) flags.push("--json");
    const report = execFileSync(models ? python : "python3", ["-B", tool, "--language", lang, ...flags, "-"],
      { input, encoding: "utf8", stdio: ["pipe", "pipe", "inherit"] });
    if (json) results[key][lang] = JSON.parse(report);
    else console.log(key, report.trimEnd());
  }
}
if (json) console.log(JSON.stringify(results, null, 2));
