import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { encryptEmail, decryptEmail } from "../src/email-crypto.js";
import worker from "../src/index.js";

function key() {
  return randomBytes(32).toString("hex");
}

function makeDatabase(oldRecord, publicId) {
  const updates = [];
  let rotationSelects = 0;
  return {
    updates,
    get rotationSelects() { return rotationSelects; },
    prepare(sql) {
      const statement = {
        sql,
        args: [],
        bind(...args) {
          this.args = args;
          return this;
        },
        async all() {
          if (sql.includes("SELECT p.topic_id AS topicId")) {
            rotationSelects += 1;
            return {
              results: [{
                topicId: 41,
                emailCiphertext: oldRecord.ciphertext,
                emailIv: oldRecord.iv,
                keyVersion: oldRecord.keyVersion,
                publicId
              }]
            };
          }
          return { results: [] };
        },
        async first() {
          return null;
        },
        async run() {
          if (sql.includes("UPDATE private_contacts SET email_ciphertext")) {
            updates.push({ sql, args: this.args });
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        }
      };
      return statement;
    },
    async batch() {
      return { success: true };
    }
  };
}

async function runScheduled(env) {
  const pending = [];
  worker.scheduled({}, env, { waitUntil(promise) { pending.push(promise); } });
  await Promise.all(pending);
}

test("scheduled rotation re-encrypts a version 1 contact with key version 2", async () => {
  const keyV1 = key();
  const keyV2 = key();
  const publicId = "rotation-topic-public-id-0001";
  const oldRecord = await encryptEmail("visitor@example.test", publicId, {
    EMAIL_ENCRYPTION_KEY: keyV1,
    EMAIL_ENCRYPTION_KEY_VERSION: "1"
  });
  const DB = makeDatabase(oldRecord, publicId);
  const env = {
    DB,
    EMAIL_ENCRYPTION_KEY: keyV1,
    EMAIL_ENCRYPTION_KEY_V2: keyV2,
    EMAIL_ENCRYPTION_KEY_VERSION: "2"
  };

  await runScheduled(env);

  assert.equal(DB.rotationSelects, 1);
  assert.equal(DB.updates.length, 1);
  const [ciphertext, iv, version, topicId, previousVersion] = DB.updates[0].args;
  assert.equal(version, 2);
  assert.equal(topicId, 41);
  assert.equal(previousVersion, 1);
  assert.equal(await decryptEmail({
    email_ciphertext: ciphertext,
    email_iv: iv,
    encryption_key_version: version
  }, publicId, env), "visitor@example.test");
});

test("scheduled rotation does not rewrite records when version 1 remains active", async () => {
  const keyV1 = key();
  const publicId = "rotation-topic-public-id-0002";
  const oldRecord = await encryptEmail("visitor@example.test", publicId, {
    EMAIL_ENCRYPTION_KEY: keyV1,
    EMAIL_ENCRYPTION_KEY_VERSION: "1"
  });
  const DB = makeDatabase(oldRecord, publicId);

  await runScheduled({
    DB,
    EMAIL_ENCRYPTION_KEY: keyV1,
    EMAIL_ENCRYPTION_KEY_VERSION: "1"
  });

  assert.equal(DB.rotationSelects, 0);
  assert.equal(DB.updates.length, 0);
});
