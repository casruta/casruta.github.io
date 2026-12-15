export const source = "https://github.com/casruta/Alberta-Weather-/blob/main/";
export const raw = "https://raw.githubusercontent.com/casruta/Alberta-Weather-/main/";

// Remove delimiters only in the published copy. Preserve Markdown code examples.
export function authorText(source) {
  let open = false;
  let fence;
  const result = source.split("\n").map(line => {
    const row = line.trim();
    if (fence) {
      if (fence.test(row)) fence = null;
      return line;
    }
    const start = row.match(/^(\x60{3,}|~{3,})/);
    if (start) {
      fence = new RegExp("^" + start[1][0] + "{" + start[1].length + ",}$");
      return line;
    }
    return line.replace(/(\x60+).*?\1(?!\x60)|\\?#!#/g, (tag, code) => {
      if (code) return tag;
      if (open !== tag.startsWith("\\")) throw Error("Unmatched authorship tag");
      open = !open;
      return "";
    });
  }).join("\n");
  if (open) throw Error("Unclosed authorship tag");
  return result;
}

export function renderReport(markdownIt, text) {
  text = authorText(text).trimStart().replace(/^\s*<!-- my-words-file -->[ \t]*\r?\n\s*/, "");
  const heading = text.match(/^# +(.+)\r?\n/);
  if (!heading || !text.slice(heading[0].length).trim()) throw Error("Incomplete weather README");
  const md = markdownIt({ html: false });
  // Hide only standalone authorship comments. Keep raw HTML disabled.
  md.core.ruler.after("inline", "authorship", ({ tokens }) => {
    for (let i = tokens.length - 3; i >= 0; i--) {
      if (tokens[i].type === "paragraph_open" && tokens[i + 1].type === "inline" &&
          /^<!-- \/?my-words -->$/.test(tokens[i + 1].content.trim()) &&
          tokens[i + 2].type === "paragraph_close") {
        tokens.splice(i, 3);
      }
    }
  });
  const ids = new Set();
  md.core.ruler.after("inline", "github-links", ({ tokens }) => {
    for (const [i, token] of tokens.entries()) {
      if (token.type === "heading_open") {
        const slug = tokens[i+1].content.toLowerCase().trim()
          .replace(/[^\p{L}\p{N} _-]/gu, "").replaceAll(" ", "-");
        let id = slug;
        for (let n = 1; ids.has(id); n++) id = slug + "-" + n;
        ids.add(id);
        token.attrSet("id", id);
      }
      for (const child of token.children || []) {
        const image = child.type === "image";
        if (!image && child.type !== "link_open") continue;
        const attr = image ? "src" : "href";
        const url = child.attrGet(attr);
        if (url && !/^(#|\/\/|[a-z][\w+.-]*:)/i.test(url)) {
          child.attrSet(attr, new URL(url, image ? raw : source).href);
        }
        if (image) child.attrSet("loading", "lazy");
      }
    }
  });
  return { title: heading[1].trim(), body: md.render(text.slice(heading[0].length)) };
}
