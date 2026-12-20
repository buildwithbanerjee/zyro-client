// Announcements and known issues from the ANNOUNCEMENTS KV (key "active", a JSON array):
// [{ "id": "dec-auth", "level": "info" | "warning" | "issue", "title": "Known issue",
//    "text": "Microsoft sign-in can time out on first try.", "link": "/faq/", "linkText": "Workaround",
//    "starts": "2026-12-20", "expires": "2027-01-05", "pages": ["/", "/downloads/"] }]
// Empty or missing key = no banner. The site caches it for one minute.
let cache = { at: 0, data: [] };

export async function getAnnouncements(env) {
  if (Date.now() - cache.at < 60_000) return cache.data;
  let list = [];
  try { const raw = env.ANNOUNCEMENTS ? await env.ANNOUNCEMENTS.get('active') : null; if (raw) list = JSON.parse(raw); } catch {}
  const now = Date.now();
  list = (Array.isArray(list) ? list : []).filter(a => a && a.id && a.text
    && (!a.starts || Date.parse(a.starts) <= now) && (!a.expires || Date.parse(a.expires) > now))
    .map(a => ({ id: String(a.id).slice(0, 60), level: ['info', 'warning', 'issue'].includes(a.level) ? a.level : 'info', title: a.title ? String(a.title).slice(0, 60) : '', text: String(a.text).slice(0, 400), link: typeof a.link === 'string' && /^(\/|https:\/\/)/.test(a.link) ? a.link : '', linkText: a.linkText ? String(a.linkText).slice(0, 40) : 'Learn more', pages: Array.isArray(a.pages) ? a.pages.map(String) : null }));
  cache = { at: Date.now(), data: list };
  return list;
}

export async function onRequestGet({ env }) {
  return new Response(JSON.stringify({ announcements: await getAnnouncements(env) }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60', 'x-content-type-options': 'nosniff' } });
}
