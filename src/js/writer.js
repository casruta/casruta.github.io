import { WriterVault } from "./writer-vault.js";
import { checkAccess } from "./writer-access.js";
import { format, sanitizeHTML, toMarkdown } from "./writer-format.js";
import { buildPost, githubURL, slugify } from "./writer-publish.js";

const el = id => document.getElementById(id);
const body = el("body");
const title = el("title");
const subtitle = el("subtitle");
let state, vault, draft, saveTimer, idleTimer, lastActivity, selection;
let version = 0, saved = 0, busy = false;
const idle = 15 * 60 * 1000;
const error = message => el("warning").textContent = message;

try { document.documentElement.dataset.theme = localStorage.getItem("casruta-theme") || "light"; } catch {}
el("theme").onclick = () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem("casruta-theme", root.dataset.theme); } catch {}
};
function reveal(show) {
  el("passcode").type = show ? "text" : "password";
  el("reveal").textContent = show ? "Hide" : "Show";
}
el("reveal").onclick = () => reveal(el("passcode").type === "password");

function resize() {
  for (const field of [title, subtitle]) {
    field.style.height = "auto";
    field.style.height = field.scrollHeight + "px";
  }
}
window.addEventListener("resize", resize);
document.fonts.ready.then(resize);
function stats() {
  const words = (body.innerText.trim().match(/\S+/g) || []).length;
  el("count").textContent = words + (words === 1 ? " word" : " words") + " · " + Math.ceil(words/200) + " min read";
}
function activity() {
  if (!draft || busy) return;
  lastActivity = Date.now();
  clearTimeout(idleTimer);
  idleTimer = setTimeout(lock, idle);
}
for (const event of ["pointerdown", "keydown", "input", "touchstart"]) document.addEventListener(event, activity);

async function save() {
  clearTimeout(saveTimer);
  if (!state || version === saved) return true;
  const snapshot = version, session = state;
  try {
    await vault.save(state);
    if (state !== session) return false;
    saved = snapshot;
    if (saved === version) {
      el("status").textContent = "Saved · Encrypted";
      error("");
    }
    return true;
  } catch (e) {
    if (session === state) {
      el("status").textContent = "Unsaved";
      error(e.message + " Download a copy before leaving.");
    }
    return false;
  }
}
function changed() {
  if (!draft) return;
  draft.title = title.value;
  draft.subtitle = subtitle.value;
  draft.html = sanitizeHTML(body.innerHTML);
  version++;
  stats();
  resize();
  el("status").textContent = "Saving…";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 450);
}
function preview(show) {
  el("paper").hidden = el("tools").hidden = show;
  el("reading").hidden = !show;
  el("preview").textContent = show ? "Edit" : "Preview";
  if (show) {
    const article = el("reading");
    article.querySelector("h1").textContent = title.value || "Untitled";
    article.querySelector(".deck").textContent = subtitle.value;
    const md = window.markdownit({ html:true, linkify:true, typographer:true });
    article.querySelector(".prose").innerHTML = sanitizeHTML(md.render(toMarkdown(draft.html)));
  } else resize();
  window.scrollTo(0, 0);
}
el("preview").onclick = () => preview(el("reading").hidden);
function openDraft(next, persist = true) {
  if (!next) {
    next = { id:crypto.randomUUID(), title:"", subtitle:"", html:"" };
    state.drafts.unshift(next);
    persist = true;
  }
  draft = next;
  state.activeId = draft.id;
  title.value = draft.title;
  subtitle.value = draft.subtitle;
  body.innerHTML = sanitizeHTML(draft.html);
  el("library").close();
  el("list").replaceChildren();
  preview(false);
  stats();
  el("status").textContent = "Saved · Encrypted";
  if (persist) { version++; save(); }
  activity();
  if (title.value) body.focus();
  else title.focus();
}
el("unlock").onsubmit = async event => {
  event.preventDefault();
  const button = event.submitter;
  if (button.disabled) return;
  button.disabled = true;
  el("gate-error").textContent = "";
  const code = el("passcode").value.trim();
  el("passcode").value = "";
  reveal(false);
  try {
    if (!await checkAccess(code)) throw Error("Incorrect passcode. Try again.");
    vault = new WriterVault();
    state = vault.exists() ? await vault.unlock(code) : await vault.create(code);
    el("gate").hidden = true;
    el("desk").hidden = el("controls").hidden = false;
    document.execCommand("defaultParagraphSeparator", false, "p");
    openDraft(state.drafts.find(d => d.id === state.activeId) || state.drafts[0], false);
  } catch (e) {
    el("gate-error").textContent = e.message;
    el("passcode").focus();
  } finally { button.disabled = false; }
};

function wipe() {
  clearTimeout(idleTimer);
  clearTimeout(saveTimer);
  vault?.lock();
  vault = state = draft = selection = null;
  saved = version = 0;
  document.querySelectorAll("dialog[open]").forEach(dialog => dialog.close());
  for (const input of document.querySelectorAll("input,textarea")) {
    input.value = "";
    input.checked = false;
  }
  for (const node of document.querySelectorAll("#reading h1,#reading .deck,#reading .prose,#list,#sending,#body,#result,#warning,#count,#status")) node.replaceChildren();
  el("manual").removeAttribute("href");
  getSelection()?.removeAllRanges();
  el("desk").hidden = el("controls").hidden = true;
  el("gate").hidden = false;
  el("passcode").focus();
}
async function lock() {
  if (busy || !state) return;
  busy = true;
  el("desk").inert = el("controls").inert = true;
  if (await save()) wipe();
  else if (confirm("Unsaved edits could not be encrypted. Discard those edits and lock?")) wipe();
  el("desk").inert = el("controls").inert = busy = false;
  activity();
}
el("lock").onclick = lock;
window.addEventListener("beforeunload", event => {
  if (version !== saved) { event.preventDefault(); event.returnValue = true; }
});
window.addEventListener("pagehide", wipe);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) save();
  else if (Date.now() - lastActivity >= idle) lock();
});

el("paper").oninput = changed;
for (const field of [title, subtitle]) field.onkeydown = event => {
  if (event.key === "Enter") {
    event.preventDefault();
    (field === title ? subtitle : body).focus();
  }
};
body.onpaste = event => {
  event.preventDefault();
  const data = event.clipboardData;
  const html = sanitizeHTML(data.getData("text/html"));
  if (html) document.execCommand("insertHTML", false, html);
  else document.execCommand("insertText", false, data.getData("text/plain"));
};
body.ondrop = event => event.preventDefault();
function command(action) {
  if (action === "link") {
    const current = getSelection();
    if (!current.rangeCount || current.isCollapsed || !body.contains(current.getRangeAt(0).commonAncestorContainer)) {
      error("Select the words you want to link first.");
      return;
    }
    selection = current.getRangeAt(0).cloneRange();
    el("link-error").textContent = el("url").value = "";
    el("links").showModal();
    el("url").focus();
  } else if (format(body, action)) changed();
}
el("link-form").onsubmit = event => {
  event.preventDefault();
  if (!/^(https?:\/\/|mailto:)/i.test(el("url").value)) {
    el("link-error").textContent = "Use an https, http or mailto address.";
    return;
  }
  el("links").close();
  body.focus();
  getSelection().removeAllRanges();
  getSelection().addRange(selection);
  try { if (format(body, "link", el("url").value)) changed(); }
  catch (e) { error(e.message); }
  selection = null;
};
for (const button of document.querySelectorAll("[data-format]")) {
  button.setAttribute("aria-label", button.title);
  button.onmousedown = event => event.preventDefault();
  button.onclick = () => command(button.dataset.format);
}
document.addEventListener("keydown", event => {
  if (!state || !(event.metaKey || event.ctrlKey)) return;
  if (event.key.toLowerCase() === "s") { event.preventDefault(); save(); }
  if (event.key.toLowerCase() === "k" && body.contains(event.target)) { event.preventDefault(); command("link"); }
});
for (const button of document.querySelectorAll(".close")) button.onclick = () => button.closest("dialog").close();

el("new").onclick = () => openDraft();
el("drafts").onclick = () => {
  el("list").replaceChildren();
  for (const item of state.drafts) {
    const row = document.createElement("div");
    row.className = "row";
    const open = document.createElement("button");
    open.textContent = (item === draft ? "✓ " : "") + (item.title || "Untitled");
    open.onclick = () => openDraft(item);
    const remove = document.createElement("button");
    remove.textContent = "Delete";
    remove.onclick = () => {
      if (!confirm("Permanently delete “" + (item.title || "Untitled") + "” from this browser?")) return;
      state.drafts = state.drafts.filter(d => d !== item);
      openDraft(item === draft ? state.drafts[0] : draft);
    };
    row.append(open,remove);
    el("list").append(row);
  }
  el("library").showModal();
};
function resetDelivery() {
  el("result").textContent = el("fallback").value = "";
  el("manual").hidden = el("fallback").hidden = true;
}
el("send").onclick = () => {
  save();
  resetDelivery();
  el("sending").textContent = draft.title || "Untitled";
  el("slug").value = draft.slug || slugify(draft.title);
  el("human").checked = !!draft.human;
  el("share").hidden = typeof navigator.share !== "function";
  el("delivery").showModal();
};
el("delivery").oninput = () => {
  resetDelivery();
  if (document.activeElement === el("slug")) draft.slug = el("slug").value;
  draft.human = el("human").checked;
  version++;
  save();
};
async function deliver(action) {
  resetDelivery();
  try {
    const {filename,markdown} = buildPost({title:draft.title, subtitle:draft.subtitle,
      body:toMarkdown(draft.html), slug:el("slug").value,
      authorship:el("human").checked ? "human-written" : ""});
    if (action === "share") {
      const file = new File([markdown], filename, { type:"text/markdown" });
      const data = navigator.canShare?.({files:[file]})
        ? { title:draft.title, files:[file] }
        : { title:draft.title, text:[draft.title,draft.subtitle,body.innerText].filter(Boolean).join("\n\n") };
      try { await navigator.share(data); }
      catch (e) { if (e.name !== "AbortError") throw Error("Sharing is unavailable. Download a copy instead."); }
      return;
    }
    if (action === "download") {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([markdown],{type:"text/markdown;charset=utf-8"}));
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      el("result").textContent = "Downloaded " + filename + ". This file is unencrypted.";
      return;
    }
    const url = githubURL(filename);
    el("manual").href = url;
    el("manual").hidden = action !== "github";
    try {
      await navigator.clipboard.writeText(markdown);
      if (!state || !el("delivery").open) return;
      el("result").textContent = action === "github" ? "Copied. Paste into GitHub to finish publishing." : "Article copied.";
      if (action === "github") window.open(url, "_blank", "noopener,noreferrer");
    } catch {
      if (!state || !el("delivery").open) return;
      el("result").textContent = "Copy this text manually.";
      el("fallback").value = markdown;
      el("fallback").hidden = false;
      el("fallback").select();
    }
  } catch(e) { el("result").textContent = e.message; }
}
for (const action of ["github", "copy", "download", "share"]) el(action).onclick = () => deliver(action);
