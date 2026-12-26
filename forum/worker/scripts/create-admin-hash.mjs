#!/usr/bin/env node
import { pbkdf2Sync, randomBytes } from "node:crypto";

const password = process.env.CLICKTEAM_ADMIN_PASSWORD;
if (!password || password.length < 14) {
  console.error("Set CLICKTEAM_ADMIN_PASSWORD to a strong password of at least 14 characters.");
  process.exit(1);
}
const salt = randomBytes(18);
// Cloudflare Workers Web Crypto rejects PBKDF2 derivations above 100,000 iterations.
const iterations = 100000;
const derived = pbkdf2Sync(password, salt, iterations, 32, "sha256");
console.log("pbkdf2_sha256$" + iterations + "$" + salt.toString("base64url") + "$" + derived.toString("base64url"));
