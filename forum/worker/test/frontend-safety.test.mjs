import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const publicClient = await readFile(resolve(here, "../../forum-live.js"), "utf8");
const adminClient = await readFile(resolve(here, "../../admin-live.js"), "utf8");

test("public and admin clients avoid HTML injection sinks", () => {
  for (const [name, source] of [
    ["public forum", publicClient],
    ["admin dashboard", adminClient]
  ]) {
    assert.doesNotMatch(source, /\.\s*(?:innerHTML|outerHTML)\s*=/, name);
    assert.doesNotMatch(source, /\.\s*insertAdjacentHTML\s*\(/, name);
    assert.doesNotMatch(source, /\bdocument\.write\s*\(/, name);
    assert.doesNotMatch(source, /\beval\s*\(/, name);
    assert.doesNotMatch(source, /\bnew\s+Function\s*\(/, name);
  }
});

test("public visitor content is created as text nodes", () => {
  assert.match(publicClient, /document\.createElement\("p"\)/);
  assert.match(publicClient, /paragraph\.textContent\s*=\s*content/);
  assert.match(publicClient, /title\.textContent\s*=\s*item\.title/);
  assert.match(publicClient, /message\.replaceChildren\(/);
});

test("admin visitor content is assigned through textContent", () => {
  assert.match(adminClient, /makeText\("p","",data\.topic\.question\)/);
  assert.match(adminClient, /article\.append\(head,makeText\("p","",reply\.message\)\)/);
});
