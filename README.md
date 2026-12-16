# Zyro Client website

Public marketing and download-information website for Zyro Client.

## Architecture

- Astro static site generated into `dist/`.
- Shared product facts and public release metadata live in `src/data/site.ts`.
- Reusable page shell and design system live in `src/layouts/` and `src/styles/`.
- Static assets and legacy pages are preserved under `public/` during migration.
- Cloudflare Pages Functions remain under `functions/`.
- The assistant API is a separate Cloudflare Worker.

## Development

```sh
npm install
npm run dev
npm run build
```

Cloudflare Pages build settings for this branch: build command `npm run build`, output directory `dist`.

## Public test distribution

The current public test channel is `v0.0.1-test`. The app package version is `0.3.0-alpha.4`. These are different identifiers. The release is a test build, not a stable general-availability release.

Public packages are served from https://zyro-downloads.pages.dev. The launcher source repository is private and must never be linked from public website pages.

## Sakuga VFX

Selected dependency-free MIT-licensed components are vendored under `public/vendor/sakuga/`. See the included license. Effects are progressive enhancement and must respect reduced-motion preferences.
