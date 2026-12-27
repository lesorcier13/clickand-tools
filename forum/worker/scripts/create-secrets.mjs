#!/usr/bin/env node
import { randomBytes } from "node:crypto";

// Run locally only. Copy the printed values directly into Wrangler secrets.
// Never paste them into ChatGPT, source files, screenshots, or public repositories.
console.log("RATE_LIMIT_SECRET=" + randomBytes(32).toString("hex"));
console.log("EMAIL_ENCRYPTION_KEY=" + randomBytes(32).toString("hex"));
