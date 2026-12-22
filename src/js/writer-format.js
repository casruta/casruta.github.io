// This allowlist is shared by paste, draft restoration, preview and export.
// Parse only in an inert template. Even a discarded image must not initiate
// a request from the author's browser.
const blocks = new Set(["p", "div", "h2", "h3", "blockquote", "ul", "ol", "li"]);
const marks = new Set(["strong", "em", "u"]);
const aliases = new Map([
  ["b", "strong"], ["i", "em"], ["h1", "h2"], ["h4", "h3"], ["h5", "h3"],
  ["h6", "h3"], ["article", "div"], ["section", "div"], ["pre", "div"],
]);
const discard = new Set([
  "script", "style", "template", "iframe", "object", "embed", "svg", "math",
  "noscript", "title", "head", "textarea", "select", "button", "audio", "video",
]);

function linkURL(value) {
  const raw = String(value || "").trim();
  if (!/^(?:https?:\/\/|mailto:)/i.test(raw) || /[\x00-\x1f\x7f]/.test(raw)) return "";
  try {
    const url = new URL(raw);
    if (url.protocol === "mailto:") {
      if (!url.pathname || /%0[ad]/i.test(url.href)) return "";
    } else if (!url.hostname || url.username || url.password) return "";
    return url.href;
  } catch {
    return "";
  }
}

// Pasted documents often split one bold phrase across several spans. Two
// adjacent Markdown delimiters would otherwise appear as literal asterisks.
function appendMark(parent, tag) {
  if (parent.localName === tag) return parent;
  if (parent.lastChild?.localName === tag) return parent.lastChild;
  const mark = parent.ownerDocument.createElement(tag);
  parent.append(mark);
  return mark;
}

function copyNodes(source, parent) {
  const doc = parent.ownerDocument;
  for (const child of source.childNodes) {
    if (child.nodeType === 3) {
      // Strip feed-invalid controls before escaping Markdown, so their later
      // removal cannot join two tokens into an unintended image or heading.
      parent.append(doc.createTextNode(child.data.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, "")));
      continue;
    }
    if (child.nodeType !== 1 || child.namespaceURI !== "http://www.w3.org/1999/xhtml") continue;
    const tag = aliases.get(child.localName) || child.localName;
    if (discard.has(tag)) continue;
    // Google Docs wraps all copied paragraphs in a normal-weight <b>.
    if (tag === "strong" && /^(normal|400)$/.test(child.style.fontWeight)) {
      copyNodes(child, parent);
      continue;
    }
    const href = tag === "a" && linkURL(child.getAttribute("href"));
    let target = parent;
    if (marks.has(tag)) {
      target = appendMark(parent, tag);
    } else if (blocks.has(tag) || tag === "br" || href) {
      target = doc.createElement(tag);
      if (href) target.setAttribute("href", href);
      parent.append(target);
    }
    // Some editors use inline styles instead of semantic markup. Retain only
    // the supported marks and never copy styles, classes or event attributes.
    if (tag === "span") {
      const style = child.style;
      const styles = [
        ["strong", /^(bold|[6-9]00)$/.test(style.fontWeight)],
        ["em", style.fontStyle === "italic"],
        ["u", /\bunderline\b/.test(style.textDecorationLine || style.textDecoration)],
      ];
      for (const [mark, on] of styles) if (on) target = appendMark(target, mark);
    }
    if (tag !== "br") copyNodes(child, target);
  }
}

function cleanTemplate(html) {
  const input = document.createElement("template");
  input.innerHTML = String(html ?? "");
  const result = document.createElement("template");
  copyNodes(input.content, result.content);
  return result;
}

export function sanitizeHTML(html) {
  return cleanTemplate(html).innerHTML;
}

// Writers type prose, not source code. Keep literal HTML, Nunjucks tags and
// Markdown control characters visible as text, even after the site builds.
function literal(text) {
  return text.replaceAll("\u00a0", " ")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/{/g, "&#123;").replace(/}/g, "&#125;")
    .replace(/([\\`*_\[\]~|])/g, "\\$1")
    .replace(/^(\s*)([-=+#])/gm, "$1\\$2")
    .replace(/^(\s*\d+)([.)])/gm, "$1\\$2")
    .replace(/\r?\n/g, "  \n");
}

function inlineText(node) {
  if (node.nodeType === 3) return literal(node.data);
  const tag = node.localName;
  if (tag === "br") return "  \n";
  const content = Array.from(node.childNodes, inlineText).join("");
  const value = content.trim();
  if (!value) return content;
  let wrapped;
  if (tag === "a") {
    // Encode delimiter characters even for mailto: URLs.
    const href = node.getAttribute("href").replace(/[(){}<>\\\s]/g,
      ch => "%" + ch.charCodeAt(0).toString(16).toUpperCase()).replace(/&/g, "&amp;");
    wrapped = "[" + value + "](" + href + ")";
  } else if (tag === "strong" || tag === "em") {
    const marker = tag === "strong" ? "**" : "*";
    wrapped = marker + value + marker;
  } else if (tag === "u") {
    wrapped = "<u>" + value + "</u>";
  } else return content;
  // Whitespace inside emphasis delimiters prevents Markdown from recognizing them.
  return content.slice(0, content.indexOf(value)) + wrapped + content.slice(content.trimEnd().length);
}

function renderBlocks(parent) {
  const parts = [];
  let pending = "";
  function flush() {
    // An exclamation immediately before a link would turn it into a remote image.
    if (pending.trim()) parts.push(pending.trim().replace(/!\[/g, "\\!["));
    pending = "";
  }
  for (const node of parent.childNodes) {
    const tag = node.localName;
    if (!blocks.has(tag)) {
      pending += inlineText(node);
      continue;
    }
    flush();
    if (tag === "ol" || tag === "ul") {
      const items = Array.from(node.children).filter(item => item.localName === "li");
      const list = items.map((item, i) => {
        const prefix = tag === "ul" ? "- " : (i + 1) + ". ";
        const body = renderBlocks(item);
        return body ? prefix + body.replace(/\n(?=.)/g, "\n" + " ".repeat(prefix.length)) : "";
      }).filter(Boolean).join("\n");
      if (list) parts.push(list);
      continue;
    }
    const body = renderBlocks(node);
    if (!body) continue;
    if (tag === "h2" || tag === "h3") {
      parts.push((tag === "h2" ? "## " : "### ") + body.replace(/ *\n+/g, " "));
    } else if (tag === "blockquote") {
      parts.push(body.replace(/^/gm, "> "));
    } else parts.push(body);
  }
  flush();
  return parts.join("\n\n");
}

export function toMarkdown(html) {
  return renderBlocks(cleanTemplate(html).content);
}

// Native editing commands preserve the browser's undo history and selection.
const commands = new Map([
  ["bold", "bold"], ["italic", "italic"], ["underline", "underline"],
  ["ul", "insertUnorderedList"], ["ol", "insertOrderedList"],
  ["undo", "undo"], ["redo", "redo"], ["removeFormat", "removeFormat"],
  ["unlink", "unlink"],
]);

export function format(editor, action, value) {
  const doc = editor.ownerDocument;
  editor.focus({ preventScroll: true });
  const selection = doc.getSelection();
  if (!selection?.rangeCount || !editor.contains(selection.getRangeAt(0).commonAncestorContainer)) return false;
  if (action === "link") {
    const href = linkURL(value);
    if (!href) throw new Error("Use a full https://, http:// or mailto: link.");
    if (selection.isCollapsed) return false;
    return doc.execCommand("createLink", false, href);
  }
  if (["p", "h2", "h3", "blockquote"].includes(action)) {
    return doc.execCommand("formatBlock", false, "<" + action + ">");
  }
  const command = commands.get(action);
  return command ? doc.execCommand(command, false, null) : false;
}
