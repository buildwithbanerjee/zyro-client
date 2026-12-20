import { getReleases } from './api/releases.js';
const x = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export async function onRequestGet({ request, env }) {
  const origin = new URL(request.url).origin, site = 'https://zyro-client.pages.dev';
  const releases = (await getReleases(env, origin)).slice(0, 30);
  const items = releases.map(r => {
    const lists = ['added', 'changed', 'fixed'].filter(k => r[k]?.length).map(k => `<h3>${k[0].toUpperCase() + k.slice(1)}</h3><ul>${r[k].map(i => `<li>${x(i)}</li>`).join('')}</ul>`).join('');
    const html = `<p>${x(r.summary || '')}</p>${lists}<p><a href="${site}/downloads/">Download Zyro Client</a></p>`;
    return `<item><title>${x(r.title || 'Zyro Client ' + r.version)}</title><link>${site}/changelog/#v${x(r.version)}</link><guid isPermaLink="false">zyro-client-${x(r.version)}</guid>${r.date ? `<pubDate>${new Date(r.date + 'T12:00:00Z').toUTCString()}</pubDate>` : ''}<category>${x(r.channel || 'release')}</category><description>${x(html)}</description></item>`;
  }).join('');
  const last = releases.find(r => r.date)?.date;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Zyro Client releases</title><link>${site}/changelog/</link><atom:link href="${site}/changelog.xml" rel="self" type="application/rss+xml"/><description>New versions of Zyro Client, the lightweight Minecraft launcher written in Rust.</description><language>en</language>${last ? `<lastBuildDate>${new Date(last + 'T12:00:00Z').toUTCString()}</lastBuildDate>` : ''}<image><url>${site}/assets/brand/app-icon-256.png</url><title>Zyro Client releases</title><link>${site}/changelog/</link></image>${items}</channel></rss>`;
  return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=600' } });
}
