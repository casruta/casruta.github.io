import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

export const reports = {
  weather: {
    repo: "Alberta-Weather-",
    slug: "alberta-weather",
    title: "How did Alberta’s temperature (1948–2024) and precipitation (1949–2023) change?",
    fr: "Comment la température (1948–2024) et les précipitations (1949–2023) ont-elles évolué en Alberta?",
    hashtags: ["alberta", "climate", "weather"],
  },
  police: {
    repo: "AB-Police-Spending",
    slug: "alberta-police-spending",
    title: "How did police spending per resident and violent crime rates change in Edmonton, Calgary and Alberta from 2019 to 2025?",
    fr: "Comment les dépenses policières par habitant et les taux de crimes violents ont-ils évolué à Edmonton, à Calgary et en Alberta de 2019 à 2025?",
    hashtags: ["alberta", "crime", "spending"],
  },
  csi: {
    repo: "CSI-Crime-Severity-Index-",
    slug: "crime-severity-index",
    title: "How did Canada’s Crime Severity Index change from 2019 to 2025?",
    fr: "Comment l’Indice de gravité de la criminalité au Canada a-t-il évolué de 2019 à 2025?",
    hashtags: ["crime"],
  },
  education: {
    repo: "AB-Population-Increase-vs-Education-Spending",
    slug: "alberta-education-spending",
    title: "How did Alberta’s education spending per resident change after inflation from 2018–19 to 2025–26?",
    fr: "Comment les dépenses d’éducation par habitant en Alberta ont-elles évolué après correction pour l’inflation de 2018–2019 à 2025–2026?",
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
