// Live counters: completed downloads (D1, bots and internal checks excluded) and Discord members.
const INVITE = 'C6Zd6HZ4ma';
let cache = { at: 0, data: null, ttl: 0 };
let pending = null;

// Never holds a page for long: waits at most 600 ms, keeps refreshing in the background,
// and remembers failures for a minute so a slow Discord API cannot slow every page.
export async function getStats(env, waitMs = 600) {
  if (cache.data && Date.now() - cache.at < cache.ttl) return cache.data;
  if (!pending) pending = refresh(env).finally(() => { pending = null; });
  const timeout = new Promise(r => setTimeout(() => r(cache.data || {}), waitMs));
  return Promise.race([pending, timeout]);
}

async function refresh(env) {
  const data = { downloads: null, discordMembers: null, discordOnline: null, updated: new Date().toISOString() };
  const jobs = [];
  if (env.DB) jobs.push(env.DB.prepare('SELECT completed_downloads AS n FROM v_downloads_total').first().then(r => { data.downloads = r ? Number(r.n) : null; }).catch(() => {}));
  jobs.push(fetch(`https://discord.com/api/v10/invites/${INVITE}?with_counts=true`, { cf: { cacheTtl: 300, cacheEverything: true }, headers: { 'user-agent': 'ZyroClientSite (https://zyro-client.pages.dev)' } })
    .then(r => r.ok ? r.json() : null).then(j => { if (j) { data.discordMembers = j.approximate_member_count ?? null; data.discordOnline = j.approximate_presence_count ?? null; } }).catch(() => {}));
  await Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, 4000))]);
  const min = (k, d) => Number(env[k] ?? d);
  if (data.downloads !== null && data.downloads < min('STATS_MIN_DOWNLOADS', 0)) data.downloads = null;
  if (data.discordMembers !== null && data.discordMembers < min('STATS_MIN_MEMBERS', 0)) data.discordMembers = null;
  const ok = data.downloads !== null || data.discordMembers !== null;
  cache = { at: Date.now(), data: ok ? data : (cache.data || data), ttl: ok ? 5 * 60_000 : 60_000 };
  return cache.data;
}

export async function onRequestGet({ env }) {
  return new Response(JSON.stringify(await getStats(env, 4000)), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=120', 'x-content-type-options': 'nosniff' } });
}
