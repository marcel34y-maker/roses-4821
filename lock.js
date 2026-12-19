/* =========================================================
   Passcode lock: notes are encrypted so only her phone can read them.

   How it works
   - setup.html makes a key pair. The public key can only LOCK notes.
     The private key can UNLOCK them, and it is itself locked with the
     passcode you choose (PBKDF2, 600,000 rounds + AES-256-GCM).
   - lock.json holds the public key and the passcode-locked private key.
     It's safe to be public as long as the passcode is strong.
   - Each note is encrypted with the public key (ECDH P-256 + HKDF + AES-256-GCM),
     so new notes can be added without ever knowing the passcode.
   - On her phone, the passcode unlocks the private key once; the unlocked
     key is kept on her phone (non-exportable) so she doesn't retype it.
   Same code runs in the browser and in Node 18+.
   ========================================================= */

const subtle = globalThis.crypto.subtle;
const te = new TextEncoder();
const td = new TextDecoder();
const ITERATIONS = 600000;
const CURVE = { name: "ECDH", namedCurve: "P-256" };

export const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
export const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function passcodeKey(passcode, salt, iterations) {
  const base = await subtle.importKey("raw", te.encode(passcode.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
  return subtle.deriveKey({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

async function noteKey(privateKey, publicKey) {
  const bits = await subtle.deriveBits({ name: "ECDH", public: publicKey }, privateKey, 256);
  const hk = await subtle.importKey("raw", bits, "HKDF", false, ["deriveKey"]);
  return subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: new Uint8Array(32), info: te.encode("roses-note-v1") },
    hk, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]
  );
}

/* ---------- setup: make the lock ---------- */
export async function createLock(passcode) {
  const pair = await subtle.generateKey(CURVE, true, ["deriveBits"]);
  const pub = await subtle.exportKey("jwk", pair.publicKey);
  const priv = await subtle.exportKey("jwk", pair.privateKey);
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const wrap = await passcodeKey(passcode, salt, ITERATIONS);
  const sealed = await subtle.encrypt({ name: "AES-GCM", iv }, wrap, te.encode(JSON.stringify(priv)));
  return {
    v: 1,
    kdf: "PBKDF2-SHA256",
    iterations: ITERATIONS,
    salt: b64(salt),
    iv: b64(iv),
    privateKey: b64(sealed),
    publicKey: { kty: pub.kty, crv: pub.crv, x: pub.x, y: pub.y },
  };
}

/* ---------- her phone: open the lock with the passcode ---------- */
export async function unlock(lock, passcode) {
  const wrap = await passcodeKey(passcode, unb64(lock.salt), lock.iterations);
  const plain = await subtle.decrypt({ name: "AES-GCM", iv: unb64(lock.iv) }, wrap, unb64(lock.privateKey)); // throws if wrong
  const jwk = JSON.parse(td.decode(plain));
  return subtle.importKey("jwk", { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, d: jwk.d }, CURVE, false, ["deriveBits"]);
}

/* ---------- lock one note (needs only the public key) ---------- */
export async function sealNote(lock, text) {
  const pub = await subtle.importKey("jwk", { ...lock.publicKey, ext: true }, CURVE, false, []);
  const eph = await subtle.generateKey(CURVE, true, ["deriveBits"]);
  const key = await noteKey(eph.privateKey, pub);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ct = await subtle.encrypt({ name: "AES-GCM", iv }, key, te.encode(text));
  const e = await subtle.exportKey("jwk", eph.publicKey);
  return { x: e.x, y: e.y, iv: b64(iv), ct: b64(ct) };
}

/* ---------- open one note (needs the unlocked private key) ---------- */
export async function openNote(privateKey, sealed) {
  const eph = await subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: sealed.x, y: sealed.y, ext: true }, CURVE, false, []);
  const key = await noteKey(privateKey, eph);
  const plain = await subtle.decrypt({ name: "AES-GCM", iv: unb64(sealed.iv) }, key, unb64(sealed.ct));
  return td.decode(plain);
}

export const isSealed = (v) => v && typeof v === "object" && typeof v.ct === "string";

/* ---------- keep the unlocked key on her phone (IndexedDB, non-exportable) ---------- */
function db() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("roses-lock", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("keys");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function rememberKey(lockId, key) {
  const d = await db();
  await new Promise((res, rej) => {
    const tx = d.transaction("keys", "readwrite");
    tx.objectStore("keys").put(key, lockId);
    tx.oncomplete = res; tx.onerror = () => rej(tx.error);
  });
}
export async function recallKey(lockId) {
  const d = await db();
  return new Promise((res) => {
    const req = d.transaction("keys").objectStore("keys").get(lockId);
    req.onsuccess = () => res(req.result || null);
    req.onerror = () => res(null);
  });
}
export async function forgetKeys() {
  const d = await db();
  await new Promise((res) => { const tx = d.transaction("keys", "readwrite"); tx.objectStore("keys").clear(); tx.oncomplete = res; tx.onerror = res; });
}
