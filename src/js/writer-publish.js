// Avoid overwriting the site's reports, redirects or post index.
const reserved = new Set([
  "index", "indigenous-pipeline-challenges", "canadian-development-projects",
  "alberta-education-spending", "alberta-weather", "crime-severity-index",
  "alberta-police-spending", "how-environmental-groups-fought-canadian-projects",
]);

export function slugify(text) {
  const slug = text.normalize("NFKD").toLowerCase()
    .replace(/\p{M}/gu, "").replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-/, "").slice(0, 96).replace(/-$/, "");
  // Eleventy interprets a date prefix as publication metadata.
  return reserved.has(slug) || /^\d{4}-\d{2}-\d{2}(?:-|$)/.test(slug)
    ? "article-" + slug.slice(0, 88).replace(/-$/, "") : slug;
}

// Remove characters that would make the site's Atom feed invalid XML.
function feedText(value) {
  return value.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, "");
}

// JSON strings are valid quoted YAML. Nunjucks escapes these metadata
// values for HTML and XML at render time, so leave punctuation alone here.
function metadata(value) {
  return JSON.stringify(value.replace(/[\s\x7f-\x9f]+/g, " "));
}

// body comes from writer-format's sanitized toMarkdown(). The post directory
// supplies layout, tags and the date of the first commit automatically.
export function buildPost({ title = "", subtitle = "", slug = "", body = "", authorship = "" }) {
  title = feedText(title).trim();
  subtitle = feedText(subtitle).trim();
  body = feedText(body).trim();
  if (!title) throw new Error("Add a title before exporting.");
  if (!body) throw new Error("Write some article text before exporting.");
  const name = slugify(slug.trim() || title);
  if (!name) throw new Error("Use letters a–z or numbers in the article URL.");
  if (authorship && authorship !== "human-written") throw new Error("Choose a supported authorship.");
  const lines = ["---", "title: " + metadata(title)];
  if (subtitle) lines.push("subtitle: " + metadata(subtitle));
  if (authorship) lines.push("authorship: human-written");
  // A title containing literal Markdown image syntax is not a social thumbnail.
  lines.push("image: false");
  // The default Markdown engine preprocesses Nunjucks. Never run a draft as a template.
  lines.push("templateEngineOverride: md", "---", "", body, "");
  return { filename: name + ".md", markdown: lines.join("\n") };
}

export function githubURL(filename) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.test(filename) || filename.length > 99) {
    throw new Error("Use a valid article filename.");
  }
  // Only the filename goes into browser history. The author pastes the
  // article into GitHub's authenticated new-file form and confirms the commit.
  return "https://github.com/casruta/casruta.github.io/new/main/src/posts?filename=" + filename;
}
