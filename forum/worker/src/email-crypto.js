const encoder = new TextEncoder();
const VALID_KEY_VERSIONS = new Set([1, 2]);

function encodeBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeBase64Url(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new Error("EMAIL_CIPHERTEXT_INVALID");
  }
  const padded = value.replace(/-/g, "+").replace(/_/g, "/")
    + "=".repeat((4 - value.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

function keyBytes(hex, version) {
  if (typeof hex !== "string" || !/^[0-9a-f]{64}$/i.test(hex)) {
    throw new Error("EMAIL_ENCRYPTION_KEY_V" + version + "_INVALID");
  }
  const bytes = new Uint8Array(32);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function readKeyVersion(value, fallback = 1) {
  const version = value === undefined || value === null || value === ""
    ? fallback
    : Number(value);
  if (!Number.isInteger(version) || !VALID_KEY_VERSIONS.has(version)) {
    throw new Error("EMAIL_ENCRYPTION_KEY_VERSION_UNSUPPORTED");
  }
  return version;
}

function secretForVersion(env, version) {
  if (version === 1) return env.EMAIL_ENCRYPTION_KEY;
  if (version === 2) return env.EMAIL_ENCRYPTION_KEY_V2;
  throw new Error("EMAIL_ENCRYPTION_KEY_VERSION_UNSUPPORTED");
}

async function importEmailKey(env, version) {
  const raw = keyBytes(secretForVersion(env, version), version);
  return crypto.subtle.importKey(
    "raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]
  );
}

export function activeEmailKeyVersion(env) {
  return readKeyVersion(env.EMAIL_ENCRYPTION_KEY_VERSION, 1);
}

export async function encryptEmail(email, publicId, env) {
  const keyVersion = activeEmailKeyVersion(env);
  const key = await importEmailKey(env, keyVersion);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: encoder.encode(publicId), tagLength: 128 },
    key,
    encoder.encode(email)
  );
  return {
    ciphertext: encodeBase64Url(new Uint8Array(ciphertext)),
    iv: encodeBase64Url(iv),
    keyVersion
  };
}

export async function decryptEmail(row, publicId, env) {
  const keyVersion = readKeyVersion(
    row.encryption_key_version ?? row.keyVersion,
    1
  );
  const key = await importEmailKey(env, keyVersion);
  const iv = decodeBase64Url(row.email_iv);
  if (iv.byteLength !== 12) throw new Error("EMAIL_CIPHERTEXT_INVALID");
  const ciphertext = decodeBase64Url(row.email_ciphertext);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv, additionalData: encoder.encode(publicId), tagLength: 128 },
    key,
    ciphertext
  );
  return new TextDecoder("utf-8", { fatal: true }).decode(plaintext);
}
