import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { WriterVault } from "../src/js/writer-vault.js";

class Storage {
  items = new Map();
  getItem(name) { return this.items.get(name) ?? null; }
  setItem(name, value) {
    if (this.full) throw Error("storage full");
    this.items.set(name, value);
  }
  get raw() { return [...this.items.values()][0]; }
}

const phrase = "fictional test phrase";
const empty = { drafts: [], activeId: null };
function draft() {
  return {
    activeId: "private-id",
    drafts: [{ id: "private-id", title: "Private title", body: "One café ☕".repeat(10000) }],
  };
}

test("drafts stay encrypted across reloads, including metadata", async () => {
  const storage = new Storage();
  const vault = new WriterVault(storage);
  assert.equal(vault.exists(), false);
  await assert.rejects(vault.read(), /locked/);
  await assert.rejects(vault.save(empty), /locked/);
  for (const short of ["123456789", "          ", "🔥🔥🔥🔥🔥"]) {
    await assert.rejects(vault.create(short), /10 characters/);
  }
  assert.equal(vault.exists(), false);
  assert.deepEqual(await vault.create(phrase), empty);
  assert.deepEqual(await vault.read(), empty);
  const state = draft();
  await vault.save(state);
  const previous = storage.raw;
  await vault.save(state);
  assert.notEqual(JSON.parse(storage.raw).iv, JSON.parse(previous).iv);
  assert.equal(storage.items.size, 1);
  for (const text of ["Private title", "One café", "private-id", phrase]) {
    assert.equal(storage.raw.includes(text), false);
  }
  vault.lock();
  await assert.rejects(vault.read(), /locked/);
  await assert.rejects(vault.save(state), /locked/);
  const fresh = new WriterVault(storage);
  const raw = storage.raw;
  await assert.rejects(fresh.create(phrase), /already exist/);
  await assert.rejects(fresh.unlock("wrong test phrase"), /Incorrect/);
  assert.equal(raw, storage.raw);
  await assert.rejects(fresh.read(), /locked/);
  assert.deepEqual(await fresh.unlock(phrase), state);
  assert.deepEqual(await fresh.read(), state);
});

test("corrupt ciphertext and malformed records fail closed without overwriting", async () => {
  const storage = new Storage();
  const vault = new WriterVault(storage);
  await vault.create(phrase);
  const [name, raw] = [...storage.items][0];
  const record = JSON.parse(raw);
  record.ciphertext = (record.ciphertext[0] === "A" ? "B" : "A") + record.ciphertext.slice(1);
  for (const broken of [JSON.stringify(record), "", "{", '{"version":2}']) {
    storage.setItem(name, broken);
    assert.equal(vault.exists(), true);
    await assert.rejects(vault.unlock(phrase), /damaged/);
    await assert.rejects(vault.create(phrase), /already exist/);
    await assert.rejects(vault.save(empty), /locked/);
    assert.equal(storage.raw, broken);
  }
});

test("stale tabs and a storage quota failure preserve the last saved version", async () => {
  const storage = new Storage();
  const first = new WriterVault(storage);
  const second = new WriterVault(storage);
  await first.create(phrase);
  await second.unlock(phrase);
  await first.save(draft());
  const original = storage.raw;
  await assert.rejects(second.save(empty), /another tab/);
  storage.full = true;
  await assert.rejects(first.save(empty), /available space/);
  assert.equal(storage.raw, original);
  assert.deepEqual(await first.read(), draft());
  storage.full = false;
  await first.save(empty);
  assert.deepEqual(await first.read(), empty);
});

test("queued writes respect call order, snapshot inputs and stop on lock", async () => {
  const storage = new Storage();
  const vault = new WriterVault(storage);
  await vault.create(phrase);
  const state = draft();
  const first = vault.save(empty);
  const last = vault.save(state);
  state.drafts[0].title = "A later title";
  await Promise.all([first, last]);
  assert.deepEqual(await vault.read(), draft());
  const original = storage.raw;
  const pending = vault.save(empty);
  vault.lock();
  await assert.rejects(pending, /locked/);
  const reopening = vault.unlock(phrase);
  vault.lock();
  await assert.rejects(reopening, /locked/);
  await assert.rejects(vault.read(), /locked/);
  assert.equal(storage.raw, original);
});

test("rotation protects the old credential and exports only a verifier", async t => {
  // Work only on a disposable mock project, never on the site's owner code.
  const parent = mkdtempSync(join(tmpdir(), "writer-rotation-"));
  t.after(() => rmSync(parent, { recursive: true, force: true }));
  const project = join(parent, "mock");
  const script = join(project, "scripts", "rotate-writer-code.mjs");
  const verifier = join(project, "src", "js", "writer-access.js");
  const secret = join(parent, "local.txt");
  mkdirSync(join(project, "scripts"), { recursive: true });
  mkdirSync(join(project, "src", "js"), { recursive: true });
  writeFileSync(join(project, "package.json"), '{"type":"module"}');
  copyFileSync(new URL("../scripts/rotate-writer-code.mjs", import.meta.url), script);
  const rotate = path => spawnSync(process.execPath, [script, path]);
  assert.notEqual(rotate("relative.txt").status, 0);
  assert.notEqual(rotate(join(project, "unsafe.txt")).status, 0);
  const issued = rotate(secret);
  assert.equal(issued.status, 0);
  assert.equal(issued.stdout.length + issued.stderr.length, 0);
  if (process.platform !== "win32") assert.equal(statSync(secret).mode & 0o777, 0o600);
  const original = readFileSync(secret, "utf8").trim();
  const generated = readFileSync(verifier, "utf8");
  assert.equal(generated.includes(original), false);
  assert.notEqual(rotate(secret).status, 0);
  assert.equal(readFileSync(verifier, "utf8"), generated);
  const { checkAccess } = await import(pathToFileURL(verifier));
  assert.equal(await checkAccess(original), true);
  assert.equal(await checkAccess("0".repeat(32)), false);
  assert.equal(await checkAccess(""), false);
});
