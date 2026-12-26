import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, webcrypto } from "node:crypto";

globalThis.crypto = webcrypto;
const { encryptEmail, decryptEmail } = await import("../src/email-crypto.js");

function key() {
  return randomBytes(32).toString("hex");
}

function makeEnv(overrides = {}) {
  return {
    EMAIL_ENCRYPTION_KEY: key(),
    EMAIL_ENCRYPTION_KEY_VERSION: "1",
    ...overrides
  };
}

test("version 1 encrypts and decrypts with its stored key version", async () => {
  const env = makeEnv();
  const email = "visitor@example.test";
  const publicId = "opaque-public-topic-id-123456";
  const encrypted = await encryptEmail(email, publicId, env);

  assert.equal(encrypted.keyVersion, 1);
  assert.match(encrypted.iv, /^[A-Za-z0-9_-]+$/);
  assert.equal(encrypted.iv.length, 16, "AES-GCM IV must encode exactly 12 bytes");
  assert.equal(
    await decryptEmail({
      email_ciphertext: encrypted.ciphertext,
      email_iv: encrypted.iv,
      encryption_key_version: encrypted.keyVersion
    }, publicId, env),
    email
  );
});

test("version 2 becomes active while existing version 1 records remain decryptable", async () => {
  const oldKey = key();
  const newKey = key();
  const envV1 = makeEnv({ EMAIL_ENCRYPTION_KEY: oldKey });
  const publicId = "topic-versioned-crypto-0001";
  const oldRecord = await encryptEmail("old@example.test", publicId, envV1);

  const envV2 = {
    EMAIL_ENCRYPTION_KEY: oldKey,
    EMAIL_ENCRYPTION_KEY_V2: newKey,
    EMAIL_ENCRYPTION_KEY_VERSION: "2"
  };
  const newRecord = await encryptEmail("new@example.test", publicId, envV2);

  assert.equal(oldRecord.keyVersion, 1);
  assert.equal(newRecord.keyVersion, 2);
  assert.equal(await decryptEmail({
    email_ciphertext: oldRecord.ciphertext,
    email_iv: oldRecord.iv,
    encryption_key_version: oldRecord.keyVersion
  }, publicId, envV2), "old@example.test");
  assert.equal(await decryptEmail({
    email_ciphertext: newRecord.ciphertext,
    email_iv: newRecord.iv,
    encryption_key_version: newRecord.keyVersion
  }, publicId, envV2), "new@example.test");
});

test("legacy rows without a key-version column remain readable as version 1", async () => {
  const env = makeEnv();
  const publicId = "legacy-topic-no-version";
  const encrypted = await encryptEmail("legacy@example.test", publicId, env);
  assert.equal(await decryptEmail({
    email_ciphertext: encrypted.ciphertext,
    email_iv: encrypted.iv
  }, publicId, env), "legacy@example.test");
});

test("AES-GCM rejects ciphertext tampering and topic substitution", async () => {
  const env = makeEnv();
  const publicId = "bound-topic-1234567890";
  const encrypted = await encryptEmail("private@example.test", publicId, env);
  const row = {
    email_ciphertext: encrypted.ciphertext,
    email_iv: encrypted.iv,
    encryption_key_version: encrypted.keyVersion
  };
  const altered = row.email_ciphertext.slice(0, -1) + (row.email_ciphertext.endsWith("A") ? "B" : "A");
  await assert.rejects(() => decryptEmail({ ...row, email_ciphertext: altered }, publicId, env));
  await assert.rejects(() => decryptEmail(row, "different-topic-1234567890", env));
});

test("unknown versions, missing version-2 key and malformed keys fail closed", async () => {
  const env = makeEnv();
  const encrypted = await encryptEmail("private@example.test", "some-topic-id", env);
  const row = {
    email_ciphertext: encrypted.ciphertext,
    email_iv: encrypted.iv,
    encryption_key_version: 3
  };
  await assert.rejects(() => decryptEmail(row, "some-topic-id", env), /VERSION_UNSUPPORTED/);
  await assert.rejects(() => decryptEmail({
    ...row, encryption_key_version: 2
  }, "some-topic-id", env), /KEY_V2_INVALID/);
  await assert.rejects(() => encryptEmail("x@example.test", "some-topic-id", {
    ...env, EMAIL_ENCRYPTION_KEY_VERSION: "2"
  }), /KEY_V2_INVALID/);
});
