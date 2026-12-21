import { reports, readReport } from "../scripts/reports.js";
import { refreshReport } from "../src/js/refresh-report.js";
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, execSync } from "node:child_process";
import { readFileSync, writeFileSync, unlinkSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const SITE = join(ROOT, "_site");
const pipelineSlug = "indigenous-pipeline-challenges";
const reportSections = ["Introduction", "Key Findings", "Data", "Results", "Conclusion"];
const frenchSections = ["Introduction", "Faits saillants", "Données", "Résultats", "Conclusion"];
const reportSlugs = Object.values(reports).map(report => report.slug);

function build() {
  execSync("npx @11ty/eleventy --quiet", { cwd: ROOT, stdio: "pipe" });
}

describe("Blog build", () => {
  before(() => build());

  it("defaults to dark and restores the same reader preference in either language", async () => {
    const key = "casruta-theme";
    for (const [file, saved, label, initial] of [
      ["index.html", null, "Dark mode", "dark"],
      ["fr/posts/canadian-development-projects/index.html", "light", "Mode sombre", "light"],
      ["posts/canadian-development-projects/sources/index.html", "invalid", "Dark mode", "dark"],
    ]) {
      const html = readFileSync(join(SITE, file), "utf8");
      const { window } = new JSDOM(html, { url: "https://casruta.github.io/", runScripts: "outside-only" });
      try {
        const { document, localStorage } = window;
        const toggle = document.querySelector('#theme-toggle[role="switch"]');
        const init = document.querySelector("head #theme-init");
        assert.ok(init.compareDocumentPosition(document.querySelector('link[rel="stylesheet"]')) &
          window.Node.DOCUMENT_POSITION_FOLLOWING);
        assert.equal(toggle.textContent.trim(), label);
        assert.equal(toggle.hidden, true);
        assert.equal(document.documentElement.dataset.theme, "dark");
        if (saved) localStorage.setItem(key, saved);
        window.eval(init.textContent);
        assert.equal(document.documentElement.dataset.theme, initial);
        await new Promise(resolve => document.addEventListener("DOMContentLoaded", resolve));
        assert.equal(toggle.hidden, false);
        for (const mode of [initial, initial === "dark" ? "light" : "dark"]) {
          assert.equal(document.documentElement.dataset.theme, mode);
          assert.equal(document.querySelector('meta[name="color-scheme"]').content, mode);
          assert.equal(toggle.getAttribute("aria-checked"), String(mode === "dark"));
          toggle.click();
          assert.equal(localStorage.getItem(key), mode === "dark" ? "light" : "dark");
        }
      } finally {
        window.close();
      }
    }
  });

  it("shows one shared essay menu on every page, including empty sections", () => {
    for (const path of ["index.html", "human-written/index.html", "ai-assisted/index.html",
      "archive/index.html", "about/index.html", "posts/alberta-weather/index.html", "404.html"]) {
      const { document } = new JSDOM(readFileSync(join(SITE, path), "utf8")).window;
      assert.equal(document.querySelectorAll(".essay-nav").length, 1, path);
      assert.deepEqual([...document.querySelectorAll(".essay-nav a")].map(a => a.getAttribute("href")),
        ["/", "/human-written/", "/ai-assisted/"], path);
    }
  });

  describe("English and French editions", () => {
    const read = file => new JSDOM(readFileSync(join(SITE, file), "utf8")).window.document;

    it("redirects the retired pipeline article without listing it in either edition", () => {
      const slugPath = "/posts/" + pipelineSlug + "/";
      for (const [lang, prefix] of [["en", ""], ["fr", "/fr"]]) {
        const retired = prefix + slugPath;
        const target = prefix + "/posts/canadian-development-projects/";
        const doc = read(retired + "index.html");
        assert.equal(doc.documentElement.lang, lang);
        assert.equal(doc.querySelector('meta[name="robots"]').content, "noindex");
        assert.equal(doc.querySelector('meta[http-equiv="refresh"]').content, "0; url=" + target);
        assert.equal(doc.querySelector("main a, body a").getAttribute("href"), target);
        assert.equal(doc.querySelector(".post-content"), null);
        for (const page of ["index.html", "archive/index.html", "ai-assisted/index.html"]) {
          const listing = read(prefix + "/" + page);
          assert.equal(listing.querySelector('a[href="' + retired + '"]'), null, page);
          listing.defaultView.close();
        }
        assert.ok(!readFileSync(join(SITE, prefix, "feed.xml"), "utf8").includes(retired));
        doc.defaultView.close();
      }
      assert.ok(!readFileSync(join(SITE, "sitemap.xml"), "utf8").includes(slugPath));
    });

    it("opens each C-39 edition with the author’s question and a direct answer", () => {
      const expected = [
        ["", /agreement between the Canadian right and left.*Bill C-39/, /who stops projects now\?.*unions and environmental groups/,
          /17 Canadian projects.*November 4, 2015.*Fourteen proposals ended.*public authorities.*nine.*developers.*five/],
        ["/fr", /accord inattendu entre la droite et la gauche.*C-39/, /qui bloque les projets.*syndicats et les groupes écologistes/,
          /17 projets canadiens.*4 novembre 2015.*Quatorze propositions ont échoué.*autorités publiques.*neuf.*promoteurs.*cinq/],
      ];
      for (const [locale, hook, question, answer] of expected) {
        const doc = read(locale + "/posts/canadian-development-projects/index.html");
        const article = doc.querySelector(".post-content");
        const opening = article.querySelector("#introduction + p");
        const text = node => node.textContent.replaceAll("\u00a0", " ");
        assert.match(text(opening), hook);
        assert.match(text(opening.nextElementSibling), question);
        assert.match(text(opening.nextElementSibling.nextElementSibling), answer);
        // Introduce the naturalists by role and link both rulings where the case is told.
        const ostrander = [...article.querySelectorAll("p")].filter(p => /Ostrander Point|Des barrières|Would gates/.test(p.textContent));
        assert.ok(ostrander.some(p => (locale
          ? /Prince Edward County Field Naturalists, un groupe de conservation local/
          : /Prince Edward County Field Naturalists, a local conservation group/).test(text(p))));
        const links = ostrander.flatMap(p => [...p.querySelectorAll("a")].map(a => a.href));
        assert.ok(links.some(url => url.startsWith("https://www.omb.gov.on.ca/e-decisions/ERT_eDecisions/")));
        assert.ok(links.some(url => url.startsWith("https://www.ontariocourts.ca/decisions/2015/2015ONCA0269.pdf")));
        assert.deepEqual([...article.querySelectorAll(":scope > h2")].map(node => node.id),
          ["introduction", "key-findings", "results", "conclusion"]);
        assert.equal(article.querySelector("#results + h3")?.id, "what-happened-to-the-17-projects");
        assert.ok(article.querySelector('#conclusion #data-sources'));
        doc.defaultView.close();
      }
      const archived = readFileSync(join(ROOT, "reports/projects/narrative/original-opening.md"), "utf8");
      assert.match(archived, /An unexpected point of agreement between the Canadian right and left piqued my interest./);
      assert.match(archived, /Un point d’accord inattendu entre la droite et la gauche canadiennes a piqué ma curiosité./);
    });

    it("keeps the Energy East hearing decision separate from the developers’ withdrawal", () => {
      for (const [locale, order, exit, closure] of [
        ["", /January 27, 2017.*ordered the hearing to start again.*August 23/s,
          /developers withdrew.*October 5, 2017.*scope, timing and cost/s, /National Energy Board then closed the hearing record/],
        ["/fr", /27 janvier 2017.*décidé de reprendre l’audience.*23 août/s,
          /promoteurs ont retiré.*5 octobre 2017.*portée, au calendrier et au coût/s, /Office national de l’énergie a clos le dossier d’audience/],
      ]) {
        const doc = read(locale + "/posts/canadian-development-projects/index.html");
        const paragraphs = [...doc.querySelectorAll(".post-content p")];
        const withdrawal = paragraphs.find(node => exit.test(node.textContent));
        assert.ok(withdrawal, locale);
        const hearing = withdrawal.previousElementSibling;
        assert.match(hearing.textContent, order);
        assert.match(withdrawal.textContent, closure);
        assert.ok(withdrawal.querySelector('a[href*="Download/3336063"]'));
        assert.ok(withdrawal.querySelector('a[href*="/archive/energy-east/"]'));
        assert.doesNotMatch(withdrawal.textContent, /did not identify|ne désignait/i);
        doc.defaultView.close();
      }
    });

    it("checks attribution and single-author voice in every published research article", t => {
      const dir = mkdtempSync(join(tmpdir(), "article-review-"));
      t.after(() => rmSync(dir, { recursive: true, force: true }));
      const articles = reports;
      for (const [key, { slug }] of Object.entries(articles)) {
        for (const lang of ["en", "fr"]) {
          const doc = read((lang === "fr" ? "/fr" : "") + "/posts/" + slug + "/index.html");
          const article = doc.querySelector(".post-content");
          const file = join(dir, key + "." + lang + ".md");
          const elements = [...article.querySelectorAll("h2,h3,p,li,tr,figcaption,img")];
          const text = el => el.alt || el.textContent.trim();
          const prose = elements.map(text).join("\n\n");


          doc.defaultView.close();
          assert.ok(prose.length, file);
          assert.doesNotMatch(prose, /Certains passages récemment modifiés sont encore en anglais/, file);
          assert.doesNotMatch(prose, lang === "fr" ? /\b(nous|notre|nos)\b/i : /\b(We|we|Our|our|ourselves|us)\b/, file);
          writeFileSync(file, prose);
          execFileSync("python3", ["-B", "docs/analysis/tools/check_readability.py", "--check-attribution", "--check-active-voice", file],
            { cwd: ROOT, stdio: "inherit" });
        }
      }
    });

    it("switches to the equivalent page and keeps navigation in French", () => {
      for (const route of ["/", "/archive/", "/about/", "/404.html", "/ai-assisted/",
        "/human-written/", "/posts/alberta-weather/"]) {
        const file = route.endsWith("/") ? route + "index.html" : route;
        const en = read(file);
        const fr = read("/fr" + file);
        assert.equal(en.querySelector('.languages [lang="fr"]').getAttribute("href"), "/fr" + route);
        assert.equal(fr.querySelector('.languages [lang="en"]').getAttribute("href"), route);
        assert.equal(fr.documentElement.lang, "fr");
        for (const a of fr.querySelectorAll(".tabs a, .essay-nav a, .post-list a")) {
          assert.ok(a.getAttribute("href").startsWith("/fr/"));
        }
      }
    });

    it("keeps both review drafts separate from the published article and feeds", () => {
      const article = "/posts/canadian-development-projects/";
      const draft = article + "review/";
      for (const prefix of ["", "/fr"]) {
        const doc = read(prefix + draft + "index.html");
        const body = doc.querySelector(".post-content");
        assert.equal(doc.querySelector('meta[name="robots"]').content, "noindex");
        assert.equal(doc.querySelector(".post-subtitle").textContent, prefix ? "Version pour relecture" : "Review draft");
        assert.match(doc.querySelector("h1").textContent, prefix ? /dernier mot/ : /last word/);
        assert.match(body.querySelector("#introduction + p").textContent, /2016.*Northern Gateway/);
        assert.equal(body.querySelectorAll("table tbody tr").length, 5);
        assert.ok(body.querySelector("img.report-chart[alt]"));
        assert.ok(body.querySelector('a[href$="' + (prefix ? "/sanction-royal" : "/royal-assent") + '"]'));
        assert.ok(body.querySelector('a[href="' + prefix + article + '"]'));
        assert.equal(doc.querySelector(".languages [aria-current]").getAttribute("href"), prefix + draft);
        assert.equal(doc.querySelector("[data-report-hash]"), null);
        doc.defaultView.close();
        for (const file of ["index.html", "archive/index.html", "feed.xml", "ai-assisted/index.html"]) {
          assert.ok(!readFileSync(join(SITE, prefix, file), "utf8").includes(draft), prefix + file);
        }
      }
      assert.ok(!readFileSync(join(SITE, "sitemap.xml"), "utf8").includes(draft));
    });

    it("links each edition of the narrative to the project evidence and reconciles its outcomes", async t => {
      const doc = read("/posts/canadian-development-projects/index.html");
      assert.equal(doc.querySelector("time").dateTime, "2026-12-17");
      const body = doc.querySelector(".post-content").textContent;
      assert.match(body, /\bI\b/);
      const french = read("/fr/posts/canadian-development-projects/index.html");
      assert.equal(doc.querySelector("h1").textContent, readReport("projects").split("\n")[0].slice(2).trim());
      for (const edition of [doc, french]) {
        const article = edition.querySelector(".post-content");
        assert.equal(article.firstElementChild.id, "introduction");
        assert.equal(article.querySelector("h2#abstract, h2#disclosures, .approval-flow"), null);
        const opening = article.querySelector("#introduction + p");
        assert.equal(opening, article.querySelector(":scope > p:first-of-type:not(:has(img))"));
        assert.match(opening.textContent, /C-39/);
        const scope = opening.nextElementSibling.nextElementSibling.textContent;
        assert.match(scope, /17.*(?:November 4, 2015|4 novembre 2015)/);
        assert.doesNotMatch(article.textContent, /<\/?#!#>/);
        const base = (edition === doc ? "" : "/fr") + "/posts/canadian-development-projects/";
        assert.deepEqual([...edition.querySelectorAll(".research-nav a")].map(a => a.href),
          [base + "data/", base + "sources/"]);
        const mobile = article.querySelector("#key-findings").previousElementSibling;
        assert.equal(mobile.className, "research-mobile");
        assert.deepEqual([...mobile.querySelectorAll("a")].map(a => a.href), ["data/", "sources/"]);
        const datasets = [...article.querySelectorAll('a[href^="data/#"]')].map(a => a.getAttribute("href").split("#")[1]);
        for (const key of ["outcomes", "mechanisms", "approvals", "organizations"]) {
          assert.ok(datasets.includes(key), key);
        }
        // Both page editions offer the same reviewed CSV for download.
        for (const key of datasets) assert.ok(existsSync(join(SITE, "posts/canadian-development-projects/data", key + ".csv")), key);
        for (const alias of ["abstract", "key-findings", "results", "support-and-opposition",
          "responsibility-for-the-14-outcomes", "bill-c-39", "disclosures", "data-sources",
          "northern-gateway", "trans-mountain", "grassy-mountain", "kincardine", "energy-east"]) {
          assert.equal(article.querySelectorAll("#" + alias).length, 1, alias);
        }
        for (const [previous, current] of [
          ["who-supported-or-opposed-these-projects", "who-opposed-the-projects-and-why"],
          ["when-did-an-objection-stop-a-project", "how-did-opponents-influence-decisions"],
          ["why-did-two-pipeline-rulings-end-differently", "why-did-northern-gateway-and-trans-mountain-end-differently"],
        ]) {
          assert.equal(article.querySelectorAll("#" + previous).length, 1, previous);
          assert.equal(article.querySelector("#" + previous).parentElement.id, current);
        }
        const text = article.textContent.replaceAll("\u00a0", " ");
        assert.doesNotMatch(text, /\$|net benefit|bénéfice net/i);
        assert.match(text, /\b14\b/);
        const stages = article.querySelector("#what-happened-to-the-17-projects ~ table");
        const rows = [...stages.tBodies[0].rows];
        assert.equal(stages.tHead.rows[0].cells.length, 3);
        assert.deepEqual(rows.map(row => Number(row.cells[1].textContent)), [6, 3, 5, 2, 1]);
        const names = [
          ["Ajax", "Morrison", "Grassy Mountain", "Kiggavik", "Mary River", "Énergie Saguenay"],
          ["Ostrander Point", "Clyde River", "Northern Gateway"],
          ["Kincardine", edition === doc ? "Energy East" : "Énergie Est", "Frontier", "Pacific NorthWest LNG", "Keystone XL"],
          ["Trans Mountain", "Coastal GasLink"],
          ["Northern Pulp"],
        ];
        rows.forEach((row, index) => {
          for (const name of names[index]) assert.ok(row.cells[2].textContent.includes(name), name);
        });
        const paragraphs = [...article.querySelectorAll("p")].map(p => p.textContent).join(" ").replaceAll("\u00a0", " ");
        for (const name of ["Prince Edward County Field Naturalists", "Clyde River", "Nammautaq Hunters & Trappers Organization",
          "Jerry Natanine", "Ontario Power Generation", "Dawson", "Northern Gateway", "Trans Mountain",
          ...(edition === doc
            ? ["Environmental Review Tribunal", "Supreme Court", "Saugeen Ojibway Nation"]
            : ["Tribunal de l’environnement", "Cour suprême", "Nation ojibwée de Saugeen"])]) {
          assert.ok(paragraphs.includes(name), name);
        }
        const evidence = article.querySelector("details");
        assert.equal(evidence.firstElementChild.tagName, "SUMMARY");
        assert.ok(evidence.querySelector("a[href]"));
        assert.equal(evidence.open, false);
        assert.doesNotMatch(text, /<\/?(?:details|summary)>/);
        const citations = [...article.querySelectorAll(".citation a")];
        assert.ok(citations.length);
        assert.ok(citations.some(a => /p\.\s*302/.test(a.textContent) && a.hash === "#page=326"));
        assert.equal(article.querySelector(".citation a[href$='positions.csv']"), null);
        assert.ok(article.querySelector("p:has(img.report-chart[alt]) + p"));
        for (const link of edition.querySelectorAll('.post-content a[href^="#"]')) {
          assert.ok(edition.getElementById(link.hash.slice(1)), link.hash);
        }
      }
      french.defaultView.close();
      const raw = "https://raw.githubusercontent.com/casruta/casruta.github.io/main/reports/projects/";
      const source = "https://github.com/casruta/casruta.github.io/blob/main/reports/projects/";
      const charts = [...doc.querySelectorAll(".post-content img")];
      assert.deepEqual(charts.map(img => img.src), [raw + "figures/positions.png"]);
      const files = [...doc.querySelectorAll(".post-content a")].map(a => a.href)
        .filter(url => url.startsWith(source)).map(url => url.slice(source.length));
      for (const path of ["data/positions.csv", "data/participants.csv", "methods.md", "report.md"]) {
        assert.ok(files.includes(path), path);
      }
      for (const file of [...files, ...charts.map(img => img.src.slice(raw.length))]) {
        const [path, anchor] = file.split("#");
        const target = join(ROOT, "reports/projects", path);
        assert.ok(existsSync(target), file);
        if (anchor) {
          const headings = readFileSync(target, "utf8").split("\n")
            .filter(line => /^#+ /.test(line))
            .map(line => line.replace(/^#+ /, "").toLowerCase().replaceAll(" ", "-"));
          assert.ok(headings.includes(anchor), file);
        }
      }

      const fetch = t.mock.method(globalThis, "fetch", async () => new Response(
        readReport("projects")
      ));
      globalThis.document = doc;
      try {
        await refreshReport();
        // Never refresh the article independently of the reviewed site bundle.
        assert.equal(fetch.mock.calls.length, 0);
      } finally {
        delete globalThis.document;
        doc.defaultView.close();
      }
    });

    it("connects each clean record to sources in the matching language and project", () => {
      const slug = "/posts/canadian-development-projects/";
      for (const language of ["", "/fr"]) {
        const base = language + slug;
        const data = read(base + "data/index.html");
        const sources = read(base + "sources/index.html");
        for (const page of [data, sources]) {
          const prefix = page === sources ? "Sources" : language ? "Données" : "Data";
          // Keep the technical research pages stable when the news headline changes.
          const title = prefix + (language
            ? "\u00a0: Projet de loi C-39\u00a0: qui fait obstacle aux projets au Canada?"
            : ": Bill C-39: Who’s standing in the way of Canadian projects?");
          assert.equal(page.querySelector("h1").textContent, title);
          assert.equal(page.title, title + " | casruta");
          assert.equal(page.querySelector('meta[property="og:title"]').content, title);
          assert.equal(page.documentElement.lang, language ? "fr" : "en");
          assert.equal(page.querySelectorAll(".research-nav").length, 1);
          assert.ok(page.querySelector('link[href^="/css/research.css"]'));
          assert.ok(page.querySelector('.masthead .tabs a[aria-current="location"]'));
          assert.ok(page.querySelector('link[href^="/css/tokens.css"]'));
          assert.equal(page.querySelectorAll(".research-mobile a").length, 2);
          assert.equal(page.querySelector(".research-nav a[aria-current]").textContent,
            page === sources ? "Sources" : language ? "Données" : "Data");
          assert.equal(page.querySelector(".research-mobile a[aria-current]").textContent,
            page.querySelector(".research-nav a[aria-current]").textContent);
        }
        const payload = doc => JSON.parse(doc.getElementById("research-payload").textContent);
        const { tables } = payload(data);
        const { records } = payload(sources);
        const article = read(base + "index.html");
        const linked = records.flatMap(r => r.citations);
        for (const [, url, section] of linked) {
          assert.ok(article.getElementById(section), "Broken article reference for " + url);
        }
        const references = [...article.querySelectorAll(".post-content .citation a")];
        assert.deepEqual(references.map(a => a.href).sort(),
          linked.map(([, url]) => new URL(url).href).sort());
        article.defaultView.close();
        assert.equal(payload(data).records, undefined);
        assert.equal(records.length, 474);
        const refs = new Map(records.flatMap(r => r.parts.map(([code]) => [code, r])));
        assert.equal(refs.size, 943);
        for (const kind of ["HISTORY", "TEXT"]) {
          const cited = refs.get("C39-" + kind + (language ? "-FR" : "-EN"));
          const other = refs.get("C39-" + kind + (language ? "-EN" : "-FR"));
          assert.ok(cited.citations.length > 0);
          assert.equal(other.citations.length, 0);
        }
        assert.equal(refs.get("B300"), refs.get("B301"));
        assert.equal(refs.get("B300").title, "Yes Pípsell, No Ajax — Respecting the SSN’s Pípsell Decision");
        assert.ok(refs.get("B300").originalTitle.startsWith("#Me7ePipsellTa7aAjax"));
        assert.equal(Object.keys(tables).length, 9);
        for (const [key, rows] of Object.entries(tables)) {
          assert.equal(readFileSync(join(SITE, slug, "data", key + ".csv"), "utf8"),
            readFileSync(join(ROOT, "reports/projects/data/clean", key + ".csv"), "utf8"));
          for (const row of rows) {
            for (const code of row.sources.split("|")) {
              const ref = refs.get(code);
              assert.equal(ref.pid, row.project_id);
              assert.ok(ref.checks[code]);
              assert.ok(ref.related[key].includes(row.id));
            }
          }
        }
        for (const a of data.querySelectorAll("a[download][href]")) {
          assert.ok(existsSync(join(SITE, a.getAttribute("href"))));
        }
        sources.defaultView.close();
        data.defaultView.close();
      }
      assert.equal(read("/posts/alberta-weather/index.html").querySelector(".research-nav"), null);
    });

    for (const [key, report] of Object.entries(reports)) {
      it("mirrors both editions of " + key + " and keeps the source links", () => {
        const file = "/posts/" + report.slug + "/index.html";
        const en = read(file);
        const fr = read("/fr" + file);
        assert.equal(en.querySelector("h1").textContent, report.title);
        assert.equal(fr.querySelector("h1").textContent, report.fr);
        const outline = doc => [...doc.querySelectorAll(".post-content h2")].map(h => h.textContent.trim());
        const translatedUrls = new Map();
        assert.deepEqual(outline(en), key === "projects" ? reportSections.filter(h => h !== "Data") : reportSections);
        assert.deepEqual(outline(fr), key === "projects" ? frenchSections.filter(h => h !== "Données") : frenchSections);
        for (const doc of [en, fr]) {
          const article = doc.querySelector(".post-content");
          const ids = [...article.querySelectorAll("[id]")].map(node => node.id);
          assert.equal(new Set(ids).size, ids.length, "Duplicate article bookmark");
          for (const anchor of ["abstract", "key-findings", "introduction", "data-sources",
            "statistical-methods", "results", "disclosures"]) assert.ok(ids.includes(anchor), anchor);
          assert.deepEqual([...article.querySelectorAll("h2")].map(node => node.id),
            key === "projects" ? ["introduction", "key-findings", "results", "conclusion"]
              : ["introduction", "key-findings", "data", "results", "conclusion"]);
        }
        if (key === "projects") {
          const topics = [
            "What happened to the 17 projects?", "How did opponents influence decisions?",
            "Why did Northern Gateway and Trans Mountain end differently?", "Who opposed the projects and why?",
            "What would Bill C-39 change?",
          ];
          const translations = JSON.parse(readFileSync(join(ROOT, "translations/projects.fr.json"), "utf8"));
          const headings = doc => [...doc.querySelectorAll(".post-content h3")].map(h => h.textContent.trim());
          assert.deepEqual(headings(en), topics);
          assert.deepEqual(headings(fr), topics.map(h => translations["### " + h].slice(4)));
          const library = read("/posts/" + report.slug + "/sources/index.html");
          const { records } = JSON.parse(library.getElementById("research-payload").textContent);
          const url = code => records.find(r => r.parts[0][0] === code).url;
          for (const kind of ["HISTORY", "TEXT"]) {
            translatedUrls.set(url("C39-" + kind + "-EN"), url("C39-" + kind + "-FR"));
          }
          library.defaultView.close();
        }
        assert.doesNotMatch(fr.querySelector(".post-content").textContent, /Certains passages récemment modifiés/);
        const source = en.querySelector("[data-report-hash]");
        assert.equal(source.dataset.reportRepo, report.repo);
        assert.equal(source.dataset.reportKey, key);
        assert.equal(source.dataset.reportDirectory, report.directory || "");
        assert.equal(source.href, "https://github.com/casruta/" + report.repo + "/blob/main/" + (report.directory || "") + "README.md");
        assert.equal(JSON.parse(readFileSync(join(SITE, "report-hashes.json")))[key], source.dataset.reportHash);
        assert.match(fr.querySelector(".read-time").textContent, /min de lecture/);
        for (const [selector, attr] of [["a", "href"], ["img", "src"], ["h2, h3", "id"]]) {
          const values = doc => [...doc.querySelector(".post-content").querySelectorAll(selector)]
            .map(el => el.getAttribute(attr));
          assert.deepEqual(values(fr), values(en).map(value => translatedUrls.get(value) || value));
        }
        for (const doc of [en, fr]) {
          for (const a of doc.querySelectorAll('.post-content a[href^="#"]')) {
            assert.ok(doc.getElementById(a.hash.slice(1)), a.hash);
          }
          const charts = doc.querySelectorAll(".post-content img");
          assert.ok(charts.length);
          const style = doc.createElement("style");
          style.textContent = readFileSync(join(SITE, "css", "typography.css"), "utf8");
          doc.head.appendChild(style);
          for (const chart of charts) {
            assert.ok(chart.classList.contains("report-chart"));
            assert.equal(doc.defaultView.getComputedStyle(chart).inlineSize, "75%");
          }
          // Older refresh scripts can return plain images without the chart class.
          const plain = doc.createElement("img");
          charts[0].parentNode.appendChild(plain);
          assert.equal(doc.defaultView.getComputedStyle(plain).inlineSize, "75%");
          plain.remove();
        }
        assert.equal(fr.querySelectorAll("table").length, en.querySelectorAll("table").length);
        for (const prefix of ["", "/fr"]) {
          const href = prefix + "/posts/" + report.slug + "/";
          assert.ok(read(prefix + "/ai-assisted/index.html").querySelector('a[href="' + href + '"]'));
          assert.ok(!read(prefix + "/human-written/index.html").querySelector('a[href="' + href + '"]'));
          const feed = new JSDOM(readFileSync(join(SITE, prefix, "feed.xml"), "utf8"), {contentType:"text/xml"});
          const titles = [...feed.window.document.querySelectorAll("entry title")].map(el => el.textContent);
          assert.ok(titles.includes(prefix ? report.fr : report.title));
        }
      });
    }
  });

  describe("Home page", () => {
    it("renders the masthead, skip link, and current navigation state", () => {
      const html = readFileSync(join(SITE, "index.html"), "utf-8");
      const { document } = new JSDOM(html).window;
      assert.equal(document.querySelector(".masthead .site-badge").getAttribute("href"), "/");
      assert.ok(document.querySelector('.site-badge img[src="/masthead-icon.png"]'));
      assert.equal(document.querySelector('.skip-link').hash, "#main-content");
      const tabs = [...document.querySelectorAll(".tabs a")];
      assert.deepEqual(tabs.map((link) => link.textContent), ["Posts", "Archive", "About"]);
      assert.equal(document.querySelector(".tabs [aria-current=page]"), tabs[0]);
    });

    it("keeps the author links and the new post easy to find", () => {
      const html = readFileSync(join(SITE, "index.html"), "utf-8");
      const { document } = new JSDOM(html).window;
      assert.equal(document.querySelector(".page-header h1").textContent, "Essays");
      assert.equal(document.querySelector(".profile-bio strong").textContent, "Casruta");
      const links = [...document.querySelectorAll(".profile-links a")];
      assert.deepEqual(links.map((link) => link.textContent), [
        "Goodreads", "RateYourMusic", "RSS",
      ]);
      const right = [...document.querySelectorAll(".home-writing .post-directory .post-list a")]
        .map(a => a.getAttribute("href"));
      const ai = new JSDOM(readFileSync(join(SITE, "ai-assisted/index.html"), "utf8")).window;
      assert.deepEqual(right, [...ai.document.querySelectorAll(".post-list a")].map(a => a.getAttribute("href")));
      for (const slug of reportSlugs) assert.ok(right.includes("/posts/" + slug + "/"));
      ai.close();
      assert.equal(document.querySelector(".home-writing").previousElementSibling.className, "profile");
      assert.equal(document.querySelector(".post-filter").hidden, true);
    });

    it("contains the post filter with searchable metadata", () => {
      const html = readFileSync(join(SITE, "index.html"), "utf-8");
      assert.ok(html.includes("post-filter"), "filter input missing");
      assert.ok(html.includes('data-search="'), "data-search attributes missing");
      assert.doesNotMatch(html, /#weather|hashtag/i);
    });

    it("lists posts as a single title link on the home, archive, and section pages", () => {
      for (const path of ["index.html", "archive/index.html", "ai-assisted/index.html"]) {
        const html = readFileSync(join(SITE, path), "utf-8");
        const { document } = new JSDOM(html).window;
        const rows = [...document.querySelectorAll(".post-list li")];
        assert.ok(rows.length > 0, path);
        for (const row of rows) {
          assert.equal(row.querySelectorAll("a").length, 1, path);
          assert.equal(row.firstElementChild.tagName, "A", path);
          assert.equal(row.firstElementChild.children.length, 0, path);
          assert.match(row.firstElementChild.getAttribute("href"), /^\/posts\//);
          assert.ok(row.firstElementChild.textContent.trim(), path);
        }
      }
    });
  });

  describe("Notes", () => {
    const read = (prefix, file) => new JSDOM(readFileSync(join(SITE, prefix, file), "utf8")).window;
    const entries = [["", "No notes yet."], ["fr", "Aucune note pour le moment."]];
    const fixtureTitles = ["Newest", "Une note de lecture"];
    const fixtures = fixtureTitles.map((_, i) => join(ROOT, "src", "notes", "__test_note_" + i + ".md"));

    it("links the homepage left column to the dedicated localized index", () => {
      for (const [prefix, empty] of entries) {
        const sitePrefix = prefix ? "/" + prefix : "";
        const home = read(prefix, "index.html");
        const notes = read(prefix, "notes/index.html");
        try {
          const columns = home.document.querySelector(".home-writing").children;
          assert.equal(columns[0].querySelector("h2 a").getAttribute("href"), sitePrefix + "/notes/");
          assert.ok(columns[1].matches(".post-directory"));
          assert.equal(notes.document.querySelector("h1").textContent, "Notes");
          assert.equal(notes.document.querySelector('.languages [lang="en"]').getAttribute("href"), "/notes/");
          assert.equal(notes.document.querySelector('.languages [lang="fr"]').getAttribute("href"), "/fr/notes/");
          if (!notes.document.querySelector(".note-list")) {
            assert.equal(notes.document.querySelector(".notes-empty").textContent, empty);
            assert.equal(columns[0].querySelector(".notes-empty").textContent, empty);
          }
        } finally {
          home.close();
          notes.close();
        }
      }
    });

    it("keeps author text, punctuation, order and language separate from the essay feed and filter", () => {
      const body = `"I wrote this" -- and it's mine... {{ exact }}`;
      try {
        fixtures.forEach((file, i) => writeFileSync(file,
          "---\ntitle: " + fixtureTitles[i] + "\nnoteLanguage: " + ["en", "fr"][i]
            + "\ndate: 2099-01-0" + (i + 1) + "\n---\n\n" + body + "\n"));
        build();
        for (const [prefix] of entries) {
          const home = read(prefix, "index.html");
          const notes = read(prefix, "notes/index.html");
          const essay = read(prefix, "ai-assisted/index.html");
          const archive = read(prefix, "archive/index.html");
          const fixturesOnly = doc => [...doc.querySelectorAll(".note-list a")]
            .filter(a => a.getAttribute("href").includes("__test_note_")).map(a => a.textContent);
          try {
            assert.deepEqual(fixturesOnly(home.document), [...fixtureTitles].reverse());
            assert.deepEqual(fixturesOnly(notes.document), [...fixtureTitles].reverse());
            for (const doc of [home.document.querySelector(".post-directory"), essay.document, archive.document])
              assert.equal(doc.querySelector('a[href*="__test_note_"]'), null);
            assert.doesNotMatch(readFileSync(join(SITE, prefix, "feed.xml"), "utf8"), /__test_note_/);
            for (const [i, title] of fixtureTitles.entries()) {
              const noteWindow = read(prefix, "notes/__test_note_" + i + "/index.html");
              const { document } = noteWindow;
              try {
                const note = document.querySelector(".post-content");
                assert.equal(note.textContent.trim(), body);
                assert.equal(note.lang, ["en", "fr"][i]);
                assert.equal(document.querySelector("h1").textContent, title);
                assert.equal(document.title, title + " | casruta");
                assert.equal(document.querySelector('.post-meta a').getAttribute("href"),
                  (prefix ? "/fr" : "") + "/notes/");
                assert.equal(document.querySelector(".post-meta a").textContent,
                  prefix ? "Note rédigée par l’auteur" : "Human-written note");
              } finally { noteWindow.close(); }
            }
          } finally {
            for (const w of [home, notes, essay, archive]) w.close();
          }
        }
      } finally {
        fixtures.forEach(file => { if (existsSync(file)) unlinkSync(file); });
        for (const [prefix] of entries) {
          for (const i of fixtureTitles.keys()) {
            rmSync(join(SITE, prefix, "notes", "__test_note_" + i), { recursive: true, force: true });
          }
        }
        build();
        for (const [prefix] of entries) {
          for (const i of fixtureTitles.keys()) {
            assert.ok(!existsSync(join(SITE, prefix, "notes", "__test_note_" + i, "index.html")));
          }
        }
      }
    });
  });

  describe("Search filter (DOM)", () => {
    let window;

    before(() => {
      const html = readFileSync(join(SITE, "index.html"), "utf-8");
      const dom = new JSDOM(html, {
        url: "https://casruta.github.io/",
        runScripts: "outside-only",
      });
      window = dom.window;

      // Stubs for APIs jsdom lacks (used by unrelated init functions)
      window.matchMedia = () => ({ matches: false });
      window.IntersectionObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };

      const mainJs = readFileSync(join(SITE, "js", "main.js"), "utf-8");
      window.eval(mainJs);
      window.document.dispatchEvent(
        new window.Event("DOMContentLoaded", { bubbles: true })
      );
    });

    after(() => window.close());

    function type(query) {
      const input = window.document.querySelector(".post-filter");
      input.value = query;
      input.dispatchEvent(new window.Event("input", { bubbles: true }));
    }

    function visibleTitles() {
      return Array.from(
        window.document.querySelectorAll(".post-list li:not([hidden])")
      ).map((li) => li.querySelector("a").textContent.trim());
    }

    it("reveals the filter when JavaScript initializes", () => {
      assert.equal(window.document.querySelector(".post-filter").hidden, false);
    });

    it("filters by title text", () => {
      type(window.document.querySelector(".post-list a").textContent.trim());
      const titles = visibleTitles();
      assert.equal(titles.length, 1);
      assert.equal(titles[0], window.document.querySelector(".post-list a").textContent.trim());
    });

    it("shows the empty message when nothing matches", () => {
      type("zzz-no-such-post");
      assert.equal(visibleTitles().length, 0);
      const empty = window.document.querySelector(".post-filter-empty");
      assert.equal(empty.hidden, false, "empty message should be visible");
    });

    it("restores all posts when cleared", () => {
      type("");
      assert.equal(visibleTitles().length, window.document.querySelectorAll(".post-directory .post-list li").length);
      const empty = window.document.querySelector(".post-filter-empty");
      assert.equal(empty.hidden, true, "empty message should be hidden");
    });
  });

  it("separates authorship sections without exposing topic navigation", () => {
    const read = path => new JSDOM(readFileSync(join(SITE, path, "index.html"), "utf8")).window.document;
    const link = 'a[href="/posts/alberta-weather/"]';
    assert.ok(read("ai-assisted").querySelector(link));
    assert.ok(!read("human-written").querySelector(link));
    assert.equal(read(".").querySelector(".essay-label").textContent, "AI-assisted");
    assert.ok(read("posts/alberta-weather").querySelector('.post-meta a[href="/ai-assisted/"]'));
    for (const path of [".", "archive", "human-written", "ai-assisted", "posts/alberta-weather"]) {
      assert.equal(read(path).querySelector('.post-tags, a[href^="/tags/"]'), null);
    }
    assert.ok(!readFileSync(join(SITE, "sitemap.xml"), "utf8").includes("/tags/"));
  });

  describe("Posts render", () => {
    it("mirrors the README with working chart, source and section links", () => {
      const html = readFileSync(join(SITE, "posts/alberta-weather/index.html"), "utf8");
      const { document } = new JSDOM(html).window;
      assert.equal(document.querySelectorAll("h1").length, 1);
      assert.match(document.querySelector("[data-report-hash]").href, /AB-WEATHER-CHANGE\/blob\/main\/README.md$/);
      const body = document.querySelector(".post-content");
      for (const image of body.querySelectorAll("img")) {
        assert.match(image.src, /^https:\/\//);
      }
      for (const link of body.querySelectorAll("a")) {
        const href = link.getAttribute("href");
        if (href.startsWith("#")) assert.ok(document.getElementById(href.slice(1)), href);
        else assert.match(href, /^https?:\/\//);
      }
      assert.equal(document.querySelectorAll('.author-card a[href^="https://x.com/"]').length, 0);
    });

  });

  describe("Reading design", () => {
    it("loads the shared stylesheets in order on index and article pages", () => {
      for (const path of ["index.html", "posts/alberta-weather/index.html"]) {
        const html = readFileSync(join(SITE, path), "utf-8");
        const { document } = new JSDOM(html).window;
        const sheets = [...document.querySelectorAll('link[rel="stylesheet"]')]
          .map((link) => link.getAttribute("href").split("?")[0]);
        assert.deepEqual(sheets, [
          "/fonts/source-serif/wght.css",
          "/fonts/source-serif/wght-italic.css",
          "/fonts/source-sans/wght.css",
          "/fonts/ibm-plex-mono/400.css",
          "/fonts/ibm-plex-mono/400-italic.css",
          "/css/tokens.css",
          "/css/typography.css",
          "/css/style.css",
        ]);
        for (const sheet of sheets) {
          assert.ok(existsSync(join(SITE, sheet.slice(1))), sheet + " missing from build");
        }
      }
    });

    it("ships the local blackletter initials and their licence", () => {
      const css = readFileSync(join(SITE, "css", "typography.css"), "utf8");
      const folder = join(SITE, "css", "initials");
      assert.ok(css.includes("./initials/ruta-initials.woff2"));
      assert.match(css, /::first-letter\s*\{[^}]*font-family: "Ruta Initials"/);
      const font = readFileSync(join(folder, "ruta-initials.woff2"));
      assert.equal(font.toString("ascii", 0, 4), "wOF2");
      assert.equal(font.readUInt32BE(8), font.length);
      assert.match(readFileSync(join(folder, "OFL.txt"), "utf8"), /SIL OPEN FONT LICENSE/);
    });

    it("copies the font files to the paths the published font CSS references", () => {
      const sheets = [
        "source-serif/wght.css", "source-serif/wght-italic.css", "source-sans/wght.css",
        "ibm-plex-mono/400.css", "ibm-plex-mono/400-italic.css",
      ];
      for (const sheet of sheets) {
        const fontPath = join(SITE, "fonts", sheet);
        const urls = [...readFileSync(fontPath, "utf-8").matchAll(/url\(([^)]+)\)/g)];
        assert.ok(urls.length > 0);
        for (const [, relative] of urls) {
          assert.ok(existsSync(join(dirname(fontPath), relative)), relative + " missing from build");
        }
      }
    });
  });


  describe("Removed legacy chrome", () => {
    it("no X widgets script, sidebar, or newsletter box remains", () => {
      const html = readFileSync(join(SITE, "index.html"), "utf-8");
      assert.ok(
        !html.includes("platform.twitter.com"),
        "widgets.js should be removed"
      );
      assert.ok(
        !html.includes("social-sidebar"),
        "fixed social sidebar should be removed"
      );
      assert.ok(
        !html.includes("newsletter-box"),
        "newsletter box should be folded into the profile"
      );
    });
  });

  describe("Publication infrastructure", () => {
    it("publishes the selected outlines in both Atom feeds", () => {
      for (const [prefix, expected] of [["", reportSections], ["/fr", frenchSections]]) {
        const xml = readFileSync(join(SITE, prefix, "feed.xml"), "utf8");
        const feed = new JSDOM(xml, { contentType: "application/xml" });
        const entries = [...feed.window.document.querySelectorAll("entry")];
        for (const slug of Object.values(reports).map(r => r.slug)) {
          const path = prefix + "/posts/" + slug + "/";
          const entry = entries.find(e => new URL(e.querySelector("id").textContent).pathname === path);
          assert.ok(entry, path);
          const body = JSDOM.fragment(entry.querySelector("content").textContent);
          const headings = slug === reports.projects.slug ? expected.filter(h => !["Data", "Données"].includes(h)) : expected;
          assert.deepEqual([...body.querySelectorAll("h2")].map(h => h.textContent.trim()), headings, path);
          const count = body.querySelectorAll("#key-findings + ul > li").length;
          assert.ok(count >= 3 && count <= 5, path);
          assert.ok(body.querySelector("#results ~ h3"), path);
          assert.equal(body.querySelector("#conclusion ~ h3"), null, path);
        }
        feed.window.close();
      }
    });

    it("generates sitemap.xml and robots.txt", () => {
      assert.ok(existsSync(join(SITE, "sitemap.xml")), "sitemap missing");
      const robots = readFileSync(join(SITE, "robots.txt"), "utf-8");
      assert.ok(robots.includes("Sitemap:"), "robots.txt missing sitemap ref");
    });

    it("builds a 404 page and favicon", () => {
      assert.ok(existsSync(join(SITE, "404.html")), "404 page missing");
      assert.ok(existsSync(join(SITE, "favicon.svg")), "favicon missing");
    });

    it("adds SEO and social-card meta to posts", () => {
      const html = readFileSync(
        join(SITE, "posts", "alberta-weather", "index.html"),
        "utf-8"
      );
      assert.ok(html.includes('name="description"'), "meta description missing");
      assert.ok(html.includes('rel="canonical"'), "canonical missing");
      assert.ok(html.includes('property="og:title"'), "og:title missing");
      assert.ok(html.includes('property="og:image"'), "og:image missing");
      assert.ok(html.includes('name="twitter:card"'), "twitter card missing");
    });

    it("renders share buttons and author card on posts", () => {
      const html = readFileSync(
        join(SITE, "posts", "alberta-weather", "index.html"),
        "utf-8"
      );
      assert.ok(html.includes("share-btn"), "share buttons missing");
      assert.ok(html.includes("twitter.com/intent/tweet"), "X share intent missing");
      assert.ok(html.includes("author-card"), "author card missing");
    });

    it("builds the archive page grouped by year", () => {
      const html = readFileSync(join(SITE, "archive", "index.html"), "utf-8");
      assert.ok(html.includes("archive-year"), "year grouping missing");
      assert.ok(html.includes("2026"), "year heading missing");
    });
  });

  describe("Drop-in workflow", () => {
    const tempPost = join(ROOT, "src", "posts", "__test_dropin.md");
    const tempImage = join(ROOT, "src", "posts", "__test_dropin.png");
    const tempOutput = join(SITE, "posts", "__test_dropin", "index.html");

    // Tiny valid 1×1 PNG
    const pngBytes = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64"
    );

    after(() => {
      if (existsSync(tempPost)) unlinkSync(tempPost);
      if (existsSync(tempImage)) unlinkSync(tempImage);
      build();
    });

    it("blocks a new AI-assisted research post with the former narrative outline at build time", () => {
      writeFileSync(tempPost, [
        "---", "title: What did the board decide?", "authorship: ai-assisted", "---",
        "## Introduction", "A consultation took place.", "## What happened?",
        "The board held hearings.", "## Conclusion", "The board approved the project.",
      ].join("\n\n"));
      try {
        assert.throws(build, error => /__test_dropin.*Use these H2 headings in order/.test(String(error.stderr)));
      } finally {
        unlinkSync(tempPost);
      }
    });

    it("a markdown file with only a title is picked up", () => {
      writeFileSync(
        tempPost,
        "---\ntitle: Dropin Test\ndate: 2099-01-01\n---\n\nThis is a drop-in test post.\n",
        "utf-8"
      );
      build();

      assert.ok(existsSync(tempOutput), "drop-in post output missing");
      const html = readFileSync(tempOutput, "utf-8");
      assert.ok(html.includes("Dropin Test"), "drop-in title missing");
      assert.ok(html.includes("post-content"), "post-content class missing");

      const home = readFileSync(join(SITE, "index.html"), "utf-8");
      assert.ok(!home.includes("Dropin Test"), "untagged essay leaked into AI-assisted home column");
      assert.ok(readFileSync(join(SITE, "archive/index.html"), "utf-8").includes("Dropin Test"));
    });

    it("a sibling image with the same basename becomes the header image", () => {
      writeFileSync(
        tempPost,
        "---\ntitle: Dropin Test\ndate: 2099-01-01\n---\n\nThis is a drop-in test post.\n",
        "utf-8"
      );
      writeFileSync(tempImage, pngBytes);
      build();

      const html = readFileSync(tempOutput, "utf-8");
      assert.ok(html.includes("post-hero"), "post-hero figure missing");
      assert.ok(
        html.includes("/posts/__test_dropin.png"),
        "hero image URL missing from post"
      );
      assert.ok(
        existsSync(join(SITE, "posts", "__test_dropin.png")),
        "image not copied to output"
      );

      const { document } = new JSDOM(html).window;
      assert.ok(document.querySelector('meta[property="og:image"][content$="/posts/__test_dropin.png"]'));
      const home = readFileSync(join(SITE, "index.html"), "utf-8");
      assert.ok(!home.includes("/posts/__test_dropin.png"));
    });

    it("adds margin notes while retaining the original footnote references", () => {
      writeFileSync(tempPost, "---\ntitle: Notes\ndate: 2099-01-01\n---\n\nText[^1] more[^2] end[^3].\n\n[^1]: One\n[^2]: Two\n[^3]: Three\n");
      build();
      const html = readFileSync(tempOutput, "utf-8");
      const { window } = new JSDOM(html, { runScripts: "outside-only" });
      const { document } = window;
      assert.equal(document.querySelectorAll(".footnotes .footnote-item").length, 3);
      window.eval(readFileSync(join(SITE, "js", "main.js"), "utf-8"));
      document.dispatchEvent(new window.Event("DOMContentLoaded"));
      assert.equal(document.querySelectorAll('.sidenotes[aria-hidden="true"] p').length, 3);
      for (const ref of document.querySelectorAll(".footnote-ref a")) {
        assert.ok(document.getElementById(ref.hash.slice(1)));
      }
      window.close();
    });

    it("shows related posts when hashtags overlap", () => {
      writeFileSync(
        tempPost,
        "---\ntitle: Dropin Test\ndate: 2099-01-01\nauthorship: human-written\nhashtags:\n  - weather\n---\n\nRelated-posts test.\n",
        "utf-8"
      );
      build();

      const html = readFileSync(tempOutput, "utf-8");
      assert.ok(readFileSync(join(SITE, "human-written/index.html"), "utf8").includes("Dropin Test"));
      assert.ok(!readFileSync(join(SITE, "ai-assisted/index.html"), "utf8").includes("Dropin Test"));
      assert.ok(html.includes("read-next"), "Read next section missing");
      assert.ok(
        html.includes("/posts/alberta-weather/"),
        "post sharing a hashtag not suggested"
      );
    });
  });
});
