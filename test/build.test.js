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

    it("checks attribution and single-author voice in every published research article", t => {
      const dir = mkdtempSync(join(tmpdir(), "article-review-"));
      t.after(() => rmSync(dir, { recursive: true, force: true }));
      for (const [key, { slug }] of Object.entries(reports)) {
        for (const lang of ["en", "fr"]) {
          const doc = read((lang === "fr" ? "/fr" : "") + "/posts/" + slug + "/index.html");
          const article = doc.querySelector(".post-content");
          const file = join(dir, key + "." + lang + ".md");
          const prose = [...article.querySelectorAll("h2,h3,p,li,tr,figcaption,img")]
            .map(el => el.alt || el.textContent.trim()).join("\n\n");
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

    it("checks the Canadian project stages, group actions, evidence and chart", async t => {
      const doc = read("/posts/canadian-development-projects/index.html");
      assert.equal(doc.querySelector("time").dateTime, "2026-12-17");
      const body = doc.querySelector(".post-content").textContent;
      assert.doesNotMatch(body, /\b(?:[Ww]e|[Oo]ur|[Uu]s|ourselves)\b/);
      assert.match(body, /I examined/);
      const french = read("/fr/posts/canadian-development-projects/index.html");
      assert.doesNotMatch(french.querySelector(".post-content").textContent, /\b(nous|notre|nos)\b/i);
      assert.equal(doc.querySelector("h1").textContent, readReport("projects").split("\n")[0].slice(2).trim());
      for (const edition of [doc, french]) {
        assert.equal(edition.querySelector(".post-content h2").id, "key-findings");
        assert.equal(edition.querySelector("h2#abstract"), null);
        assert.ok(edition.querySelector("#introduction > span#abstract"));
        const motivation = edition.querySelector("#introduction + p");
        assert.match(motivation.textContent, edition === doc
          ? /voters on both the left and the right/ : /à gauche comme à droite/);
        assert.match(motivation.nextElementSibling.textContent, edition === doc
          ? /Should the interests of the many outweigh the interests of the few\?/
          : /Les intérêts du plus grand nombre devraient-ils l’emporter sur ceux de quelques-uns\s*\?/);
        const findings = edition.querySelectorAll("#key-findings + ul > li");
        assert.equal(findings.length, 3);
        assert.match(findings[0].textContent, edition === doc
          ? /17 Canadian development projects that drew objections.*developers stopped 14 proposals/
          : /17 projets de développement.*objections.*promoteurs ont mis fin à 14 propositions/);
        const intro = motivation.nextElementSibling.nextElementSibling.textContent;
        assert.match(intro, edition === doc
          ? /won approval.*started construction.*went into operation/
          : /autorisation.*travaux.*entrées en service/);
        if (edition === doc) assert.match(motivation.nextElementSibling.textContent, /That got me thinking/);
        for (const name of ["Ostrander Point", "Clyde River", "Kincardine", "Ontario Power Generation"]) {
          assert.ok(findings[1].textContent.includes(name), name);
        }
        assert.ok(findings[2].querySelector('a[href="#bill-c-39"]'));
        const base = (edition === doc ? "" : "/fr") + "/posts/canadian-development-projects/";
        assert.deepEqual([...edition.querySelectorAll(".research-nav a")].map(a => a.href),
          [base + "data/", base + "sources/"]);
        assert.equal(edition.querySelector("#data-sources").previousElementSibling.className, "research-mobile");
        const text = edition.querySelector(".post-content").textContent;
        for (const term of ["Transition Initiative Kenora", "Raincoast Conservation Foundation",
          "Grassy Mountain Group", "110 km", "670 km", "Kincardine", "Northern Pulp"]) {
          assert.ok(text.replaceAll("\u00a0", " ").includes(term), term);
        }
        assert.doesNotMatch(text, /\$|net benefit|bénéfice net/i);
        const flow = edition.querySelector("#introduction").previousElementSibling;
        assert.ok(flow.matches("figure.approval-flow"));
        assert.equal(flow.querySelectorAll("li").length, 5);
        assert.match(flow.querySelector("figcaption").textContent, edition === doc ? /get approved/ : /approuvé/);
        for (const link of flow.querySelectorAll("a")) {
          assert.ok(edition.querySelector(link.hash + " > strong").textContent.includes(link.textContent));
        }
        assert.match(flow.textContent, /Northern Gateway/);
        assert.match(flow.textContent, /Trans Mountain/);
        const stages = edition.querySelector("#introduction ~ table");
        const rows = [...stages.tBodies[0].rows];
        assert.deepEqual(rows.map(row => parseInt(row.cells[0].textContent, 10)), [6, 3, 3, 1, 1]);
        const names = [
          ["Ajax", "Morrison", "Grassy Mountain", "Kiggavik", "Mary River", "Énergie Saguenay"],
          ["Ostrander Point", "Clyde River", "Northern Gateway"],
          ["Kincardine", edition === doc ? "Energy East" : "Énergie Est", "Frontier"],
          ["Pacific NorthWest LNG"],
          ["Keystone XL"],
        ];
        rows.forEach((row, index) => {
          for (const name of names[index]) assert.ok(row.cells[1].textContent.includes(name), name);
        });
        const [appeals, refusals] = edition.querySelectorAll(".post-content h3");
        assert.ok(edition.querySelector("#three-withdrawals-and-two-cancellations > #five-developer-withdrawals"));
        assert.equal(edition.querySelector("#nine-proposals-stopped-by-public-authorities").parentElement, appeals);
        assert.match(appeals.textContent, edition === doc ? /Environmental Review Tribunal/ : /Tribunal de l’environnement/);
        assert.match(refusals.textContent, edition === doc ? /Alberta Energy Regulator/ : /régulateur albertain/);
        for (const authority of edition === doc
          ? ["British Columbia ministers", "Alberta Energy Regulator", "Federal ministers", "Quebec’s cabinet",
            "Ontario’s Environmental Review Tribunal", "Supreme Court of Canada", "Federal Court of Appeal", "National Energy Board"]
          : ["ministres de la Colombie-Britannique", "Alberta Energy Regulator", "ministres fédéraux", "Conseil des ministres du Québec",
            "Tribunal de l’environnement de l’Ontario", "Cour suprême du Canada", "Cour d’appel fédérale", "Office national de l’énergie"]) {
          assert.ok(stages.textContent.includes(authority), authority);
        }
        const attribution = edition.querySelector("#responsibility-for-the-14-outcomes + p");
        const namesInContext = attribution.textContent.replaceAll("\u00a0", " ");
        for (const actor of ["Prince Edward County Field Naturalists", "Clyde River",
          "Nammautaq Hunters & Trappers Organization", "Jerry Natanine", "Ontario Power Generation",
          ...(edition === doc
            ? ["Environmental Review Tribunal", "Supreme Court of Canada", "Saugeen Ojibway Nation"]
            : ["Tribunal de l’environnement de l’Ontario", "Cour suprême du Canada", "Nation ojibwée de Saugeen"])]) {
          assert.ok(namesInContext.includes(actor), actor);
        }
        const summary = edition.querySelector("#responsibility-for-the-14-outcomes + p + table");
        const hearing = [...summary.tBodies[0].rows].find(row =>
          row.cells[0].textContent.trim() === (edition === doc ? "Energy East" : "Énergie Est"));
        for (const party of ["Stratégies Énergétiques", "Association québécoise de lutte contre la pollution atmosphérique",
          "Transition Initiative Kenora", "TransCanada PipeLines Limited",
          edition === doc ? "Energy East Pipeline Ltd." : "Oléoduc Énergie Est Ltée"]) {
          assert.ok(hearing.cells[1].textContent.replaceAll("\u00a0", " ").includes(party), party);
        }
        const listed = [...summary.tBodies[0].rows].map(row => row.cells[0].textContent.trim());
        assert.deepEqual(listed.sort(), names.flat().sort());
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
      for (const expected of ["brief.pdf", "guide.md", "methods.md", "data/actions.csv", "data/positions.csv", "data/outcomes.csv", "data/rulings-reviewed.csv"]) {
        assert.ok(files.includes(expected), expected);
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
          const title = prefix + (language ? "\u00a0: " + reports.projects.fr : ": " + reports.projects.title);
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
        assert.equal(payload(data).records, undefined);
        assert.equal(records.length, 474);
        const refs = new Map(records.flatMap(r => r.parts.map(([code]) => [code, r])));
        assert.equal(refs.size, 943);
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
        assert.deepEqual(outline(en), [...(key === "projects" ? [] : ["Abstract"]), "Key findings", "Introduction", "Data sources",
          "Statistical methods", "Results", "Disclosures"]);
        assert.deepEqual(outline(fr), [...(key === "projects" ? [] : ["Résumé"]), "Faits saillants", "Introduction", "Sources de données",
          "Méthodes statistiques", "Résultats", "Déclarations"]);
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
          assert.deepEqual(values(fr), values(en));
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
      assert.equal(document.querySelectorAll(".post-list a").length, Object.keys(reports).length);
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
      assert.equal(visibleTitles().length, Object.keys(reports).length);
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
    it("generates a valid Atom feed", () => {
      const path = join(SITE, "feed.xml");
      assert.ok(existsSync(path), "feed.xml missing");
      const xml = readFileSync(path, "utf-8");
      assert.ok(xml.includes("<feed"), "not an Atom feed");
      assert.ok(
        xml.includes("/posts/alberta-weather/"),
        "posts missing from feed"
      );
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
      assert.ok(
        home.includes("Dropin Test"),
        "drop-in post not listed on home page"
      );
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
