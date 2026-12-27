import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

function makeDb() {
  const batches = [];
  return {
    batches,
    prepare(sql) {
      return {
        sql,
        args: [],
        bind(...args) { this.args = args; return this; },
        async all() { return { results: [] }; },
        async first() { return null; },
        async run() { return { meta: { changes: 0 } }; }
      };
    },
    async batch(statements) {
      batches.push(statements.map(statement => ({
        sql: statement.sql,
        args: statement.args
      })));
      return { success: true };
    }
  };
}

test("scheduled cleanup expires private email contacts after 365 days without activity", async () => {
  const DB = makeDb();
  const pending = [];
  const now = Math.floor(Date.now() / 1000);
  const originalNow = Date.now;
  Date.now = () => now * 1000;
  try {
    worker.scheduled({}, { DB }, {
      waitUntil(promise) { pending.push(promise); }
    });
    await Promise.all(pending);
  } finally {
    Date.now = originalNow;
  }

  assert.equal(DB.batches.length, 1);
  const statements = DB.batches[0];
  const cutoff = now - 365 * 86400;
  const cancelJobs = statements.find(item =>
    item.sql.includes("DELETE FROM notification_jobs") &&
    item.sql.includes("new_reply_visitor")
  );
  const deleteContacts = statements.find(item =>
    item.sql.includes("DELETE FROM private_contacts") &&
    item.sql.includes("last_activity_at <= ?")
  );
  assert.ok(cancelJobs, "queued visitor notifications must be canceled before contact expiry");
  assert.ok(deleteContacts, "expired private contacts must be deleted");
  assert.equal(cancelJobs.args[0], cutoff);
  assert.equal(deleteContacts.args[0], cutoff);
});

test("scheduled cleanup does not expire contacts before their 365-day cutoff", async () => {
  const DB = makeDb();
  const pending = [];
  worker.scheduled({}, { DB }, {
    waitUntil(promise) { pending.push(promise); }
  });
  await Promise.all(pending);

  const statements = DB.batches[0];
  const deleteContacts = statements.find(item =>
    item.sql.includes("DELETE FROM private_contacts")
  );
  assert.ok(deleteContacts);
  assert.match(deleteContacts.sql, /last_activity_at <= \?/);
  assert.equal(deleteContacts.args[0], Math.floor(Date.now() / 1000) - 365 * 86400);
});
