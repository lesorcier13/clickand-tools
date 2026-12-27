import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import worker from "../src/index.js";

const origin = "https://clickteam-preview.pages.dev";
const publicId = "public-topic-id-123456";
const token = "A".repeat(43);

function makeDb() {
  const batches = [];
  return {
    batches,
    prepare(sql) {
      return {
        sql,
        args: [],
        bind(...args) { this.args = args; return this; },
        async first() {
          if (sql.includes("FROM admin_sessions")) {
            return { session_hash: createHash("sha256").update(token).digest("hex"),
              expires_at: Math.floor(Date.now() / 1000) + 3600 };
          }
          if (sql.includes("FROM topics WHERE public_id")) {
            return { id: 42 };
          }
          return null;
        }
      };
    },
    async batch(statements) {
      batches.push(statements.map(statement => ({ sql: statement.sql, args: statement.args })));
      return { success: true };
    }
  };
}

function request(path, method = "DELETE", bearer = token) {
  const headers = { Origin: origin };
  if (bearer) headers.Authorization = "Bearer " + bearer;
  return new Request("https://clickteam-forum-api-preview.lesorcier013.workers.dev/api" + path,
    { method, headers });
}

test("private contact deletion requires an administrator session", async () => {
  const DB = makeDb();
  const response = await worker.fetch(request("/admin/topics/" + publicId + "/private-contact", "DELETE", null), {
    DB, CORS_ORIGIN: origin
  });
  assert.equal(response.status, 401);
  assert.equal(DB.batches.length, 0);
});

test("administrator can erase a private contact and cancel queued visitor notifications", async () => {
  const DB = makeDb();
  const response = await worker.fetch(request("/admin/topics/" + publicId + "/private-contact"), {
    DB, CORS_ORIGIN: origin
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { success: true });
  assert.equal(DB.batches.length, 1);
  assert.equal(DB.batches[0].length, 2);
  assert.match(DB.batches[0][0].sql, /DELETE FROM notification_jobs/);
  assert.match(DB.batches[0][0].sql, /event_type = 'new_reply_visitor'/);
  assert.match(DB.batches[0][0].sql, /status IN \('pending', 'processing'\)/);
  assert.deepEqual(DB.batches[0][0].args, [42]);
  assert.match(DB.batches[0][1].sql, /DELETE FROM private_contacts/);
  assert.deepEqual(DB.batches[0][1].args, [42]);
  assert.equal(JSON.stringify(await response.clone().json()).includes("email"), false);
});

test("private contact deletion returns not found for an unknown topic", async () => {
  const DB = makeDb();
  const originalPrepare = DB.prepare.bind(DB);
  DB.prepare = sql => {
    const statement = originalPrepare(sql);
    if (sql.includes("FROM topics WHERE public_id")) statement.first = async () => null;
    return statement;
  };
  const response = await worker.fetch(request("/admin/topics/" + publicId + "/private-contact"), {
    DB, CORS_ORIGIN: origin
  });
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "not_found" });
  assert.equal(DB.batches.length, 0);
});
