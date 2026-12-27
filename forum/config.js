// Public-only settings for the Click&Team production forum.
// Never put Worker secrets or private contact data in this file.
window.CLICKTEAM_FORUM_CONFIG = Object.freeze({
  apiBaseUrl: "https://clickteam-forum-api.lesorcier013.workers.dev",
  environment: "production",
  // Public Turnstile site key. Confirm the production hostname is allowed
  // in the Turnstile widget configuration before enabling public submissions.
  turnstileSiteKey: "0x4AAAAAAHClLvGM-ZC-vYRN"
});
