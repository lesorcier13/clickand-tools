import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const publicClient = await readFile(resolve(here, "../../forum-live.js"), "utf8");
const adminClient = await readFile(resolve(here, "../../admin-live.js"), "utf8");
const publicHtml = await readFile(resolve(here, "../../questions.html"), "utf8");
const publicCss = await readFile(resolve(here, "../../forum.css"), "utf8");
const translations = await readFile(resolve(here, "../../forum.js"), "utf8");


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
  assert.match(publicClient, /body\.replaceChildren\(/);
});

test("admin visitor content is assigned through textContent", () => {
  assert.match(adminClient, /makeText\("p","",data\.topic\.question\)/);
  assert.match(adminClient, /article\.append\(head,makeText\("p","",reply\.message\)\)/);
});

test("public preview indicator has explicit French and English labels", () => {
  assert.match(publicClient, /preview:"PRÉVISUALISATION"/);
  assert.match(publicClient, /preview:"PREVIEW"/);
});

test("production public page contains no preview banner or demo discussion count", () => {
  assert.doesNotMatch(publicHtml, /class="environment-preview-banner"/);
  assert.doesNotMatch(publicHtml, /environmentPreviewTitle|environmentPreviewText/);
  assert.doesNotMatch(publicHtml, /3 discussions d'exemple/);
  assert.match(publicHtml, /data-i18n="publicCount">Chargement des discussions/);
});

test("production forum shows an unavailable state instead of stale demo content when the API fails", () => {
  assert.match(publicClient, /function handleTopicsLoadFailure\(\)/);
  assert.match(publicClient, /Discussions indisponibles/);
  assert.match(publicClient, /INDISPONIBLE/);
  assert.match(publicClient, /loadTopics\(\)\.catch\(\(\)=>\{ handleTopicsLoadFailure\(\)/);
});

test("public forum links to the published privacy information page", () => {
  assert.match(publicHtml, /href="https:\/\/lesorcier13\.github\.io\/lesorcier013\.github\.io\//);
  assert.doesNotMatch(publicHtml, /href="\.\.\/privacy\.html"/);
});

test("Turnstile failures are visibly announced and block submission", () => {
  assert.ok(publicClient.includes("script.onerror ="));
  assert.ok(publicClient.indexOf("antiSpamBox.replaceChildren();") < publicClient.indexOf("window.turnstile.render(antiSpamBox"));
  assert.match(publicClient, /turnstileLoadError/);
  assert.match(publicClient, /turnstileExpired/);
  assert.match(publicClient, /turnstileStatus/);
  assert.match(publicHtml, /id="turnstileStatus"[^>]*role="status"/);
});

test("public question submit waits for Turnstile, publication consent and email consent", () => {
  assert.match(publicClient, /const updateSubmitState = \(\) =>/);
  assert.match(publicClient, /formSubmit\.disabled = !turnstileToken \|\| !fieldsValid/);
  assert.match(publicClient, /submitFields\.publicConsent\?\.checked/);
  assert.match(publicClient, /emailConsentValid/);
  assert.match(publicClient, /field\?\.addEventListener\("change", updateSubmitState\)/);
  assert.ok(publicClient.includes('callback:(token)=>{ turnstileToken = token; setTurnstileStatus(""); updateSubmitState(); }'));
});

test("public submit button is disabled in HTML before JavaScript initializes", () => {
  assert.match(publicHtml, /<button[^>]*class="form-submit wide"[^>]*type="submit"[^>]*disabled/);
});

test("disabled public submit button has a visibly distinct style", () => {
  assert.match(publicHtml, /class="form-submit wide"/);
  assert.match(publicCss, /\.form-submit:disabled\{/);
  assert.match(publicCss, /\.form-submit:enabled:hover\{/);
});
