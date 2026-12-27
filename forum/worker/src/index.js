import { encryptEmail, decryptEmail, activeEmailKeyVersion } from "./email-crypto.js";

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer"
};
const SESSION_SECONDS = 8 * 60 * 60;
const PUBLIC_WINDOW_SECONDS = 10 * 60;
const LOGIN_WINDOW_SECONDS = 15 * 60;
const MAX_PENDING_EMAILS = 10;
const MAX_EMAIL_KEY_ROTATIONS_PER_RUN = 10;

export default {
  async fetch(request, env, ctx) {
    try {
      return await handleRequest(request, env);
    } catch (error) {
      // Do not log request content, tokens, e-mail addresses, or raw exception messages.
      console.error("forum_worker_error", error instanceof Error ? error.name : "UnknownError");
      return respond(request, env, { error: "service_unavailable" }, 503);
    }
  },
  async scheduled(_controller, env, ctx) {
    // Keep scheduled work ordered, but isolate failures so one maintenance task
    // cannot prevent the remaining tasks from running.
    ctx.waitUntil((async () => {
      await runScheduledTask("notifications", () => processPendingNotifications(env));
      await runScheduledTask("cleanup", () => cleanExpiredRecords(env));
      await runScheduledTask("email_key_rotation", () => rotateOldEmailKeys(env));
    })());
  }
};

async function runScheduledTask(taskName, task) {
  try {
    await task();
  } catch (error) {
    // Record only the task and exception class; never log request or contact data.
    console.error(
      "forum_scheduled_task_failure",
      taskName,
      error instanceof Error ? error.name : "UnknownError"
    );
  }
}

async function handleRequest(request, env) {
  const origin = request.headers.get("Origin");
  if (request.method === "OPTIONS") {
    if (!origin || origin !== env.CORS_ORIGIN) {
      return new Response(null, { status: 403, headers: securityHeaders() });
    }
    return new Response(null, {
      status: 204,
      headers: {
        ...securityHeaders(),
        "access-control-allow-origin": env.CORS_ORIGIN,
        "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
        "access-control-allow-headers": "Content-Type, Authorization",
        "access-control-max-age": "600",
        "vary": "Origin"
      }
    });
  }
  if (!env.DB) return respond(request, env, { error: "database_not_configured" }, 503);

  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api(?=\/|$)/, "") || "/";
  if (origin && env.CORS_ORIGIN && origin !== env.CORS_ORIGIN) {
    return respond(request, env, { error: "origin_not_allowed" }, 403);
  }
  if (request.method === "GET" && path === "/health") {
    return respond(request, env, { status: "ok", service: "clickteam-forum-api" }, 200);
  }
  if (request.method === "GET" && path === "/topics") {
    return listPublicTopics(request, env, url);
  }
  const publicMatch = path.match(/^\/topics\/([A-Za-z0-9_-]{16,80})$/);
  if (request.method === "GET" && publicMatch) {
    return getPublicTopic(request, env, publicMatch[1]);
  }
  if (request.method === "POST" && path === "/topics") {
    if (!isAllowedMutationOrigin(request, env)) {
      return respond(request, env, { error: "origin_not_allowed" }, 403);
    }
    return createPublicTopic(request, env);
  }
  if (request.method === "POST" && path === "/admin/session") {
    if (!isAllowedMutationOrigin(request, env)) {
      return respond(request, env, { error: "origin_not_allowed" }, 403);
    }
    return createAdminSession(request, env);
  }

  if (path.startsWith("/admin/")) {
    const session = await requireAdminSession(request, env);
    if (!session) return respond(request, env, { error: "unauthorized" }, 401);

    if (request.method === "DELETE" && path === "/admin/session") {
      await env.DB.prepare("DELETE FROM admin_sessions WHERE session_hash = ?")
        .bind(session.sessionHash).run();
      return respond(request, env, { success: true }, 200);
    }
    if (request.method === "GET" && path === "/admin/topics") {
      return listAdminTopics(request, env, url);
    }
    const topicMatch = path.match(/^\/admin\/topics\/([A-Za-z0-9_-]{16,80})$/);
    if (request.method === "GET" && topicMatch) {
      return getAdminTopic(request, env, topicMatch[1]);
    }
    const privateContactMatch = path.match(/^\/admin\/topics\/([A-Za-z0-9_-]{16,80})\/private-contact$/);
    if (request.method === "DELETE" && privateContactMatch) {
      return deletePrivateContact(request, env, privateContactMatch[1]);
    }
    const replyMatch = path.match(/^\/admin\/topics\/([A-Za-z0-9_-]{16,80})\/replies$/);
    if (request.method === "POST" && replyMatch) {
      return createAdminReply(request, env, replyMatch[1]);
    }
    if (request.method === "PATCH" && topicMatch) {
      return updateTopicStatus(request, env, topicMatch[1]);
    }
    if (request.method === "DELETE" && topicMatch) {
      return deleteTopic(request, env, topicMatch[1]);
    }
  }
  return respond(request, env, { error: "not_found" }, 404);
}

function securityHeaders() {
  return {
    ...JSON_HEADERS,
    "x-frame-options": "DENY",
    "permissions-policy": "camera=(), microphone=(), geolocation=()"
  };
}
function respond(request, env, data, status) {
  const headers = securityHeaders();
  const origin = request.headers.get("Origin");
  if (origin && env.CORS_ORIGIN && origin === env.CORS_ORIGIN) {
    headers["access-control-allow-origin"] = env.CORS_ORIGIN;
    headers["vary"] = "Origin";
  }
  return new Response(JSON.stringify(data), { status: status || 200, headers });
}
function isAllowedMutationOrigin(request, env) {
  return Boolean(env.CORS_ORIGIN && request.headers.get("Origin") === env.CORS_ORIGIN);
}
async function readJson(request) {
  const contentType = request.headers.get("Content-Type") || "";
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (!contentType.toLowerCase().includes("application/json") || contentLength > 20000) return null;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 20000) return null;
    const body = JSON.parse(raw);
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}
function cleanText(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}
function validEmail(value) {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
function base64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function fromBase64Url(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}
function randomToken(size) {
  const bytes = new Uint8Array(size || 32);
  crypto.getRandomValues(bytes);
  return base64Url(bytes);
}
async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}
async function hmacHex(secret, value) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return [...new Uint8Array(signature)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}
function constantTimeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
async function fingerprint(request, env) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!env.RATE_LIMIT_SECRET) throw new Error("RATE_LIMIT_SECRET_MISSING");
  return hmacHex(env.RATE_LIMIT_SECRET, ip);
}
async function rateAllowed(request, env, action, limit, windowSeconds) {
  const id = await fingerprint(request, env);
  const now = Math.floor(Date.now() / 1000);
  const start = Math.floor(now / windowSeconds) * windowSeconds;
  const row = await env.DB.prepare(
    "INSERT INTO rate_limits (bucket_key, window_start, hit_count, expires_at) VALUES (?, ?, 1, ?) " +
    "ON CONFLICT(bucket_key) DO UPDATE SET " +
    "hit_count = CASE WHEN rate_limits.window_start = excluded.window_start THEN rate_limits.hit_count + 1 ELSE 1 END, " +
    "window_start = excluded.window_start, expires_at = excluded.expires_at RETURNING hit_count"
  ).bind(action + ":" + id, start, start + windowSeconds * 2).first();
  return Number(row && row.hit_count || 0) <= limit;
}

async function verifyTurnstile(token, request, env, action) {
  if (!env.TURNSTILE_SECRET || !token || token.length > 2048) return false;
  const form = new URLSearchParams();
  form.set("secret", env.TURNSTILE_SECRET);
  form.set("response", token);
  const ip = request.headers.get("CF-Connecting-IP");
  if (ip) form.set("remoteip", ip);
  form.set("idempotency_key", crypto.randomUUID());
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: form.toString()
    });
    if (!response.ok) return false;
    const result = await response.json();
    const expectedHost = new URL(env.CORS_ORIGIN).hostname;
    return result.success === true && result.hostname === expectedHost
      && result.action === action;
  } catch {
    return false;
  }
}



async function createPublicTopic(request, env) {
  if (!await rateAllowed(request, env, "new-topic", 4, PUBLIC_WINDOW_SECONDS)) {
    return respond(request, env, { error: "rate_limited" }, 429);
  }
  const body = await readJson(request);
  if (!body) return respond(request, env, { error: "invalid_request" }, 400);
  if (cleanText(body.website, 200)) return respond(request, env, { error: "invalid_request" }, 400);

  const toolName = cleanText(body.toolName, 80);
  const category = cleanText(body.category, 40);
  const title = cleanText(body.title, 160);
  const question = cleanText(body.question, 12000);
  const email = cleanText(body.email, 254).toLowerCase();
  const emailConsent = body.emailNotificationConsent === true;
  const publicConsent = body.publicConsent === true;
  const token = cleanText(body.turnstileToken, 2048);
  const categories = ["installation", "usage", "compatibility", "license", "other"];
  if (!toolName || !categories.includes(category) || title.length < 5
      || question.length < 10 || !publicConsent || (email && !validEmail(email))
      || (email && !emailConsent) || (!email && emailConsent)) {
    return respond(request, env, { error: "validation_failed" }, 400);
  }
  if (!await verifyTurnstile(token, request, env, "forum_question")) {
    return respond(request, env, { error: "anti_spam_check_failed" }, 400);
  }

  const publicId = randomToken(18);
  const now = Math.floor(Date.now() / 1000);
  const batch = [env.DB.prepare(
    "INSERT INTO topics (public_id, tool_name, category, title, question_text, status, created_at, updated_at) " +
    "VALUES (?, ?, ?, ?, ?, 'published', ?, ?)"
  ).bind(publicId, toolName, category, title, question, now, now)];

  if (email) {
    const encrypted = await encryptEmail(email, publicId, env);
    batch.push(env.DB.prepare(
      "INSERT INTO private_contacts (topic_id, email_ciphertext, email_iv, encryption_key_version, notification_consent, created_at, last_activity_at) " +
      "SELECT id, ?, ?, ?, 1, ?, ? FROM topics WHERE public_id = ?"
    ).bind(encrypted.ciphertext, encrypted.iv, encrypted.keyVersion, now, now, publicId));
  }
  batch.push(env.DB.prepare(
    "INSERT INTO notification_jobs (topic_id, event_type, status, created_at) " +
    "SELECT id, 'new_question_admin', 'pending', ? FROM topics WHERE public_id = ?"
  ).bind(now, publicId));
  await env.DB.batch(batch);

  return respond(request, env, {
    success: true,
    topic: { publicId, author: "Visiteur", title, toolName, createdAt: now,
      url: publicTopicUrl(publicId, env) }
  }, 201);
}
function publicTopicUrl(publicId, env) {
  const base = env.PUBLIC_SITE_URL || "https://lesorcier13.github.io/clickand-tools/";
  const url = new URL("forum/questions.html", base.endsWith("/") ? base : base + "/");
  url.searchParams.set("topic", publicId);
  return url.toString();
}
async function listPublicTopics(request, env, url) {
  const page = Math.max(1, Math.min(1000, parseInt(url.searchParams.get("page") || "1", 10) || 1));
  const result = await env.DB.prepare(
    "SELECT t.public_id AS publicId, t.tool_name AS toolName, t.category, t.title, " +
    "t.created_at AS createdAt, t.updated_at AS updatedAt, " +
    "(SELECT COUNT(*) FROM replies r WHERE r.topic_id = t.id) AS replyCount " +
    "FROM topics t WHERE t.status = 'published' ORDER BY t.created_at DESC LIMIT 30 OFFSET ?"
  ).bind((page - 1) * 30).all();
  return respond(request, env, { topics: result.results || [], page, pageSize: 30 }, 200);
}
async function getPublicTopic(request, env, publicId) {
  const topic = await env.DB.prepare(
    "SELECT id, public_id AS publicId, tool_name AS toolName, category, title, question_text AS question, created_at AS createdAt " +
    "FROM topics WHERE public_id = ? AND status = 'published'"
  ).bind(publicId).first();
  if (!topic) return respond(request, env, { error: "not_found" }, 404);
  const result = await env.DB.prepare(
    "SELECT message_text AS message, created_at AS createdAt FROM replies WHERE topic_id = ? ORDER BY created_at ASC"
  ).bind(topic.id).all();
  return respond(request, env, {
    topic: { publicId: topic.publicId, toolName: topic.toolName, category: topic.category, title: topic.title,
      question: topic.question, author: "Visiteur", createdAt: topic.createdAt },
    replies: (result.results || []).map(row => ({
      author: "Click&Team", message: row.message, createdAt: row.createdAt
    }))
  }, 200);
}

async function createAdminSession(request, env) {
  if (!await rateAllowed(request, env, "admin-login", 6, LOGIN_WINDOW_SECONDS)) {
    return respond(request, env, { error: "rate_limited" }, 429);
  }
  const body = await readJson(request);
  if (!body || typeof body.password !== "string" || body.password.length < 14 || body.password.length > 512) {
    return respond(request, env, { error: "invalid_credentials" }, 401);
  }
  if (!env.ADMIN_PASSWORD_HASH || !await verifyPassword(body.password, env.ADMIN_PASSWORD_HASH)) {
    return respond(request, env, { error: "invalid_credentials" }, 401);
  }
  const token = randomToken(32);
  const sessionHash = await sha256Hex(token);
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + SESSION_SECONDS;
  await env.DB.prepare(
    "INSERT INTO admin_sessions (session_hash, created_at, expires_at) VALUES (?, ?, ?)"
  ).bind(sessionHash, now, expiresAt).run();
  return respond(request, env, { success: true, token, expiresAt }, 200);
}
async function verifyPassword(password, encodedHash) {
  // Format: pbkdf2_sha256$100000$base64url-salt$base64url-derived-key
  const parts = encodedHash.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2_sha256") return false;
  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations !== 100000) return false;

  let salt;
  let expected;
  try {
    salt = fromBase64Url(parts[2]);
    expected = fromBase64Url(parts[3]);
  } catch {
    return false;
  }
  if (salt.length < 16 || expected.length !== 32) return false;

  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password),
    { name: "PBKDF2" }, false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" }, material, 256);
  return constantTimeEqual(base64Url(new Uint8Array(bits)), parts[3]);
}
async function requireAdminSession(request, env) {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (token.length < 32 || token.length > 128) return null;
  const hash = await sha256Hex(token);
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare(
    "SELECT session_hash, expires_at FROM admin_sessions WHERE session_hash = ? AND expires_at > ?"
  ).bind(hash, now).first();
  return row ? { sessionHash: hash, expiresAt: row.expires_at } : null;
}

async function listAdminTopics(request, env, url) {
  const status = url.searchParams.get("status") || "all";
  let statusClause = "t.status IN ('published', 'hidden')";
  if (status === "unanswered") {
    statusClause = "t.status = 'published' AND NOT EXISTS (SELECT 1 FROM replies r WHERE r.topic_id = t.id)";
  } else if (status === "hidden") {
    statusClause = "t.status = 'hidden'";
  }
  const result = await env.DB.prepare(
    "SELECT t.public_id AS publicId, t.tool_name AS toolName, t.category, t.title, " +
    "t.status, t.created_at AS createdAt, t.updated_at AS updatedAt, " +
    "(SELECT COUNT(*) FROM replies r WHERE r.topic_id = t.id) AS replyCount, " +
    "EXISTS (SELECT 1 FROM private_contacts p WHERE p.topic_id = t.id AND p.notification_consent = 1) AS notificationEnabled " +
    "FROM topics t WHERE " + statusClause + " " +
    "ORDER BY t.created_at DESC LIMIT 100"
  ).all();
  return respond(request, env, { topics: result.results || [] }, 200);
}
async function getAdminTopic(request, env, publicId) {
  const topic = await env.DB.prepare(
    "SELECT id, public_id AS publicId, tool_name AS toolName, category, title, question_text AS question, " +
    "status, created_at AS createdAt FROM topics WHERE public_id = ?"
  ).bind(publicId).first();
  if (!topic || topic.status === "deleted") return respond(request, env, { error: "not_found" }, 404);
  const pair = await Promise.all([
    env.DB.prepare(
      "SELECT id, message_text AS message, created_at AS createdAt FROM replies WHERE topic_id = ? ORDER BY created_at ASC"
    ).bind(topic.id).all(),
    env.DB.prepare(
      "SELECT 1 AS present, notification_consent AS enabled FROM private_contacts WHERE topic_id = ?"
    ).bind(topic.id).first()
  ]);
  return respond(request, env, {
    topic: { publicId: topic.publicId, toolName: topic.toolName, category: topic.category, title: topic.title,
      question: topic.question, status: topic.status, author: "Visiteur",
      createdAt: topic.createdAt, notificationEnabled: Boolean(pair[1] && pair[1].enabled),
      privateContactExists: Boolean(pair[1]) },
    replies: (pair[0].results || []).map(row => ({
      id: row.id, author: "Click&Team", message: row.message, createdAt: row.createdAt
    }))
  }, 200);
}
async function createAdminReply(request, env, publicId) {
  const body = await readJson(request);
  const message = cleanText(body && body.message, 12000);
  if (!message) return respond(request, env, { error: "validation_failed" }, 400);
  const topic = await env.DB.prepare(
    "SELECT id FROM topics WHERE public_id = ? AND status = 'published'"
  ).bind(publicId).first();
  if (!topic) return respond(request, env, { error: "not_found" }, 404);
  const now = Math.floor(Date.now() / 1000);
  const inserted = await env.DB.prepare(
    "INSERT INTO replies (topic_id, author_type, message_text, created_at) " +
    "VALUES (?, 'clickteam', ?, ?) RETURNING id"
  ).bind(topic.id, message, now).first();
  await env.DB.prepare(
    "INSERT INTO notification_jobs (topic_id, reply_id, event_type, status, created_at) " +
    "SELECT ?, ?, 'new_reply_visitor', 'pending', ? WHERE EXISTS " +
    "(SELECT 1 FROM private_contacts WHERE topic_id = ? AND notification_consent = 1)"
  ).bind(topic.id, inserted.id, now, topic.id).run();
  await env.DB.batch([
    env.DB.prepare("UPDATE topics SET updated_at = ? WHERE id = ?").bind(now, topic.id),
    env.DB.prepare("UPDATE private_contacts SET last_activity_at = ? WHERE topic_id = ?").bind(now, topic.id)
  ]);
  return respond(request, env, {
    success: true, reply: { author: "Click&Team", message, createdAt: now }
  }, 201);
}
async function updateTopicStatus(request, env, publicId) {
  const body = await readJson(request);
  const status = body && body.status;
  if (!["published", "hidden"].includes(status)) {
    return respond(request, env, { error: "invalid_status" }, 400);
  }
  const result = await env.DB.prepare(
    "UPDATE topics SET status = ?, updated_at = ? WHERE public_id = ? AND status != 'deleted'"
  ).bind(status, Math.floor(Date.now() / 1000), publicId).run();
  if (!result.meta || !result.meta.changes) return respond(request, env, { error: "not_found" }, 404);
  return respond(request, env, { success: true }, 200);
}
async function deleteTopic(request, env, publicId) {
  const result = await env.DB.prepare("DELETE FROM topics WHERE public_id = ?").bind(publicId).run();
  if (!result.meta || !result.meta.changes) return respond(request, env, { error: "not_found" }, 404);
  return respond(request, env, { success: true }, 200);
}

async function deletePrivateContact(request, env, publicId) {
  const topic = await env.DB.prepare(
    "SELECT id FROM topics WHERE public_id = ? AND status != 'deleted'"
  ).bind(publicId).first();
  if (!topic) return respond(request, env, { error: "not_found" }, 404);

  // Remove queued visitor notifications before deleting the encrypted destination.
  // An email already accepted by Brevo cannot be recalled.
  await env.DB.batch([
    env.DB.prepare(
      "DELETE FROM notification_jobs WHERE topic_id = ? AND event_type = 'new_reply_visitor' " +
      "AND status IN ('pending', 'processing')"
    ).bind(topic.id),
    env.DB.prepare("DELETE FROM private_contacts WHERE topic_id = ?").bind(topic.id)
  ]);
  return respond(request, env, { success: true }, 200);
}

function notificationErrorCode(error) {
  if (!(error instanceof Error)) return "NOTIFICATION_INTERNAL_ERROR";
  const message = error.message || "";
  if (message === "ADMIN_NOTIFICATION_EMAIL_MISSING") return message;
  if (/^BREVO_HTTP_[45][0-9]{2}$/.test(message)) return message;
  if (/^EMAIL_ENCRYPTION_KEY_V[12]_INVALID$/.test(message)) return message;
  if (message === "EMAIL_ENCRYPTION_KEY_VERSION_UNSUPPORTED"
      || message === "EMAIL_CIPHERTEXT_INVALID") return message;
  if (error instanceof TypeError) return "NETWORK_ERROR";
  if (error instanceof SyntaxError) return "BREVO_INVALID_RESPONSE";
  return "NOTIFICATION_INTERNAL_ERROR";
}

async function processPendingNotifications(env) {
  if (!env.DB) return;
  if (!env.BREVO_API_KEY || !env.FROM_EMAIL) {
    console.error("forum_notification_configuration_error",
      !env.BREVO_API_KEY ? "BREVO_API_KEY_MISSING" : "FROM_EMAIL_MISSING");
    return;
  }
  const now = Math.floor(Date.now() / 1000);
  const staleBefore = now - 15 * 60;
  const result = await env.DB.prepare(
    "SELECT j.id, j.topic_id, j.event_type, j.attempts, t.public_id AS publicId, " +
    "t.tool_name AS toolName, t.category, t.title, t.question_text AS question, r.message_text AS replyMessage " +
    "FROM notification_jobs j JOIN topics t ON t.id = j.topic_id " +
    "LEFT JOIN replies r ON r.id = j.reply_id " +
    "WHERE (j.status = 'pending' OR (j.status = 'processing' AND COALESCE(j.processing_at, 0) < ?)) " +
    "AND j.attempts < 5 ORDER BY j.created_at ASC LIMIT ?"
  ).bind(staleBefore, MAX_PENDING_EMAILS).all();

  for (const job of result.results || []) {
    // Atomically claim this job so two scheduled runs cannot send it at the same time.
    const claimed = await env.DB.prepare(
      "UPDATE notification_jobs SET status = 'processing', attempts = attempts + 1, processing_at = ? " +
      "WHERE id = ? AND attempts < 5 AND " +
      "(status = 'pending' OR (status = 'processing' AND COALESCE(processing_at, 0) < ?))"
    ).bind(now, job.id, staleBefore).run();
    if (!claimed.meta || claimed.meta.changes !== 1) continue;

    const attemptNumber = Number(job.attempts || 0) + 1;
    try {
      const link = publicTopicUrl(job.publicId, env);
      let recipient;
      let subject;
      let textBody;
      let htmlBody;
      if (job.event_type === "new_question_admin") {
        recipient = env.ADMIN_NOTIFICATION_EMAIL;
        if (!recipient) throw new Error("ADMIN_NOTIFICATION_EMAIL_MISSING");
        subject = "Nouvelle question sur Click&Team";
        textBody = "Une nouvelle question a été publiée.\n\nOutil : " + job.toolName +
          "\nCatégorie : " + job.category + "\nSujet : " + job.title + "\n\n" + job.question + "\n\nDiscussion : " + link;
        htmlBody = "<p>Une nouvelle question a été publiée.</p><p><strong>Outil :</strong> " +
          escapeHtml(job.toolName) + "<br><strong>Catégorie :</strong> " + escapeHtml(job.category) +
          "<br><strong>Sujet :</strong> " + escapeHtml(job.title) +
          "</p><p>" + escapeHtml(job.question).replace(/\n/g, "<br>") +
          '</p><p><a href="' + escapeHtml(link) + '">Voir la discussion</a></p>';
      } else {
        const contact = await env.DB.prepare(
          "SELECT email_ciphertext, email_iv, encryption_key_version FROM private_contacts " +
          "WHERE topic_id = ? AND notification_consent = 1"
        ).bind(job.topic_id).first();
        if (!contact) {
          await markNotificationSent(env, job.id, "no_email_opt_in");
          continue;
        }
        recipient = await decryptEmail(contact, job.publicId, env);
        subject = "Click&Team a répondu à votre question";
        textBody = "Une réponse a été publiée dans votre discussion « " + job.title +
          " ».\n\n" + job.replyMessage + "\n\nConsulter : " + link;
        htmlBody = "<p>Une réponse a été publiée dans votre discussion « " +
          escapeHtml(job.title) + " ».</p><p>" +
          escapeHtml(job.replyMessage).replace(/\n/g, "<br>") +
          '</p><p><a href="' + escapeHtml(link) + '">Consulter la discussion</a></p>';
      }
      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "accept": "application/json",
          "api-key": env.BREVO_API_KEY,
          "content-type": "application/json"
        },
        body: JSON.stringify({
          sender: { name: env.FROM_NAME || "Click&Team", email: env.FROM_EMAIL },
          to: [{ email: recipient }],
          subject, textContent: textBody, htmlContent: htmlBody
        })
      });
      if (!response.ok) throw new Error("BREVO_HTTP_" + response.status);
      // A successful HTTP response means Brevo accepted the message. A malformed
      // optional response body must not trigger a retry and send a duplicate.
      let messageId = null;
      try {
        const data = await response.json();
        messageId = typeof data.messageId === "string" ? data.messageId : null;
      } catch {
        console.error("forum_notification_provider_response_warning", job.id, "BREVO_INVALID_RESPONSE");
      }
      await markNotificationSent(env, job.id, messageId);
    } catch (error) {
      const code = notificationErrorCode(error);
      console.error("forum_notification_delivery_failure", job.id, attemptNumber, code);
      await env.DB.prepare(
        "UPDATE notification_jobs SET attempts = ?, status = ?, processing_at = NULL, last_error_code = ? WHERE id = ?"
      ).bind(attemptNumber, attemptNumber >= 5 ? "failed" : "pending", code, job.id).run();
    }
  }
}
async function markNotificationSent(env, jobId, messageId) {
  await env.DB.prepare(
    "UPDATE notification_jobs SET status = 'sent', processing_at = NULL, " +
    "provider_message_id = ?, sent_at = ?, last_error_code = NULL WHERE id = ?"
  ).bind(messageId, Math.floor(Date.now() / 1000), jobId).run();
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
async function rotateOldEmailKeys(env) {
  if (!env.DB) return;
  const activeVersion = activeEmailKeyVersion(env);
  if (activeVersion <= 1) return;

  const pending = await env.DB.prepare(
    "SELECT p.topic_id AS topicId, p.email_ciphertext AS emailCiphertext, " +
    "p.email_iv AS emailIv, p.encryption_key_version AS keyVersion, " +
    "t.public_id AS publicId FROM private_contacts p " +
    "INNER JOIN topics t ON t.id = p.topic_id " +
    "WHERE p.encryption_key_version < ? " +
    "ORDER BY p.created_at ASC LIMIT ?"
  ).bind(activeVersion, MAX_EMAIL_KEY_ROTATIONS_PER_RUN).all();

  for (const row of pending.results || []) {
    try {
      const currentVersion = Number(row.keyVersion);
      const email = await decryptEmail({
        email_ciphertext: row.emailCiphertext,
        email_iv: row.emailIv,
        encryption_key_version: currentVersion
      }, row.publicId, env);
      const encrypted = await encryptEmail(email, row.publicId, env);
      if (encrypted.keyVersion !== activeVersion) {
        throw new Error("EMAIL_ENCRYPTION_KEY_VERSION_MISMATCH");
      }
      await env.DB.prepare(
        "UPDATE private_contacts SET email_ciphertext = ?, email_iv = ?, " +
        "encryption_key_version = ? WHERE topic_id = ? AND encryption_key_version = ?"
      ).bind(
        encrypted.ciphertext, encrypted.iv, encrypted.keyVersion,
        row.topicId, currentVersion
      ).run();
    } catch (error) {
      // Never log addresses, ciphertext, keys, or raw exception messages.
      console.error(
        "forum_email_key_rotation_failure",
        Number(row.keyVersion),
        error instanceof Error ? error.name : "UnknownError"
      );
    }
  }
}

async function cleanExpiredRecords(env) {
  if (!env.DB) return;
  const now = Math.floor(Date.now() / 1000);
  const staleBefore = now - 15 * 60;
  await env.DB.batch([
    env.DB.prepare("DELETE FROM admin_sessions WHERE expires_at <= ?").bind(now),
    env.DB.prepare("DELETE FROM rate_limits WHERE expires_at <= ?").bind(now),
    env.DB.prepare(
      "UPDATE notification_jobs SET status = 'pending', processing_at = NULL, last_error_code = 'processing_recovered' " +
      "WHERE status = 'processing' AND processing_at < ? AND attempts < 5"
    ).bind(staleBefore),
    env.DB.prepare(
      "UPDATE notification_jobs SET status = 'failed', processing_at = NULL, last_error_code = 'processing_interrupted' " +
      "WHERE status = 'processing' AND processing_at < ? AND attempts >= 5"
    ).bind(staleBefore),
    env.DB.prepare("DELETE FROM notification_jobs WHERE status IN ('sent','failed') AND created_at < ?")
      .bind(now - 90 * 86400),
    // Cancel queued visitor notifications before removing expired destinations.
    env.DB.prepare(
      "DELETE FROM notification_jobs WHERE event_type = 'new_reply_visitor' " +
      "AND status IN ('pending','processing') AND topic_id IN " +
      "(SELECT topic_id FROM private_contacts WHERE last_activity_at <= ?)"
    ).bind(now - 365 * 86400),
    env.DB.prepare(
      "DELETE FROM private_contacts WHERE last_activity_at <= ?"
    ).bind(now - 365 * 86400)
  ]);
}
