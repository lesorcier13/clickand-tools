import test from "node:test";
import assert from "node:assert/strict";
import { createHash, pbkdf2Sync, randomBytes } from "node:crypto";
import worker from "../src/index.js";

const origin = "https://clickteam-preview.pages.dev";
const password = "Local test passphrase 2026!";

function makePasswordHash(value) {
  const salt = randomBytes(18);
  const iterations = 100000;
  const derived = pbkdf2Sync(value, salt, iterations, 32, "sha256");
  return "pbkdf2_sha256$" + iterations + "$" + salt.toString("base64url")
    + "$" + derived.toString("base64url");
}

function makeDb() {
  let session = null;
  let insertedSession = null;
  const db = {
    get session() { return session; },
    get insertedSession() { return insertedSession; },
    setSession(value) { session = value; },
    prepare(sql) {
      return {
        sql,
        args: [],
        bind(...args) {
          this.args = args;
          return this;
        },
        async first() {
          if (sql.includes("RETURNING hit_count")) return { hit_count: 1 };
          if (sql.includes("SELECT session_hash, expires_at FROM admin_sessions")) {
            const [hash, now] = this.args;
            return session && session.session_hash === hash && session.expires_at > now
              ? session : null;
          }
          return null;
        },
        async all() {
          if (sql.includes("FROM topics t WHERE")) return { results: [] };
          return { results: [] };
        },
        async run() {
          if (sql.includes("INSERT INTO admin_sessions")) {
            const [sessionHash, createdAt, expiresAt] = this.args;
            session = { session_hash: sessionHash, created_at: createdAt, expires_at: expiresAt };
            insertedSession = session;
            return { meta: { changes: 1 } };
          }
          if (sql.includes("DELETE FROM admin_sessions")) {
            if (session?.session_hash === this.args[0]) session = null;
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 1 } };
        }
      };
    }
  };
  return db;
}

function req(path, method = "GET", body, token) {
  const headers = { Origin: origin, Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token;
  return new Request("https://clickteam-forum-api-preview.lesorcier013.workers.dev/api" + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}

test("admin login stores only a session hash and bearer token is revocable", async () => {
  const DB = makeDb();
  const env = {
    DB,
    CORS_ORIGIN: origin,
    RATE_LIMIT_SECRET: "c".repeat(64),
    ADMIN_PASSWORD_HASH: makePasswordHash(password)
  };

  const login = await worker.fetch(req("/admin/session", "POST", { password }), env);
  assert.equal(login.status, 200);
  const loginBody = await login.json();
  assert.equal(loginBody.success, true);
  assert.match(loginBody.token, /^[A-Za-z0-9_-]{40,60}$/);
  assert.ok(DB.insertedSession);
  assert.equal(
    DB.insertedSession.session_hash,
    createHash("sha256").update(loginBody.token).digest("hex")
  );
  assert.equal(JSON.stringify(DB.insertedSession).includes(loginBody.token), false);
  assert.ok(loginBody.expiresAt - Math.floor(Date.now() / 1000) <= 8 * 60 * 60);

  const protectedResponse = await worker.fetch(req("/admin/topics?status=all", "GET", undefined, loginBody.token), env);
  assert.equal(protectedResponse.status, 200);

  const logout = await worker.fetch(req("/admin/session", "DELETE", undefined, loginBody.token), env);
  assert.equal(logout.status, 200);
  assert.equal(DB.session, null);

  const afterLogout = await worker.fetch(req("/admin/topics?status=all", "GET", undefined, loginBody.token), env);
  assert.equal(afterLogout.status, 401);
});

test("an expired administrator session is rejected", async () => {
  const DB = makeDb();
  const expiredToken = "A".repeat(43);
  const expiredHash = createHash("sha256").update(expiredToken).digest("hex");
  DB.setSession({
    session_hash: expiredHash,
    created_at: Math.floor(Date.now() / 1000) - 9 * 60 * 60,
    expires_at: Math.floor(Date.now() / 1000) - 1
  });
  const response = await worker.fetch(req("/admin/topics?status=all", "GET", undefined, expiredToken), {
    DB,
    CORS_ORIGIN: origin
  });
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "unauthorized" });
});

test("repeated administrator login attempts are rate limited", async () => {
  const DB = makeDb();
  const originalPrepare = DB.prepare.bind(DB);
  DB.prepare = sql => {
    const statement = originalPrepare(sql);
    if (sql.includes("RETURNING hit_count")) {
      statement.first = async () => ({ hit_count: 7 });
    }
    return statement;
  };
  const response = await worker.fetch(req("/admin/session", "POST", { password }), {
    DB,
    CORS_ORIGIN: origin,
    RATE_LIMIT_SECRET: "e".repeat(64),
    ADMIN_PASSWORD_HASH: makePasswordHash(password)
  });
  assert.equal(response.status, 429);
  assert.deepEqual(await response.json(), { error: "rate_limited" });
  assert.equal(DB.session, null);
});


test("a password shorter than the administrator minimum is rejected by the Worker", async () => {
  const DB = makeDb();
  const response = await worker.fetch(req("/admin/session", "POST", {
    password: "TooShort123!"
  }), {
    DB,
    CORS_ORIGIN: origin,
    RATE_LIMIT_SECRET: "f".repeat(64),
    ADMIN_PASSWORD_HASH: makePasswordHash(password)
  });
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "invalid_credentials" });
  assert.equal(DB.session, null);
});

test("wrong admin password never creates a session", async () => {
  const DB = makeDb();
  const env = {
    DB,
    CORS_ORIGIN: origin,
    RATE_LIMIT_SECRET: "d".repeat(64),
    ADMIN_PASSWORD_HASH: makePasswordHash(password)
  };
  const response = await worker.fetch(req("/admin/session", "POST", {
    password: "A different incorrect passphrase"
  }), env);
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "invalid_credentials" });
  assert.equal(DB.session, null);
});
