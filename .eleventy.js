import { reports } from "./scripts/reports.js";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildFrench } from "./scripts/french.js";
import { checkReports, sectionAnchors } from "./scripts/report-structure.js";
import site from "./src/_data/site.js";
import markdownIt from "markdown-it";
import markdownItFootnote from "markdown-it-footnote";
import { feedPlugin } from "@11ty/eleventy-plugin-rss";

// URL-safe slug for a hashtag, e.g. "DataAnalysis" → "dataanalysis"
const slugifyTag = (tag) =>
  String(tag)
    .toLowerCase()
    .trim()
    .replace(/[^\w]+/g, "-")
    .replace(/^-+|-+$/g, "");

export default function (eleventyConfig) {
  eleventyConfig.dataFilterSelectors.add("french");
  eleventyConfig.dataFilterSelectors.add("noindex");
  eleventyConfig.dataFilterSelectors.add("authorship");
  eleventyConfig.dataFilterSelectors.add("authorNote");
  eleventyConfig.dataFilterSelectors.add("researchReport");
  eleventyConfig.dataFilterSelectors.add("publicationFormat");
  eleventyConfig.on("eleventy.after", event => {
    buildFrench(event);
    checkReports(event);
  });
  eleventyConfig.addWatchTarget("translations/");
  eleventyConfig.addWatchTarget("reports/");
  eleventyConfig.addPassthroughCopy({
    "reports/projects/data/clean/*.csv": "posts/canadian-development-projects/data/",
    "reports/projects/verification/review-report.md": "posts/canadian-development-projects/data/review-report.md",
    "reports/projects/verification/claims.csv": "posts/canadian-development-projects/data/claims.csv",
    "reports/projects/data/supporting/*.csv": "posts/canadian-development-projects/data/",
    "reports/projects/verification/receipts.csv": "posts/canadian-development-projects/data/receipts.csv",
  });
  for (const key of Object.keys(reports)) {
    eleventyConfig.addPassthroughCopy({ ["translations/" + key + ".fr.json"]: "fr/" + key + ".json" });
  }
  eleventyConfig.dataFilterSelectors.add("reportKey");
  eleventyConfig.dataFilterSelectors.add("reportHash");
  eleventyConfig.on("eleventy.after", ({ results, dir }) => {
    const hashes = {};
    for (const key of Object.keys(reports)) {
      const result = results.find(page => page.data?.reportKey === key);
      if (!result) throw Error("Missing article: " + key);
      hashes[key] = result.data.reportHash;
    }
    writeFileSync(join(dir.output, "report-hashes.json"), JSON.stringify(hashes));
  });
  // Redirect retired article links without creating entries for search or feeds.
  eleventyConfig.addPassthroughCopy({
    "src/redirects/pipelines.en.html": "posts/indigenous-pipeline-challenges/index.html",
    "src/redirects/pipelines.fr.html": "fr/posts/indigenous-pipeline-challenges/index.html",
  });
  // Copy CSS and JS to _site without processing
  eleventyConfig.addPassthroughCopy("src/css");
  // Keep Fontsource’s relative URLs intact and serve the OFL notices.
  eleventyConfig.addPassthroughCopy({
    "node_modules/@fontsource-variable/source-serif-4/{wght.css,wght-italic.css,LICENSE}":
      "fonts/source-serif",
    "node_modules/@fontsource-variable/source-serif-4/files/*-wght-*.woff2":
      "fonts/source-serif/files",
    "node_modules/@fontsource-variable/source-sans-3/{wght.css,LICENSE}":
      "fonts/source-sans",
    "node_modules/@fontsource-variable/source-sans-3/files/*-wght-normal.woff2":
      "fonts/source-sans/files",
    "node_modules/@fontsource/ibm-plex-mono/{400.css,400-italic.css,LICENSE}":
      "fonts/ibm-plex-mono",
    "node_modules/@fontsource/ibm-plex-mono/files/*-400-*.{woff,woff2}":
      "fonts/ibm-plex-mono/files",
  });
  eleventyConfig.addPassthroughCopy("src/js");
  eleventyConfig.addPassthroughCopy({ "node_modules/markdown-it/dist/markdown-it.min.js": "js/markdown-it.min.js" });
  eleventyConfig.addPassthroughCopy("src/favicon.svg");
  // Masthead portrait — dropped in as src/masthead-icon.png (glob so a
  // missing file doesn't fail the build before it's uploaded)
  eleventyConfig.addPassthroughCopy("src/masthead-icon.{png,jpg,webp}");

  // Atom feed at /feed.xml (linked from <head> in base.njk)
  eleventyConfig.addPlugin(feedPlugin, {
    type: "atom",
    outputPath: "/feed.xml",
    collection: { name: "post", limit: 0 },
    metadata: {
      language: "en",
      title: "casruta",
      subtitle: site.description,
      base: "https://casruta.github.io/",
      author: { name: site.author },
    },
  });

  // Images dropped next to posts (e.g. my-essay.png beside my-essay.md)
  eleventyConfig.addPassthroughCopy("src/posts/*.{png,jpg,jpeg,webp,gif}");

  // Configure markdown-it with footnote support
  const md = markdownIt({ html: true, linkify: true, typographer: true })
    .use(sectionAnchors)
    .use(markdownItFootnote);
  // Keep author-authored punctuation intact in Notes. Use a separate
  // per-render options object instead of changing the shared parser.
  md.core.ruler.before("replacements", "note-punctuation", state => {
    if (state.env?.authorNote) {
      state.md = Object.create(state.md, {
        options: { value: { ...state.md.options, typographer: false } },
      });
    }
  });
  eleventyConfig.setLibrary("md", md);

  // Format a Date object as "February 20, 2026"
  eleventyConfig.addFilter("readableDate", (dateObj) =>
    dateObj.toLocaleDateString("en-CA", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  );

  // Format a Date object as "2026-02-20" for <time datetime="">
  eleventyConfig.addFilter("htmlDateString", (dateObj) =>
    dateObj.toISOString().split("T")[0]
  );

  // Estimated reading time (≈200 wpm)
  eleventyConfig.addFilter("readTime", (content) => {
    const text = (content || "").replace(/<[^>]*>/g, "");
    const words = text.trim().split(/\s+/).length;
    const minutes = Math.max(1, Math.round(words / 200));
    return `${minutes} min read`;
  });

  eleventyConfig.addFilter("byAuthorship", (posts, section) =>
    posts.filter(post => post.data.authorship === section)
  );

  // Posts sharing the most hashtags with the current one ("Read next")
  eleventyConfig.addFilter(
    "related",
    (posts, currentUrl, hashtags = [], limit = 3) => {
      const current = new Set((hashtags || []).map(slugifyTag));
      return posts
        .filter((p) => p.url !== currentUrl)
        .map((p) => ({
          post: p,
          score: (p.data.hashtags || []).reduce(
            (n, t) => n + (current.has(slugifyTag(t)) ? 1 : 0),
            0
          ),
        }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score || b.post.date - a.post.date)
        .slice(0, limit)
        .map((x) => x.post);
    }
  );

  // Posts grouped by year, newest first — for the archive page
  eleventyConfig.addCollection("postsByYear", (collectionApi) => {
    const groups = new Map();
    for (const post of collectionApi.getFilteredByTag("post")) {
      const y = post.date.getFullYear();
      if (!groups.has(y)) groups.set(y, []);
      groups.get(y).push(post);
    }
    return [...groups.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([year, posts]) => ({
        year,
        posts: posts.sort((a, b) => b.date - a.date),
      }));
  });

  // Add loading="lazy" to all <img> tags in output
  eleventyConfig.addTransform("lazyImages", (content, outputPath) => {
    if (outputPath && outputPath.endsWith(".html")) {
      return content.replace(
        /<img(?!.*loading=)([\s\S]*?)>/g,
        '<img loading="lazy"$1>'
      );
    }
    return content;
  });

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
    },
    templateFormats: ["njk", "md"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    pathPrefix: "/",
  };
}
