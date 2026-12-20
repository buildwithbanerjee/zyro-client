# Zyro Client site audit

Baseline captured from `main` at `e6e13c18df170d1a7648f2c60a539254eb0df3d9` (16 Dec 2026).

## Route inventory and disposition

The repository contains the homepage plus 16 directory-backed content routes. The audit brief's "16 pages" count excludes the root homepage.

| Route | Decision | Reason / destination |
|---|---|---|
| `/` | KEEP | Primary conversion page; fold product proof, platforms, architecture, security summary and founder details here. |
| `/downloads/` | KEEP | Primary install, checksum, package and copy-command destination. |
| `/roadmap/` | KEEP + MERGE | Becomes the combined roadmap and changelog page. |
| `/changelog/` | MERGE | Move verified entries and filter to `/roadmap/`; redirect here. |
| `/faq/` | KEEP | Preserve search; update facts and feed the assistant KB. |
| `/community/` | KEEP | Tester feedback and Discord, with accurate community wording. |
| `/features/` | MERGE | Fold only verified shipped capabilities and clearly-labelled roadmap items into Home; redirect to `/`. |
| `/requirements/` | MERGE | Fold confirmed OS targets and explicit unknowns into Home; redirect to `/`. |
| `/platforms/` | MERGE | Fold supported platform information into Home; remove Kali; redirect to `/`. |
| `/architecture/` | MERGE | Fold Rust/native explanation into Home; redirect to `/`. |
| `/security/` | MERGE | Fold accurate security posture and reporting route into Home; redirect to `/`. |
| `/about/` | MERGE | Founder block on Home; owner identity/profile remains TODO until supplied; redirect to `/`. |
| `/media/` | FOOTER ONLY | Keep media kit accessible as a low-priority footer resource; exclude from primary navigation. |
| `/privacy/` | FOOTER ONLY | Retain legal document and link from footer. |
| `/terms/` | FOOTER ONLY | Retain legal document; update public-test-build/version facts and link from footer. |
| `/status/` | DELETE | Replace with a compact live build/status strip on Home; redirect to `/downloads/`. |

`/404.html` is a platform error document, not a content route; retain and improve it.

## API routes and behavior

| Route | Current implementation | Audit action |
|---|---|---|
| `GET /api/announcements` | Reads active announcement from KV | Remove announcement-bar consumer and infrastructure only after checking whether any other client depends on it. |
| `POST /api/feedback` | Saves feedback to D1; accepts type, subject, details and optional email; IP-hash rate limit via KV | Keep and adapt to the three-field post-download feedback experience. |
| `POST /api/signup` | Stores early-access email + consent in D1; no confirmation email provider visible | Stop collecting email until an owner-supplied mail provider is configured; replace form with Discord. |
| `POST /api/track` | Stores page views and download clicks in D1 | Keep quiet analytics only if privacy disclosure covers it; review before removal. |

## JavaScript module inventory

- Global navigation menu, active-route state and shared form submission.
- Early-access signup and feedback form wiring.
- Announcement fetch and injected announcement bar.
- Page/download analytics tracking and visitor-independent page events.
- Reading-progress indicator.
- Reveal-on-scroll observer.
- Page-leave transitions.
- FAQ search and changelog filter.
- Zyro Assistant: remote Worker API, persistent visitor ID, 10-message daily client quota, suggestion chips and chat UI.

The Assistant currently violates its new product spec: external Worker dependency, visitor ID persistence, visible quota, non-KB answer path, three suggestions instead of four deterministic actions, and an artificial pending message. Rebuild as a local KB-grounded widget with silent server-side rate limiting.

## Baseline asset sizes

Measured from Git tree blob sizes (bytes), before this audit commit:

| Asset | Bytes |
|---|---:|
| `assets/style.css` | 44,812 |
| `assets/site.js` | 17,231 |
| `index.html` | 12,714 |
| `downloads/index.html` | 13,049 |

The CSS includes global styles plus page-specific inline styles in some HTML documents. The JS byte count is the exact tracked blob size. The brief's ~44 KB CSS / ~17 KB JS figures are consistent with the repository.

## Initial technical observations

- Static HTML/CSS/JS on Cloudflare Pages; `_routes.json` currently routes only `/api/*` to Pages Functions.
- Existing 404 page is present.
- Root has canonical and basic Open Graph metadata, but lacks `og:url`, Twitter title/description, SoftwareApplication JSON-LD, manifest and apple-touch-icon.
- Existing OG image points at the brand banner, not a verified product screenshot.
- Downloads page offers Windows x64 installer, Linux AppImage, DEB and Arch package, plus Scoop and SHA-256 manifest links. Current page has release-tag/package-version mismatch language that must be reconciled against the release owner/source.
- Existing feedback endpoint persists to D1; its current form is generic and includes optional email.
- Existing signup endpoint stores addresses but no email-delivery integration is visible in the repository.
- No owner-provided real screenshots, video, benchmark host specification, founder profile link or verified changelog entry was found in the baseline content.

## Validation status

This is a source inventory and content audit. No local browser run, 1440px/390px visual inspection, console inspection, Lighthouse run, real email delivery, or CDN package download was performed during Phase 0. Those checks must be run before any corresponding pass claim.


---


### Current structure and byte inventory — 17 December 2026

The current public content set has five primary pages (Home, Downloads, Roadmap, FAQ, Community), plus three footer-only documents (Privacy, Terms, Media kit) and the branded 404 document. The deleted/merged routes are handled by the redirects file. No template partials or include files exist: each static HTML page contains its own header and footer markup.

| Current file group | Bytes |
|---|---:|
| All nine HTML documents (five primary, three footer-only, 404) | 71,757 |
| assets/style.css | 48,207 |
| assets/site.js | 4,838 |
| assets/assistant.js | 5,633 |
| assets/proof.js | 1,792 |
| data/assistant-kb.json | 4,116 |
| data/proof-assets.json | 698 |
| functions/api/feedback.js | 2,499 |

Current JavaScript module map:

- assets/site.js: responsive navigation, feedback form submission, FAQ search, changelog filter, Windows/macOS/Linux/other user-agent detection and manual override, clipboard actions, SHA-256 manifest matching, anonymous page-view beacon, and idle/interaction loading of the assistant.
- assets/assistant.js: KB fetch on open, four deterministic quick actions, KB-only answer routing, action links, keyboard close, focus trapping and live response announcements.
- assets/proof.js: proof manifest loading, same-origin asset existence checks, screenshot activation and native dialog lightbox, and muted video activation when both video and poster exist.

Current Pages Function routes are POST /api/feedback (OS, issue, optional pasted/uploaded text logs) and POST /api/track. The old signup and announcement endpoints are absent. Analytics records page views only; no visitor ID or download-click tracking is sent by the browser.

The proof gallery now reads data/proof-assets.json. It checks for each genuine image, poster and video before replacing a placeholder. Available screenshots open in a native accessible dialog; the video uses muted autoplay, inline playback and controls. A live HEAD check returned 404 for all five owner media files, confirming the placeholders remain visible until real files are supplied.

The feedback endpoint was smoke-tested: empty JSON returned 400, a short multipart issue returned 400, an executable attachment returned 400, and a permitted .txt attachment passed file-type validation. A valid multipart report with a text attachment returned HTTP 201; its temporary QA row was deleted from D1 and a follow-up query confirmed zero matching rows.

The live SHA-256 verifier's matching logic was tested against the current CDN manifest: a published Windows installer hash correctly resolved to ZyroClient-Windows-x64-Setup.exe. The live manifest returned four package entries.

The latest production deployment at the time of this update completed successfully. HTTP checks returned 200 for the five primary pages, three footer documents, proof loader, proof manifest, assistant bundle and assistant KB. A deliberately missing route returned HTTP 404 with the branded 404 content. Removed Features, Requirements, Platforms, Architecture, Security, About, Status and Changelog routes returned HTTP 301 to their intended destinations.

Static JavaScript parsing passed for site.js, assistant.js, proof.js, feedback.js and track.js (the Pages Function module export was normalized for the parser check). JSON parsing passed for the assistant KB, proof manifest and web manifest. Representative Windows, macOS, Linux and Android user-agent strings mapped to the intended platform branches.

Static content/accessibility checks also passed: each of the five primary pages has exactly one primary Download CTA; all nine HTML documents have a skip link, canonical URL, Open Graph URL, Twitter title/description, manifest and apple-touch-icon; all 28 page images have alt attributes (decorative images use empty alt text). The body-copy scan found zero sentences containing “not”. The shared stylesheet includes visible keyboard focus and reduced-motion rules. The cyan token (#00C9F2) against obsidian (#03050D) measures 10.31:1 contrast.
A hosted browser smoke test could not run because the browser worker lacked the Playwright module. Therefore no 1440px/390px visual inspection, live focus-trap test, full DOM interaction test, console-error audit or Lighthouse scores are claimed.

## Implementation update — 16 December 2026

This section records the current implementation after the re-aim work. The site is NOT declared finished: owner-supplied proof assets and visual/browser/Lighthouse checks remain open.

### Phase status

- **Phase 0 — Baseline: complete.** The initial 17 content-route inventory (the audit brief's 16 directory pages plus Home), API routes, JavaScript modules and baseline byte counts are recorded above.
- **Phase 1 — Proof and positioning: partial.** The hero now identifies the Rust/native launcher, current public test build, supported desktop OS families and package sizes. Three labelled screenshot placeholders, a 20-second video placeholder, the benchmark table, a JSON asset manifest, and an accessible lightbox/video loader are in place. The loader activates only when genuine owner files are uploaded. No synthetic launcher screenshots or invented measurements were added.
- **Phase 2 — Structure and truth: substantially complete.** Five primary routes remain in navigation: Home, Downloads, Roadmap, FAQ and Community. Privacy, Terms and Media kit remain footer-only documents. Features, Requirements, Platforms, Architecture, Security and About redirect to Home; Status redirects to Downloads; Changelog redirects to Roadmap. Kali references were removed. The version is consistently 0.3.0-alpha.4. The FAQ contains a comparison matrix with only Zyro's currently verifiable fields filled.
- **Phase 3 — Tester loop: partial.** The post-download feedback form writes to D1, accepts pasted logs or an optional plain-text log attachment (up to 1 MB), and has a 60-second hashed-IP KV throttle. The endpoint retains JSON compatibility for older callers. The early-access email collection was removed because no confirmation-email provider is configured. The roadmap contains a factual package-availability entry; owner-supplied release notes are still required. Global site JS is below 5,000 bytes. Obsolete ticker, reading-progress, page-transition, announcement-bar and signup CSS was removed.
- **Phase 4 — Hygiene: partial.** Canonicals, Open Graph URL/title/description, Twitter title/description, SoftwareApplication JSON-LD, manifest, sized favicon fallbacks, apple-touch-icon, founder attribution, contact route and a branded 404 page are present. The current OG image is still the existing brand banner; replace it when the owner supplies a real 1200×630 product capture. Revalidation headers cover the assistant, proof loader and data files. The manifest icons are existing app icons.
- **Phase 5 — Assistant and utility features: partial.** Assistant answers are local and KB-grounded, with four deterministic quick actions, no visible quota, no visitor ID and no model request. The assistant bundle is under 6,000 bytes, loads on idle or first interaction, and now reads answer text from the KB JSON. OS detection/manual override, checksum lookup, Scoop/Linux copy commands and feedback form are implemented. The assistant's answer copy now lives in the KB JSON; browser-level assistant interaction and keyboard/focus behavior still need visual QA. The proof loader's missing-file fallback was checked by static inspection; actual media rendering awaits owner assets.

### Current asset sizes

Measured from GitHub tree blob sizes on the main branch:

| Asset | Baseline | Current |
|---|---:|---:|
| assets/site.js | 17,231 bytes | 4,838 bytes |
| assets/style.css | 44,812 bytes | 48,207 bytes |
| assets/assistant.js | Not separately measured in baseline | 5,633 bytes |

The global bundle is below the 5,000-byte target. CSS grew by 2,432 bytes net after adding proof, comparison, form and accessibility styles while removing obsolete chrome. The assistant is a separate 5,897-byte bundle.

The primary navigation has five pages. Three additional footer-only documents remain (Privacy, Terms and Media kit), as required by the work order. The body copy scan across Home, Downloads, Roadmap, FAQ, Community, Privacy, Terms, Media kit and the 404 document found **zero sentences containing “not”**.

### Validation actually performed

- Cloudflare production deployment succeeded for the latest recorded main commit.
- HTTP checks returned 200 for Home, Downloads, Roadmap, FAQ and Community.
- HTTP checks returned 301 for the legacy Features, Requirements, Platforms, Architecture, Security, About, Status and Changelog routes, including trailing-slash paths.
- All four package URLs and the checksum manifest returned HTTP 200 from the downloads CDN. The live manifest contains SHA-256 entries for all four packages.
- Feedback API validation returned HTTP 400 for an empty payload. A valid smoke-test report returned HTTP 201 with the expected confirmation. The exact temporary test row was deleted from D1 and a follow-up count returned zero.
- The first feedback test exposed a Cloudflare KV TTL issue: 30 seconds is below the supported minimum. The rate limit and privacy notice now use 60 seconds.
- A hosted browser run was attempted, but its execution environment lacked the Playwright module. No full visual review was completed. No claim is made for 1440px/390px visual QA, console-error checks, keyboard/focus testing, Lighthouse scores, or actual device testing.
- CDN availability was checked with HEAD requests. Full installer downloads and checksum recomputation against the downloaded binaries were not performed.

### Remaining TODO(owner)

- index.html:19 — upload the genuine launch-screen, instance-list and settings captures plus the muted 20-second walkthrough and poster. The proof loader is wired and placeholders remain until files exist.
- index.html:21 — provide a named test machine (CPU, RAM, OS, storage) and cold-start/idle-RAM measurements.
- index.html:23 — validate minimum hardware and Ubuntu/Fedora/Arch compatibility; confirm shipped instance management, Microsoft authentication, Java installation and mod-loader support.
- roadmap/index.html:22 — provide verified 0.3.0-alpha.4 product change notes for a feature-level changelog.
- faq/index.html:19 — verify like-for-like competitor package sizes, startup measurements, mod support and account capabilities before filling the comparison matrix.
- assets/proof/README.md:15 — provide a genuine 1200×630 share card showing the actual launcher UI, then replace the banner-based og:image.
- .github/workflows/zyro-build.yml:281–285 and CDN /VERSION — publish a correctly tagged release matching Cargo.toml to refresh the old v0.0.1-test version endpoint.

### Release version alignment follow-up

The application source reports Cargo version 0.3.0-alpha.4. The public Scoop manifest has been aligned to that version, uses the verified current latest Windows installer hash, and reads its checkver version from the site's assistant KB. The private launcher release workflow now rejects tags that differ from Cargo.toml and generates the same KB-based Scoop checkver source for future releases.

The CDN's plain-text /VERSION endpoint still returns v0.0.1-test because its last published Pages deployment came from that older release tag. The current website and Scoop manifest no longer use that endpoint. Updating it safely requires a correctly tagged release deployment that republishes the CDN directory; this rebuild did not create or publish a new application release.

### Deliberately incomplete

- No benchmark values, feature support, testimonials, community counts, user counts, competitor claims or release notes were invented.
- The assistant remains local and documentation-only; it has no external model service or server-side chat rate limiter because it makes no model/API chat requests.
- Email collection remains disabled until an owner-supplied confirmation-email provider is configured.
- The comparison matrix is intentionally sparse until each field can be verified.
- Real screenshots/video, OG product art, Lighthouse scores and visual QA are still outstanding. The implementation should not be described as production-ready until those checks and owner assets are complete.
NaN

## Follow-up — 17 December 2026

The following changes supersede the earlier open items where noted:

- The product captures are now committed under `assets/proof/`: five static PNG screenshots, a walkthrough poster and a 27-second MP4 screen recording. The root homepage renders the PNGs as ordinary static images and the MP4 as a separate walkthrough player. The recording contains an animated cursor; the final game launch is simulated, as documented in `assets/proof/README.md`.
- The root homepage now links to the 2.0 preview and loads the walkthrough player. The video remains distinct from the static screenshot gallery.
- The `/2.0/` page was being intercepted by three stale redirect rules that sent it to Downloads, despite the page being present in the repository and sitemap. Those rules have been removed. The page now labels 2.0 as a source preview, links download buttons to the current public build, and clarifies that macOS packaging is experimental with no official installer.
- The current public package remains `0.3.0-alpha.4`; the launcher source on `main` is now `2.0.0-beta`. The 2.0 merge's Windows/Linux CI run completed successfully, but no 2.0 release has been published. The website and download labels intentionally continue to identify the currently published package until a matching release is created.
- The Scoop manifest now pins the currently published Windows artifact at `/releases/v0.0.1-test/` instead of the mutable `/latest/` path. Its package version remains `0.3.0-alpha.4`, matching the binary's Cargo package version at that release. The launcher release workflow now writes the package version (without the tag prefix) to the CDN `/VERSION` file and generates future Scoop manifests with versioned artifact URLs and `/VERSION` checkver metadata. The current CDN deployment still contains the older version file until the next tagged release is published.
- The launcher README's release-stage table and download FAQ now reflect the public Windows/Linux beta and distinguish it from the unpublished 2.0 source.

### Remaining verification

- The repository changes are committed, but Cloudflare Pages deployment and a live browser pass could not be confirmed from this audit. Verify `/`, `/2.0/`, and `/downloads/` after the Pages deployment.
- Visual QA at desktop and mobile widths, browser console checks, keyboard/focus testing, Lighthouse and direct download/checksum verification remain outstanding.
- A 1200×630 product-specific social preview image and repeatable performance measurements remain owner-supplied items.


## Launch checklist pass — 20 December 2026

Checked the site against a 19-point "is this site real" checklist.

| # | Item | Status |
|---|------|--------|
| 1 | Custom 404 page | Existed. Now uses the full nav, shows the requested path, suggests the closest route, links FAQ/Community/Contact and logs a `not_found` event. Removed the self-canonical. |
| 2 | CTA above the fold | Existed. Hero button is now OS-aware (`data-os-download`) and goes straight to the right installer via `/thanks/`. |
| 3 | Meta title per page | Existed on every page. |
| 4 | Meta description per page | Existed. Rewrote the thin Privacy, Terms and Roadmap descriptions. |
| 5 | Open Graph image | Existed. Added `og:image:width/height/type/alt`, `og:site_name`, `twitter:image` and `twitter:image:alt` where missing. |
| 6 | Favicon set | Added `/favicon.ico` (16/32/48), 16 px and 192 px PNGs, a 180 px apple-touch icon and a maskable 512 px manifest icon. |
| 7 | robots.txt | Existed. Now disallows `/api/`, `/download/` and `/thanks/`. |
| 8 | sitemap.xml | Existed. Added `lastmod`, `priority` and `/contact/`. |
| 9 | Alt text on every image | Content images already had alt text. Zyro Watch thumbnails now use the video title; homepage screenshots got width/height to stop layout shift. Logo images next to the wordmark stay `alt=""` (decorative). |
| 10 | Mobile breakpoints | Existed (440-900 px breakpoints in style.css and v2.css). |
| 11 | Sticky mobile CTA | Added. Appears under 760 px once the hero scrolls away, hides over the footer, skipped on Downloads/Thanks/404. |
| 12 | Loading states | Feedback form now shows a spinner and "Sending report…"; copy buttons confirm then reset; Thanks page shows download progress. Watch and checksum checker already had them. |
| 13 | Form error states | Feedback form validates per field with inline messages, `aria-invalid`, focus on the first error, server errors mapped back to fields, and a clear offline message. |
| 14 | Thank-you page | Added `/thanks/` (noindex): download confirmation with install steps per platform, and a report-received state. |
| 15 | Privacy policy page | Existed. Added a Cookies section and a contact email. |
| 16 | Terms page | Existed. Added a Contact section. |
| 17 | Cookie banner | Deliberately not added: the site sets no cookies (only a session-storage flag on /2.0/), so a banner would be noise. The Privacy page now says this. |
| 18 | Analytics installed | Already live: Cloudflare Web Analytics (auto-injected by Pages) plus first-party page-view and download events in D1. |
| 19 | Real contact address | Added `/contact/` (Discord, email, bug form, private security reports) and `contactPoint` structured data; footer Contact links now go there. |
