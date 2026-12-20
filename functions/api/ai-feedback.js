// Thumbs up/down on Zyro AI answers, stored in D1 so unanswered or wrong answers can be reviewed.
// Stores the question, the answer and the rating only: no IP address, user agent or account data.
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const hits = new Map();
let ready = false;

export async function ensureAiTables(env) {
  if (ready || !env.DB) return;
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS ai_feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      rating TEXT NOT NULL CHECK (rating IN ('up','down')),
      reason TEXT,
      question TEXT NOT NULL,
      answer TEXT,
      page TEXT,
      sources TEXT,
      offline INTEGER NOT NULL DEFAULT 0)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS ai_unanswered (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      question TEXT NOT NULL,
      page TEXT,
      reason TEXT NOT NULL)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_ai_feedback_created ON ai_feedback (created_at)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_ai_unanswered_created ON ai_unanswered (created_at)`)
  ]);
  ready = true;
}

export async function logUnanswered(env, question, page, reason) {
  try { await ensureAiTables(env); await env.DB.prepare('INSERT INTO ai_unanswered (question, page, reason) VALUES (?, ?, ?)').bind(String(question).slice(0, 600), String(page || '').slice(0, 120), reason).run(); } catch (e) { console.error('ai_unanswered insert failed', e && e.message); }
}

export async function onRequestPost({ request, env }) {
  const url = new URL(request.url), origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== url.host) return json({ error: 'Forbidden.' }, 403);
  if (Number(request.headers.get('content-length') || 0) > 12_000) return json({ error: 'Too large.' }, 413);
  if (!env.DB) return json({ error: 'Not configured.' }, 503);
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown', now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < 10 * 60_000); list.push(now); hits.set(ip, list); if (hits.size > 5000) hits.clear();
  if (list.length > 30) return json({ error: 'Too many ratings. Try again later.' }, 429);
  let b; try { b = await request.json(); } catch { return json({ error: 'Invalid request.' }, 400); }
  const rating = b.rating === 'up' ? 'up' : b.rating === 'down' ? 'down' : null;
  const question = typeof b.question === 'string' ? b.question.trim().slice(0, 600) : '';
  if (!rating || !question) return json({ error: 'Missing rating or question.' }, 400);
  const reason = ['wrong', 'unanswered', 'outdated', 'unclear', 'other'].includes(b.reason) ? b.reason : null;
  const sources = Array.isArray(b.sources) ? b.sources.filter(s => typeof s === 'string').slice(0, 5).join(',') : null;
  try {
    await ensureAiTables(env);
    await env.DB.prepare('INSERT INTO ai_feedback (rating, reason, question, answer, page, sources, offline) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(rating, reason, question, typeof b.answer === 'string' ? b.answer.slice(0, 4000) : null, typeof b.page === 'string' ? b.page.slice(0, 120) : null, sources, b.offline ? 1 : 0).run();
    return json({ ok: true });
  } catch (e) { console.error('ai_feedback insert failed', e && e.message); return json({ error: 'Could not save.' }, 500); }
}
