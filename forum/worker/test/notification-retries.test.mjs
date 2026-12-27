import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

function makeDb(initialAttempts) {
  const updates = [];
  const db = {
    updates,
    prepare(sql) {
      return {
        sql,
        args: [],
        bind(...args) {
          this.args = args;
          return this;
        },
        async all() {
          if (sql.includes("FROM notification_jobs j JOIN topics t")) {
            return {
              results: [{
                id: 91,
                topic_id: 17,
                event_type: "new_question_admin",
                attempts: initialAttempts,
                publicId: "pending-notification-public-id",
                toolName: "Click&Search",
                category: "usage",
                title: "Test email retries",
                question: "Test the notification retry behavior."
              }]
            };
          }
          return { results: [] };
        },
        async run() {
          updates.push({ sql, args: this.args });
          if (sql.includes("UPDATE notification_jobs SET status = 'processing'")) {
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 1 } };
        }
      };
    },
    async batch() {
      return { success: true };
    }
  };
  return db;
}

async function scheduledOnce(env) {
  const pending = [];
  worker.scheduled({}, env, { waitUntil(promise) { pending.push(promise); } });
  await Promise.all(pending);
}

function envFor(DB) {
  return {
    DB,
    BREVO_API_KEY: "test-api-key-never-used-outside-this-test",
    ADMIN_NOTIFICATION_EMAIL: "admin@example.test",
    FROM_EMAIL: "sender@example.test",
    FROM_NAME: "Click&Team Preview",
    PUBLIC_SITE_URL: "https://clickteam-preview.pages.dev/"
  };
}

test("temporary Brevo failure releases a job for retry without logging message content", async () => {
  const DB = makeDb(0);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.equal(String(url), "https://api.brevo.com/v3/smtp/email");
    return new Response("provider unavailable", { status: 503 });
  };
  try {
    await scheduledOnce(envFor(DB));
  } finally {
    globalThis.fetch = originalFetch;
  }

  const retry = DB.updates.find(update =>
    update.sql.includes("UPDATE notification_jobs SET attempts = ?, status = ?, processing_at = NULL")
  );
  assert.ok(retry);
  assert.deepEqual(retry.args, [1, "pending", "BREVO_HTTP_503", 91]);
});

test("fifth failed delivery is marked failed and will not retry forever", async () => {
  const DB = makeDb(4);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("provider unavailable", { status: 503 });
  try {
    await scheduledOnce(envFor(DB));
  } finally {
    globalThis.fetch = originalFetch;
  }

  const terminal = DB.updates.find(update =>
    update.sql.includes("UPDATE notification_jobs SET attempts = ?, status = ?, processing_at = NULL")
  );
  assert.ok(terminal);
  assert.deepEqual(terminal.args, [5, "failed", "BREVO_HTTP_503", 91]);
});


test("missing administrator recipient is recorded with a precise safe error code", async () => {
  const DB = makeDb(0);
  const env = envFor(DB);
  delete env.ADMIN_NOTIFICATION_EMAIL;
  await scheduledOnce(env);

  const failure = DB.updates.find(update =>
    update.sql.includes("UPDATE notification_jobs SET attempts = ?, status = ?, processing_at = NULL")
  );
  assert.ok(failure);
  assert.deepEqual(failure.args, [1, "pending", "ADMIN_NOTIFICATION_EMAIL_MISSING", 91]);
});

test("network failures are classified without storing exception messages", async () => {
  const DB = makeDb(0);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new TypeError("private network detail must not be stored");
  };
  try {
    await scheduledOnce(envFor(DB));
  } finally {
    globalThis.fetch = originalFetch;
  }

  const failure = DB.updates.find(update =>
    update.sql.includes("UPDATE notification_jobs SET attempts = ?, status = ?, processing_at = NULL")
  );
  assert.ok(failure);
  assert.deepEqual(failure.args, [1, "pending", "NETWORK_ERROR", 91]);
});

test("a successful Brevo response with an unreadable body is not retried", async () => {
  const DB = makeDb(0);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("not-json", { status: 201 });
  try {
    await scheduledOnce(envFor(DB));
  } finally {
    globalThis.fetch = originalFetch;
  }

  const sent = DB.updates.find(update =>
    update.sql.includes("UPDATE notification_jobs SET status = 'sent'")
  );
  assert.ok(sent);
  assert.equal(sent.args[0], null);
  assert.equal(sent.args[2], 91);
  assert.equal(DB.updates.some(update =>
    update.sql.includes("UPDATE notification_jobs SET attempts = ?, status = ?, processing_at = NULL")
  ), false);
});
