# Zyro Client website

Static site for Cloudflare Pages. `index.html` sits at the root of this folder and of the zip.

## Deploy
Cloudflare Pages Git integration: no build command, output directory `.` (repository root). For manual deployment, run `wrangler pages deploy .` from this folder.

## Notes
- Public test builds: [Windows and Linux downloads](https://zyro-client.pages.dev/downloads/). These are testing builds; compatibility and minimum hardware requirements are still being validated.
- No benchmark numbers are claimed. Add them only after measuring.
- Privacy and Terms are stubs. Replace them before Zyro accounts launch.
- Discord: https://discord.gg/C6Zd6HZ4ma

## Downloads storage (Cloudflare KV)

The website serves Windows, Arch, Debian and AppImage downloads from the `DOWNLOADS` KV binding on the existing `zyro-client` Pages project. The KV namespace is `zyro-downloads` (ID: `224d52ce8f964507be6887ad394181e7`).

### One-time Pages binding

In Cloudflare Dashboard, open **Workers & Pages → zyro-client → Settings → Functions → KV namespace bindings** and add:

- Variable name: `DOWNLOADS`
- KV namespace: `zyro-downloads`

Save the setting and let the next Pages deployment publish the Functions. This repository does not currently use a Wrangler configuration file, so the binding is managed in the existing Pages project settings.

### Launcher repository CI

The launcher release workflow uploads artifacts to the same namespace. Keep the existing `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` GitHub Actions secrets. Add `KV_NAMESPACE_ID` with the namespace ID above. The existing API token must include **Workers KV Storage: Edit** in addition to the permissions it already uses for the current Pages deployment. No token value belongs in this repository.

The old `zyro-downloads` Pages deployment remains in place as a fallback until the KV endpoints and installer have passed the release verification checklist.
