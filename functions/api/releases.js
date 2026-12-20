// Release history for the changelog page and RSS feed.
// Sources, merged: data/releases.json (seed history) + DOWNLOADS KV. Any version published to KV
// (a win-<version> key) appears automatically; meta-latest supplies the latest date and checksums;
// an optional notes-<version> KV value (JSON) adds or overrides title, date, summary and change lists.
let cache = { at: 0, data: null };

const parse = v => { const m = String(v).match(/^(\d+)\.(\d+)\.(\d+)(?:-([a-z]+)\.?(\d+)?)?/i); return m ? [+m[1], +m[2], +m[3], m[4] ? ({ alpha: 0, beta: 1, rc: 2 }[m[4].toLowerCase()] ?? 0) : 3, +(m[5] || 0)] : [0, 0, 0, 0, 0]; };
const cmp = (a, b) => { const x = parse(a), y = parse(b); for (let i = 0; i < 5; i++) if (x[i] !== y[i]) return y[i] - x[i]; return 0; };

export async function getReleases(env, origin) {
  if (cache.data && Date.now() - cache.at < 5 * 60_000) return cache.data;
  const byVersion = new Map();
  try {
    const seed = await (await env.ASSETS.fetch(new Request(origin + '/data/releases.json'))).json();
    for (const r of seed.releases || []) byVersion.set(r.version, { ...r });
  } catch {}
  let latest = null;
  if (env.DOWNLOADS) {
    try { const raw = await env.DOWNLOADS.get('meta-latest'); if (raw) latest = JSON.parse(raw); } catch {}
    try {
      let cursor; do {
        const page = await env.DOWNLOADS.list({ prefix: 'win-', cursor });
        for (const k of page.keys) {
          const v = k.name.slice(4); if (!v || v === 'latest' || v.endsWith('-sha256')) continue;
          if (!byVersion.has(v)) byVersion.set(v, { version: v, date: null, channel: /alpha/.test(v) ? 'alpha' : /beta|rc/.test(v) ? 'beta' : 'stable', title: `Zyro Client ${v}`, summary: 'Windows and Linux packages published with SHA-256 checksums.' });
          byVersion.get(v).published = true;
        }
        cursor = page.list_complete ? null : page.cursor;
      } while (cursor);
    } catch {}
    await Promise.all([...byVersion.keys()].map(async v => {
      try { const raw = await env.DOWNLOADS.get('notes-' + v); if (raw) Object.assign(byVersion.get(v), JSON.parse(raw)); } catch {}
    }));
  }
  if (latest?.version) {
    const r = byVersion.get(latest.version) || { version: latest.version, title: `Zyro Client ${latest.version}`, summary: 'Windows and Linux packages published with SHA-256 checksums.' };
    if (!r.date && latest.date) r.date = String(latest.date).slice(0, 10);
    r.channel = latest.channel || r.channel; r.latest = true; r.sha256 = latest.sha256; byVersion.set(latest.version, r);
  }
  const releases = [...byVersion.values()].sort((a, b) => cmp(a.version, b.version));
  cache = { at: Date.now(), data: releases };
  return releases;
}

export async function onRequestGet({ request, env }) {
  const releases = await getReleases(env, new URL(request.url).origin);
  return new Response(JSON.stringify({ releases }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300', 'x-content-type-options': 'nosniff' } });
}
