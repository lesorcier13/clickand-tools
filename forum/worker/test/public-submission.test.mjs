import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const origin = "https://clickteam-preview.pages.dev";
const visitorEmail = "visitor@example.test";

function makeDb() {
  const batches = [];
  const prepared = [];
  return {
    batches,
    prepared,
    prepare(sql) {
      const statement = {
        sql,
        args: [],
        bind(...args) {
          this.args = args;
          return this;
        },
        async first() {
          if (sql.includes("RETURNING hit_count")) return { hit_count: 1 };
          return null;
        },
        async run() {
          return { meta: { changes: 1 } };
        }
      };
      prepared.push(statement);
      return statement;
    },
    async batch(statements) {
      batches.push(statements);
      return { success: true };
    }
  };
}

function submission(overrides = {}) {
  return new Request("https://clickteam-forum-api-preview.lesorcier013.workers.dev/api/topics", {
    method: "POST",
    headers: {
      Origin: origin,
      "Content-Type": "application/json",
      "CF-Connecting-IP": "203.0.113.8"
    },
    body: JSON.stringify({
      toolName: "Click&Search",
      category: "usage",
      title: "Test consentement",
      question: "Vérification des règles de publication et de notification.",
      email: visitorEmail,
      emailNotificationConsent: true,
      publicConsent: true,
      website: "",
      turnstileToken: "test-turnstile-token",
      ...overrides
    })
  });
}

function environment(DB) {
  return {
    DB,
    CORS_ORIGIN: origin,
    PUBLIC_SITE_URL: "https://clickteam-preview.pages.dev/",
    RATE_LIMIT_SECRET: "a".repeat(64),
    EMAIL_ENCRYPTION_KEY: "b".repeat(64),
    EMAIL_ENCRYPTION_KEY_VERSION: "1",
    TURNSTILE_SECRET: "test-turnstile-secret"
  };
}

test("public question rate limit returns 429 before Turnstile or D1 write", async () => {
  const DB = makeDb();
  const originalPrepare = DB.prepare.bind(DB);
  DB.prepare = sql => {
    const statement = originalPrepare(sql);
    if (sql.includes("RETURNING hit_count")) {
      statement.first = async () => ({ hit_count: 5 });
    }
    return statement;
  };
  const response = await worker.fetch(submission(), environment(DB));
  assert.equal(response.status, 429);
  assert.deepEqual(await response.json(), { error: "rate_limited" });
  assert.equal(DB.batches.length, 0);
});

test("visitor email without notification consent is rejected before Turnstile or D1 write", async () => {
  const DB = makeDb();
  const response = await worker.fetch(submission({
    emailNotificationConsent: false
  }), environment(DB));

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "validation_failed" });
  assert.equal(DB.batches.length, 0);
});

test("public question is rejected when explicit publication consent is missing", async () => {
  const DB = makeDb();
  const response = await worker.fetch(submission({
    publicConsent: false,
    email: "",
    emailNotificationConsent: false
  }), environment(DB));

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "validation_failed" });
  assert.equal(DB.batches.length, 0);
});

test("honeypot and missing Turnstile token reject the public submission", async () => {
  const DB = makeDb();
  const originalFetch = globalThis.fetch;
  let fetchCalled = false;
  globalThis.fetch = async () => {
    fetchCalled = true;
    return new Response(JSON.stringify({
      success: true,
      hostname: "clickteam-preview.pages.dev",
      action: "forum_question"
    }), { status: 200 });
  };
  try {
    const honeypot = await worker.fetch(submission({ website: "filled-by-bot" }), environment(DB));
    assert.equal(honeypot.status, 400);
    assert.equal(fetchCalled, false);

    const missingToken = await worker.fetch(submission({ turnstileToken: "" }), environment(DB));
    assert.equal(missingToken.status, 400);
    assert.equal(fetchCalled, false);
    assert.equal(DB.batches.length, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Turnstile success for an unapproved hostname is rejected", async () => {
  const DB = makeDb();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    success: true,
    hostname: "attacker.example",
    action: "forum_question"
  }), { status: 200 });
  try {
    const response = await worker.fetch(submission(), environment(DB));
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: "anti_spam_check_failed" });
    assert.equal(DB.batches.length, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("valid submission verifies Turnstile, encrypts the visitor email and returns no private address", async () => {
  const DB = makeDb();
  const originalFetch = globalThis.fetch;
  let siteVerifyCalled = false;
  globalThis.fetch = async (url, options) => {
    assert.equal(String(url), "https://challenges.cloudflare.com/turnstile/v0/siteverify");
    const fields = new URLSearchParams(options.body);
    assert.equal(fields.get("secret"), "test-turnstile-secret");
    assert.equal(fields.get("response"), "test-turnstile-token");
    siteVerifyCalled = true;
    return new Response(JSON.stringify({
      success: true,
      hostname: "clickteam-preview.pages.dev",
      action: "forum_question"
    }), { status: 200, headers: { "content-type": "application/json" } });
  };

  try {
    const response = await worker.fetch(submission(), environment(DB));
    assert.equal(response.status, 201);
    assert.equal(siteVerifyCalled, true);
    assert.equal(DB.batches.length, 1);
    const body = await response.json();
    assert.equal(body.success, true);
    assert.equal(JSON.stringify(body).includes(visitorEmail), false);
    assert.equal(body.topic.author, "Visiteur");

    const statements = DB.batches[0];
    const contactInsert = statements.find(s => s.sql.includes("INSERT INTO private_contacts"));
    assert.ok(contactInsert);
    assert.equal(contactInsert.args[2], 1, "new private contact should use key version 1");
    assert.equal(contactInsert.args[3], contactInsert.args[4],
      "new private contact should initialize last_activity_at to its creation timestamp");
    assert.ok(contactInsert.sql.includes("last_activity_at"));
    assert.equal(contactInsert.args.includes(visitorEmail), false);
    assert.notEqual(contactInsert.args[0], visitorEmail);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
