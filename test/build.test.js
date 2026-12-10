import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync, unlinkSync, existsSync } from "node:fs";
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

  describe("Home page", () => {
    it("renders the masthead, skip link, and current navigation state", () => {
      const html = readFileSync(join(SITE, "index.html"), "utf-8");
      const { document } = new JSDOM(html).window;
      assert.equal(document.querySelector(".masthead .site-badge").getAttribute("href"), "/");
      assert.ok(document.querySelector('.site-badge img[src="/masthead-icon.png"]'));
      assert.equal(document.querySelector('.skip-link').hash, "#main-content");
      const tabs = [...document.querySelectorAll(".tabs a")];
      assert.deepEqual(tabs.map((link) => link.textContent), ["Posts", "Archive", "Tags", "About"]);
      assert.equal(document.querySelector(".tabs [aria-current=page]"), tabs[0]);
    });

    it("keeps the author links and the new post easy to find", () => {
      const html = readFileSync(join(SITE, "index.html"), "utf-8");
      const { document } = new JSDOM(html).window;
      assert.equal(document.querySelector(".page-header h1").textContent, "Essays");
      assert.equal(document.querySelector(".profile-bio strong").textContent, "Kacper Ruta");
      const links = [...document.querySelectorAll(".profile-links a")];
      assert.deepEqual(links.map((link) => link.textContent), [
        "@CasparKozlowski", "Goodreads", "RateYourMusic", "RSS", "Subscribe", "Message",
      ]);
      const latest = document.querySelector(".post-list a");
      assert.match(latest.textContent, /Alberta Spent More on Education/);
      assert.equal(latest.getAttribute("href"), "/posts/alberta-education-spending-per-resident/");
      assert.equal(document.querySelector(".post-filter").hidden, true);
    });

    it("contains the post filter with searchable metadata", () => {
      const html = readFileSync(join(SITE, "index.html"), "utf-8");
      assert.ok(html.includes("post-filter"), "filter input missing");
      assert.ok(html.includes('data-search="'), "data-search attributes missing");
      assert.ok(html.includes("#inflation"), "hashtags missing from search data");
    });

    it("lists posts as a single title link on the home, archive, and topic pages", () => {
      for (const path of ["index.html", "archive/index.html", "tags/inflation/index.html"]) {
        const html = readFileSync(join(SITE, path), "utf-8");
        const { document } = new JSDOM(html).window;
        const rows = [...document.querySelectorAll(".post-list li")];
        assert.ok(rows.length > 0, path);
        for (const row of rows) {
          assert.equal(row.children.length, 1, path);
          assert.equal(row.firstElementChild.tagName, "A", path);
          assert.equal(row.firstElementChild.children.length, 0, path);
          assert.match(row.firstElementChild.getAttribute("href"), /^\/posts\//);
          assert.equal(row.textContent.trim(), row.firstElementChild.textContent.trim(), path);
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

    it("filters by hashtag", () => {
      type("#inflation");
      const titles = visibleTitles();
      assert.ok(titles.some((title) => title.includes("Spending Outpaced Growth")));
      assert.ok(titles.some((title) => title.includes("Alberta Spent More on Education")));
      assert.ok(titles.every((title) => /Alberta/.test(title)));
    });

    it("filters by title text", () => {
      type("hello");
      const titles = visibleTitles();
      assert.equal(titles.length, 1);
      assert.match(titles[0], /Hello World/);
    });

    it('"AI" matches only the AI post, not "gain" in another subtitle', () => {
      type("AI");
      const titles = visibleTitles();
      assert.equal(titles.length, 1, "expected only the AI article");
      assert.match(titles[0], /AI, Data, and Meta/);
      assert.ok(
        !titles.some((t) => /Spending Outpaced Growth/.test(t)),
        "the Alberta post (contains 'gain') must be hidden"
      );
    });

    it("does not match words that appear only in the subtitle", () => {
      // "budget" is in the Alberta subtitle but not its title or tags.
      type("budget");
      assert.equal(
        visibleTitles().length,
        0,
        "subtitle-only words should not match (title + tags only)"
      );
    });

    it("shows the empty message when nothing matches", () => {
      type("zzz-no-such-post");
      assert.equal(visibleTitles().length, 0);
      const empty = window.document.querySelector(".post-filter-empty");
      assert.equal(empty.hidden, false, "empty message should be visible");
    });

    it("restores all posts when cleared", () => {
      type("");
      assert.ok(visibleTitles().length >= 3, "all posts should reappear");
      const empty = window.document.querySelector(".post-filter-empty");
      assert.equal(empty.hidden, true, "empty message should be hidden");
    });
  });

  describe("Hashtag pages", () => {
    it("generates a page per hashtag listing its posts", () => {
      const path = join(SITE, "tags", "inflation", "index.html");
      assert.ok(existsSync(path), "tags/inflation/index.html missing");
      const html = readFileSync(path, "utf-8");
      assert.ok(
        html.includes("Spending Outpaced Growth"),
        "tagged post not listed on its tag page"
      );
    });

    it("generates a tags index listing all hashtags", () => {
      const path = join(SITE, "tags", "index.html");
      assert.ok(existsSync(path), "tags/index.html missing");
      const html = readFileSync(path, "utf-8");
      for (const tag of ["#inflation", "#alberta", "#typography"]) {
        assert.ok(html.includes(tag), `${tag} missing from tags index`);
      }
    });

    it("links post header hashtags to their tag pages", () => {
      const html = readFileSync(
        join(SITE, "posts", "spending-outpaced-growth", "index.html"),
        "utf-8"
      );
      assert.ok(
        html.includes('href="/tags/inflation/"'),
        "post hashtag not linked to tag page"
      );
    });
  });

  describe("Posts render", () => {
    const posts = [
      { slug: "hello-world", title: "hello world" },
      { slug: "ai-data-and-meta", title: "AI, Data, and Meta" },
      { slug: "spending-outpaced-growth", title: "Spending Outpaced Growth" },
      { slug: "alberta-education-spending-per-resident", title: "Alberta Spent More on Education" },
    ];

    for (const { slug, title } of posts) {
      it(`renders ${slug}`, () => {
        const path = join(SITE, "posts", slug, "index.html");
        assert.ok(existsSync(path), `posts/${slug}/index.html missing`);
        const html = readFileSync(path, "utf-8");
        assert.ok(html.includes("post-content"), "post-content class missing");
        assert.ok(html.toLowerCase().includes(title.toLowerCase()), "post title missing");
      });
    }
  });

  describe("Reading design", () => {
    it("loads the shared stylesheets in order on index and article pages", () => {
      for (const path of ["index.html", "posts/hello-world/index.html"]) {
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

    it("adds margin notes while retaining the original footnote references", () => {
      const html = readFileSync(join(SITE, "posts", "hello-world", "index.html"), "utf-8");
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
        xml.includes("Spending Outpaced Growth"),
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
        join(SITE, "posts", "spending-outpaced-growth", "index.html"),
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
        join(SITE, "posts", "spending-outpaced-growth", "index.html"),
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

    it("shows related posts when hashtags overlap", () => {
      // Shares the "typography" tag with Hello World → should appear as
      // "Read next" on the drop-in post.
      writeFileSync(
        tempPost,
        "---\ntitle: Dropin Test\ndate: 2099-01-01\nhashtags:\n  - typography\n---\n\nRelated-posts test.\n",
        "utf-8"
      );
      build();

      const html = readFileSync(tempOutput, "utf-8");
      assert.ok(html.includes("read-next"), "Read next section missing");
      assert.ok(
        html.includes("Hello World"),
        "post sharing a hashtag not suggested"
      );
    });
  });
});
