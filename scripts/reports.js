import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

export const reports = {
  weather: {
    repo: "Alberta-Weather-",
    slug: "alberta-weather",
    title: "How have temperature and precipitation changed in Alberta since the late 1940s?",
    fr: "Comment la température et les précipitations ont-elles évolué en Alberta depuis la fin des années 1940?",
    hashtags: ["alberta", "climate", "weather"],
  },
  police: {
    repo: "AB-Police-Spending",
    slug: "alberta-police-spending",
    title: "How did police spending per resident and violent crime rates change in Edmonton?",
    fr: "Comment les dépenses policières par habitant et le taux de crimes violents ont-ils évolué à Edmonton?",
    hashtags: ["alberta", "crime", "spending"],
  },
  csi: {
    repo: "CSI-Crime-Severity-Index-",
    slug: "crime-severity-index",
    title: "How did Canada’s Crime Severity Index change between 2019 and 2025?",
    fr: "Comment l’Indice de gravité de la criminalité a-t-il évolué au Canada entre 2019 et 2025?",
    hashtags: ["crime"],
  },
  education: {
    repo: "AB-Population-Increase-vs-Education-Spending",
    slug: "alberta-education-spending",
    title: "How did Alberta’s education spending per resident change from 2018–19 to 2025–26?",
    fr: "Comment les dépenses en éducation par habitant ont-elles évolué en Alberta de 2018–19 à 2025–26?",
    hashtags: ["alberta", "spending"],
  },
};

export function readReport(key) {
  const path = process.env[key.toUpperCase() + "_README"];
  if (path) return readFileSync(path, "utf8");
  if (process.env.REPORT_DIR) return readFileSync(join(process.env.REPORT_DIR, key + ".md"), "utf8");
  const url = "https://raw.githubusercontent.com/casruta/" + reports[key].repo + "/main/README.md";
  return execFileSync("curl", ["-fsSL", "--retry", "3", "--max-time", "30", url], { encoding: "utf8" });
}

export const digest = text => createHash("sha256").update(text).digest("hex");
