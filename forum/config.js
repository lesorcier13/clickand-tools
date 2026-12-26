// Public-only settings. Never put secrets in this file.
window.CLICKTEAM_FORUM_CONFIG = Object.freeze({
  // Isolated preview Worker API origin, without /api or trailing slash.
  apiBaseUrl: "https://clickteam-forum-api-preview.lesorcier013.workers.dev",
  environment: "preview",
  // Existing public Turnstile site key retained temporarily.
  // Add clickteam-preview.pages.dev to its allowed hostnames before enabling submissions.
  turnstileSiteKey: "0x4AAAAAAHClLvGM-ZC-vYRN"
});
