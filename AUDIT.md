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
