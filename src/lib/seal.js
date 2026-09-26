// Sealing primitives, shared by tools/seal.mjs and the client.
//
// Node's crypto.webcrypto is the same API as the browser's, so this file runs
// unchanged on both sides. Requires a secure context in the browser:
// crypto.subtle is unavailable over plain HTTP.
//
// Parameters are fixed by CLAUDE.md and are not tunable here on purpose.

import { normalize } from "./normalize.js";

export const PBKDF2_ITERATIONS = 250_000;
export const SALT_BYTES = 16;
export const IV_BYTES = 12;

const subtle = globalThis.crypto.subtle;
const utf8 = new TextEncoder();

// --- base64 ---------------------------------------------------------------

export function toB64(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

export function fromB64(s) {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// --- keys -----------------------------------------------------------------

// Derive the AES key for a blob from a player's answer. The answer is
// normalized first, so "L'Honor" and "honor" produce the same key.
export async function deriveAnswerKey(answer, salt) {
  const material = await subtle.importKey(
    "raw", utf8.encode(normalize(answer)), "PBKDF2", false, ["deriveKey"]
  );
  return subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

// A random key, used to seal a plate once instead of once per answer variant.
export async function randomContentKey() {
  return subtle.generateKey({ name: "AES-GCM", length: 256 }, true, [
    "encrypt", "decrypt",
  ]);
}

export async function exportKey(key) {
  return toB64(new Uint8Array(await subtle.exportKey("raw", key)));
}

export async function importKey(b64) {
  return subtle.importKey("raw", fromB64(b64), { name: "AES-GCM" }, false, [
    "decrypt",
  ]);
}

// --- seal / unseal --------------------------------------------------------

export async function sealWithKey(key, bytes) {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const data = await subtle.encrypt({ name: "AES-GCM", iv }, key, bytes);
  return { iv: toB64(iv), data: toB64(new Uint8Array(data)) };
}

export async function sealJSON(answer, value) {
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const key = await deriveAnswerKey(answer, salt);
  const { iv, data } = await sealWithKey(key, utf8.encode(JSON.stringify(value)));
  return { salt: toB64(salt), iv, data };
}

// Returns the payload, or null if the key was wrong.
//
// This IS the correctness check. A wrong answer fails the GCM tag and throws,
// and we report that as "wrong answer". No answer hashes are stored anywhere;
// adding one would be the only thing in the bundle worth attacking.
export async function unsealJSON(answer, blob) {
  try {
    const key = await deriveAnswerKey(answer, fromB64(blob.salt));
    const plain = await subtle.decrypt(
      { name: "AES-GCM", iv: fromB64(blob.iv) }, key, fromB64(blob.data)
    );
    return JSON.parse(new TextDecoder().decode(plain));
  } catch {
    return null;
  }
}

// A sealed file on disk: the IV first, the ciphertext after it. Used for the
// recordings, which are fetched as bytes rather than carried in the bundle.
export async function unsealBinaryWithKey(b64key, bytes) {
  const key = await importKey(b64key);
  const plain = await subtle.decrypt(
    { name: "AES-GCM", iv: bytes.subarray(0, IV_BYTES) }, key, bytes.subarray(IV_BYTES)
  );
  return new Uint8Array(plain);
}

export async function unsealBytesWithKey(b64key, blob) {
  const key = await importKey(b64key);
  const plain = await subtle.decrypt(
    { name: "AES-GCM", iv: fromB64(blob.iv) }, key, fromB64(blob.data)
  );
  return new Uint8Array(plain);
}
