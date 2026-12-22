import { reports, retiredPages } from "../scripts/reports.js";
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
      ["fr/posts/alberta-weather/index.html", "light", "Mode sombre", "light"],
      ["posts/alberta-weather/index.html", "invalid", "Dark mode", "dark"],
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

    it("redirects retired articles without listing them in either edition", () => {
      const article = "/posts/how-environmental-groups-fought-canadian-projects/";
      for (const [lang, prefix] of [["en", ""], ["fr", "/fr"]]) {
        const target = prefix + article;
        assert.ok(existsSync(join(SITE, target, "index.html")), target);
        for (const page of retiredPages) {
          const doc = read(prefix + "/posts/" + page + "/index.html");
          assert.equal(doc.documentElement.lang, lang);
          assert.equal(doc.querySelector('meta[name="robots"]').content, "noindex");
          assert.equal(doc.querySelector('meta[http-equiv="refresh"]').content, "0; url=" + target);
          assert.equal(doc.querySelector("body a").getAttribute("href"), target);
          assert.equal(doc.querySelector(".post-content"), null);
          doc.defaultView.close();
          for (const file of ["index.html", "archive/index.html", "ai-assisted/index.html", "feed.xml", target.slice(prefix.length + 1) + "index.html"]) {
            assert.ok(!readFileSync(join(SITE, prefix, file), "utf8").includes("/posts/" + page + "/"), prefix + file);
          }
        }
      }
      const sitemap = readFileSync(join(SITE, "sitemap.xml"), "utf8");
      for (const page of retiredPages) assert.ok(!sitemap.includes("/posts/" + page + "/"), page);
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

    for (const [key, report] of Object.entries(reports)) {
      it("mirrors both editions of " + key + " and keeps the source links", () => {
        const file = "/posts/" + report.slug + "/index.html";
        const en = read(file);
        const fr = read("/fr" + file);
        assert.equal(en.querySelector("h1").textContent, report.title);
        assert.equal(fr.querySelector("h1").textContent, report.fr);
        const outline = doc => [...doc.querySelectorAll(".post-content h2")].map(h => h.textContent.trim());
        assert.deepEqual(outline(en), reportSections);
        assert.deepEqual(outline(fr), frenchSections);
        for (const doc of [en, fr]) {
          const article = doc.querySelector(".post-content");
          const ids = [...article.querySelectorAll("[id]")].map(node => node.id);
          assert.equal(new Set(ids).size, ids.length, "Duplicate article bookmark");
          for (const anchor of ["abstract", "key-findings", "introduction", "data-sources",
            "statistical-methods", "results", "disclosures"]) assert.ok(ids.includes(anchor), anchor);
          assert.deepEqual([...article.querySelectorAll("h2")].map(node => node.id),
            ["introduction", "key-findings", "data", "results", "conclusion"]);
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
          assert.deepEqual([...body.querySelectorAll("h2")].map(h => h.textContent.trim()), expected, path);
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
