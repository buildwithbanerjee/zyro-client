# Zyro Assistant Worker

This directory contains the source for the isolated preview assistant API.

## Architecture

- Cloudflare Worker: `zyro-ai-api-preview`
- Model: `@cf/meta/llama-3.3-70b-instruct-fp8-fast` with a smaller Llama 3.1 8B fast fallback.
- Binding: Cloudflare Workers AI (`AI`).
- Usage storage: D1 (`DB`), table `zyro_ai_usage`.
- Public knowledge: fetched from the requesting Pages origin at `/data/zyro-public.json`.
- Allowed browser origins are explicitly listed in `worker.js`.

The website's preview branch points to this preview Worker. The production assistant Worker is not replaced by this preview deployment.

## Deploy

From this directory, with Wrangler authenticated to the Zyro Cloudflare account:

```sh
wrangler deploy --config wrangler.toml
```

The config points at the existing project D1 database and Workers AI binding. It does not contain API tokens.

## Behaviour

- Ten messages per visitor and network hash per UTC day.
- Only the latest six conversation messages are passed as context.
- Model output uses Workers AI JSON mode and is validated before returning.
- Public facts are loaded from the shared generated JSON endpoint to reduce drift between the website and assistant.
- The assistant is intentionally scoped to Zyro and closely related Minecraft launcher or desktop troubleshooting.
- Workers AI's free daily neuron allowance is finite. If the account reaches its limit, the API returns a temporary-unavailable response rather than silently switching to a paid external provider.

Never put credentials, private launcher-source links, or unpublished internal details in the public knowledge endpoint or system prompt.
