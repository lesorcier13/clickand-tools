import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

function makeDb(failAt) {
  const calls = [];
  return {
    calls,
    prepare(sql) {
      return {
        sql,
        bind() { return this; },
        async all() {
          if (sql.includes("FROM notification_jobs j JOIN topics t")) {
            calls.push("notifications");
            if (failAt === "notifications") throw new Error("private notification detail");
          }
          if (sql.includes("SELECT p.topic_id AS topicId")) {
            calls.push("rotation");
            if (failAt === "rotation") throw new Error("private rotation detail");
          }
          return { results: [] };
        },
        async first() { return null; },
        async run() { return { meta: { changes: 0 } }; }
      };
    },
    async batch() {
      calls.push("cleanup");
      if (failAt === "cleanup") throw new Error("private cleanup detail");
      return { success: true };
    }
  };
}

async function runScheduled(env) {
  const pending = [];
  worker.scheduled({}, env, { waitUntil(promise) { pending.push(promise); } });
  await Promise.all(pending);
}

function envFor(DB, version = "1") {
  return {
    DB,
    BREVO_API_KEY: "test-api-key",
    ADMIN_NOTIFICATION_EMAIL: "admin@example.test",
    FROM_EMAIL: "sender@example.test",
    EMAIL_ENCRYPTION_KEY_VERSION: version,
    EMAIL_ENCRYPTION_KEY: "a".repeat(64),
    EMAIL_ENCRYPTION_KEY_V2: "b".repeat(64)
  };
}

test("notification query failure does not prevent scheduled cleanup", async () => {
  const DB = makeDb("notifications");
  await runScheduled(envFor(DB));
  assert.deepEqual(DB.calls, ["notifications", "cleanup"]);
});

test("cleanup failure does not prevent scheduled email-key rotation", async () => {
  const DB = makeDb("cleanup");
  await runScheduled(envFor(DB, "2"));
  assert.deepEqual(DB.calls, ["notifications", "cleanup", "rotation"]);
});

test("email-key rotation query failure is contained by the scheduled task boundary", async () => {
  const DB = makeDb("rotation");
  await runScheduled(envFor(DB, "2"));
  assert.deepEqual(DB.calls, ["notifications", "cleanup", "rotation"]);
});
