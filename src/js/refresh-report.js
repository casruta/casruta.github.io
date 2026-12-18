import { blogEdition } from "./blog-edition.js";
import { renderReport } from "./report.js";

export async function refreshReport() {
  const { reportKey, reportRepo, reportHash, reportDirectory = "" } = document.querySelector("[data-report-hash]").dataset;
  // The project article, clean tables and library ship together after verification.
  if (reportKey === "projects") return;
  const raw = "https://raw.githubusercontent.com/casruta/" + reportRepo + "/main/" + reportDirectory;
  const response = await fetch(raw + "README.md", {
    cache: "no-cache", credentials: "omit", signal: AbortSignal.timeout(3500)
  });
  if (!response.ok) return;
  const text = await response.text();
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  const hash = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, "0")).join("");
  if (hash === reportHash) return;
  // Only refresh from a README that passed the published bilingual review.
  const manifest = await fetch("/report-hashes.json", {
    cache: "no-cache", credentials: "omit", signal: AbortSignal.timeout(3500)
  });
  if (!manifest.ok || (await manifest.json())[reportKey] !== hash) return;
  await import("./markdown-it.min.js");
  const french = document.documentElement.lang === "fr";
  const translations = french ? await (await fetch("/fr/" + reportKey + ".json", { cache: "no-cache" })).json() : null;
  const body = renderReport(window.markdownit, blogEdition(reportKey, text), reportRepo, translations, reportDirectory);
  const content = document.querySelector(".post-content");
  content.innerHTML = body;
  const minutes = Math.max(1, Math.round(content.textContent.trim().split(/\s+/).length / 200));
  document.querySelector(".read-time").textContent = "· " + minutes + (french ? " min de lecture" : " min read");
}
