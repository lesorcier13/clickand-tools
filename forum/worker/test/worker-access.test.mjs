import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const origin = "https://clickteam-preview.pages.dev";
const publicId = "AbCdEfGhIjKlMnOpQrStUvWx";

function makeDb() {
  const publicTopic = {
    id: 17,
    publicId,
    toolName: "Click&Search",
    category: "usage",
    title: "Test public data shape",
    question: "A public question with no private fields.",
    createdAt: 1798300000
  };
  return {
    prepare(sql) {
      return {
        bind() { return this; },
        async all() {
          if (sql.includes("FROM topics t WHERE t.status = 'published'")) {
            return { results: [{
              publicId,
              toolName: "Click&Search",
              category: "usage",
              title: "Test public data shape",
              createdAt: 1798300000,
              updatedAt: 1798300000,
              replyCount: 1
            }] };
          }
          if (sql.includes("FROM replies WHERE topic_id")) {
            return { results: [{ message: "A public reply.", createdAt: 1798300001 }] };
          }
          return { results: [] };
        },
        async first() {
          if (sql.includes("FROM topics WHERE public_id")) return publicTopic;
          return null;
        }
      };
    }
  };
}

function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (!headers.has("Origin")) headers.set("Origin", origin);
  return new Request("https://clickteam-forum-api-preview.lesorcier013.workers.dev/api" + path, {
    ...options,
    headers
  });
}

test("health endpoint returns safe headers and exact CORS origin", async () => {
  const response = await worker.fetch(request("/health"), { DB: makeDb(), CORS_ORIGIN: origin });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), origin);
  assert.equal(response.headers.get("access-control-allow-origin"), "*", false);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
});

test("unknown origins cannot use preflight or create public topics", async () => {
  const db = makeDb();
  const preflight = await worker.fetch(new Request("https://worker.example/api/topics", {
    method: "OPTIONS",
    headers: { Origin: "https://attacker.example" }
  }), { DB: db, CORS_ORIGIN: origin });
  assert.equal(preflight.status, 403);

  const mutation = await worker.fetch(new Request("https://worker.example/api/topics", {
    method: "POST",
    headers: { Origin: "https://attacker.example", "Content-Type": "application/json" },
    body: "{}"
  }), { DB: db, CORS_ORIGIN: origin });
  assert.equal(mutation.status, 403);
});

test("admin routes reject requests without a bearer session", async () => {
  const response = await worker.fetch(request("/admin/topics"), {
    DB: makeDb(),
    CORS_ORIGIN: origin
  });
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "unauthorized" });
});

test("public topic lists never include private contact fields", async () => {
  const response = await worker.fetch(request("/topics"), {
    DB: makeDb(),
    CORS_ORIGIN: origin
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.topics.length, 1);
  assert.deepEqual(Object.keys(body.topics[0]).sort(), [
    "category", "createdAt", "publicId", "replyCount", "title", "toolName", "updatedAt"
  ]);
  assert.equal(JSON.stringify(body).toLowerCase().includes("email"), false);
});

test("public topic details expose only the question and official replies", async () => {
  const response = await worker.fetch(request("/topics/" + publicId), {
    DB: makeDb(),
    CORS_ORIGIN: origin
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.topic.question, "A public question with no private fields.");
  assert.equal(body.replies[0].message, "A public reply.");
  assert.equal(JSON.stringify(body).toLowerCase().includes("email"), false);
  assert.equal(JSON.stringify(body).includes('"id"'), false);
});
