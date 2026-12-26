CLICK&TEAM — SITE WEB
=====================

Repository: lesorcier13/clickand-tools
Public site: https://lesorcier13.github.io/clickand-tools/

Main files:
- index.html: homepage and product links
- style.css: visual design and responsive/accessibility rules
- script.js: English/French interface text and language preference
- privacy.html: draft bilingual privacy notice
- sitemap.xml: public page sitemap
- robots.txt: crawl rules

Brand:
- Click&Team is the public/commercial brand used on the website.
- The legal publisher/controller identity must be completed and confirmed
  in privacy.html before that page is merged into the public site.
- Existing Autodesk Publisher identity is intentionally unchanged.

Product image assets:
- Original PNG assets remain the source files:
  ClickSearch.png
  Click_search.png
  Click&pdf.png
  Click&replace.png
- No original image has been replaced or deleted in this preview.
- WebP conversion is postponed until image output can be visually checked
  against the original logos.

Analytics:
- GoatCounter is loaded from the homepage and privacy page.
- Marketplace link events:
  click_search_free, click_search_pro, click_pdf, click_replace
- Demo link events:
  demo_search_pro, demo_pdf, demo_replace
- Event labels are explicitly provided with data-goatcounter-title.
- GoatCounter's own-browser opt-out uses the #toggle-goatcounter URL fragment.
- Before publication, verify the GoatCounter account setting for
  "Individual pageviews" and record the actual configuration.

External resources:
- Google Fonts remains loaded from fonts.googleapis.com and fonts.gstatic.com
  to preserve the existing visual design. The privacy notice discloses this.
- YouTube and Autodesk links open external services only after a visitor clicks.

Development and publication:
1. Work on a preview branch, never edit main directly.
2. Review the diff and test the preview.
3. Present the changes for owner validation.
4. Merge/publish only after explicit approval.
5. Keep original image assets and the Google verification file intact.

Phase 1 preview checklist:
- Privacy policy legal identity and postal address are placeholders until confirmed.
- Confirm the contact email before publication.
- Confirm GoatCounter individual-pageviews setting and retention configuration.
- Review legal basis and CNIL tracker exemption assessment before publication.
- Check external provider links and product privacy policy links.
- WebP optimization and local font hosting are not included in this preview.
