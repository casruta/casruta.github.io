import { raw, renderReport } from "./weather.js";

export async function refreshReport() {
  const response = await fetch(raw + "README.md", {
    cache: "no-cache", credentials: "omit", signal: AbortSignal.timeout(3500)
  });
  if (!response.ok) return;
  const text = await response.text();
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  const hash = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, "0")).join("");
  if (hash === document.querySelector("[data-report-hash]").dataset.reportHash) return;
  await import("./markdown-it.min.js");
  const french = document.documentElement.lang === "fr";
  const translations = french ? await (await fetch("/fr/weather.json")).json() : null;
  const { title, body } = renderReport(window.markdownit, text, translations);
  document.querySelector("article h1").textContent = title;
  document.title = title + " | casruta";
  const content = document.querySelector(".post-content");
  content.innerHTML = body;
  const minutes = Math.max(1, Math.round(content.textContent.trim().split(/\s+/).length / 200));
  document.querySelector(".read-time").textContent = "· " + minutes + (french ? " min de lecture" : " min read");
}
