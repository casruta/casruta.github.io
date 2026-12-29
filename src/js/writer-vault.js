// All drafts, titles and selection metadata share one authenticated ciphertext.
// Only the unlocked tab holds a key. This protects local drafts, not site access.
const STORE = "casruta-writer-v1";
const encoder = new TextEncoder();
const additionalData = encoder.encode(STORE);
const decoder = new TextDecoder("utf-8", { fatal: true });
const inaccessible = "Incorrect passcode or damaged drafts. Your saved copy is unchanged.";
const conflict = "Drafts changed in another tab. Keep a copy of your edits before reloading.";

function encode(bytes) {
  // Avoid the JS argument limit even for long manuscripts.
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 16384) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 16384));
  }
  return btoa(binary);
}

function decode(text) {
  if (typeof text !== "string") throw Error(inaccessible);
  return Uint8Array.from(atob(text), character => character.charCodeAt(0));
}

function storageRecord(raw) {
  try {
    const data = JSON.parse(raw);
    if (data.version !== 1 || decode(data.salt).length !== 16 ||
        decode(data.iv).length !== 12 || typeof data.ciphertext !== "string") {
      throw Error(inaccessible);
    }
    return data;
  } catch {
    throw Error(inaccessible);
  }
}

function validate(state) {
  if (!Array.isArray(state?.drafts)) throw Error("Invalid draft collection.");
  return state;
}

async function derive(passcode, salt) {
  if (!globalThis.crypto?.subtle) {
    throw Error("Open the editor over HTTPS in a browser that supports Web Crypto.");
  }
  const material = await crypto.subtle.importKey(
    "raw", encoder.encode(passcode.normalize("NFC")), "PBKDF2", false, ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: decode(salt), iterations: 600000 },
    material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"],
  );
}

async function seal(key, salt, bytes) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData }, key, bytes);
  return JSON.stringify({ version: 1, salt, iv: encode(iv), ciphertext: encode(new Uint8Array(encrypted)) });
}

async function open(key, record) {
  try {
    const bytes = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: decode(record.iv), additionalData }, key, decode(record.ciphertext),
    );
    return validate(JSON.parse(decoder.decode(bytes)));
  } catch {
    throw Error(inaccessible);
  }
}

export class WriterVault {
  #storage;
  #key = null;
  #raw = null;
  #session = 0;
  #writes = Promise.resolve();

  constructor(storage = globalThis.localStorage) {
    this.#storage = storage;
  }

  exists() {
    return this.#storage.getItem(STORE) !== null;
  }

  lock() {
    this.#session++;
    this.#key = null;
    this.#raw = null;
    this.#writes = Promise.resolve();
  }

  #check(session) {
    if (session !== this.#session || !this.#key) throw Error("The editor is locked.");
  }

  // Serialize the final read/compare/write across tabs where Web Locks exists.
  // The fallback still catches changes committed before this synchronous step.
  #commit(session, expected, next) {
    // Always return a promise, including when a compare or a write fails.
    const write = async () => {
      if (session !== this.#session) throw Error("The editor is locked.");
      if (this.#storage.getItem(STORE) !== expected) throw Error(conflict);
      try {
        this.#storage.setItem(STORE, next);
      } catch {
        throw Error("Could not save drafts. Check browser storage access and available space.");
      }
    };
    return globalThis.navigator?.locks?.request
      ? navigator.locks.request(STORE, write)
      : write();
  }

  async create(passcode) {
    if (this.exists()) throw Error("Drafts already exist. Unlock them with your passcode.");
    if (typeof passcode !== "string" || Array.from(passcode.normalize("NFC").trim()).length < 10) {
      throw Error("Choose a passcode with at least 10 characters.");
    }
    this.lock();
    const session = this.#session;
    const state = { drafts: [], activeId: null };
    const salt = encode(crypto.getRandomValues(new Uint8Array(16)));
    const key = await derive(passcode, salt);
    const raw = await seal(key, salt, encoder.encode(JSON.stringify(state)));
    await this.#commit(session, null, raw);
    if (session !== this.#session) throw Error("The editor is locked.");
    this.#key = key;
    this.#raw = raw;
    return state;
  }

  async unlock(passcode) {
    this.lock();
    const session = this.#session;
    const raw = this.#storage.getItem(STORE);
    const record = storageRecord(raw);
    const key = await derive(passcode, record.salt);
    const state = await open(key, record);
    if (session !== this.#session) throw Error("The editor is locked.");
    if (this.#storage.getItem(STORE) !== raw) throw Error(conflict);
    this.#key = key;
    this.#raw = raw;
    return state;
  }

  async read() {
    const session = this.#session;
    this.#check(session);
    await this.#writes;
    this.#check(session);
    if (this.#storage.getItem(STORE) !== this.#raw) throw Error(conflict);
    const state = await open(this.#key, storageRecord(this.#raw));
    this.#check(session);
    return state;
  }

  async save(state) {
    const session = this.#session;
    this.#check(session);
    // Snapshot the value on entry, even if a previous save is still running.
    const bytes = encoder.encode(JSON.stringify(validate(state)));
    const pending = this.#writes.then(async () => {
      this.#check(session);
      const previous = this.#raw;
      const next = await seal(this.#key, storageRecord(previous).salt, bytes);
      await this.#commit(session, previous, next);
      this.#check(session);
      this.#raw = next;
    });
    this.#writes = pending.catch(() => {});
    return pending;
  }
}
