// Private report of Zyro AI ratings and unanswered questions.
// Enable by adding an ADMIN_TOKEN secret to the Pages project, then open
// /api/admin/ai-report?token=<ADMIN_TOKEN>   (add &format=json for JSON, &days=30 to change the window).
import { ensureAiTables } from '../ai-feedback.js';

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
async function same(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(a)), crypto.subtle.digest('SHA-256', enc.encode(b))]);
  const u = new Uint8Array(x), v = new Uint8Array(y); let d = 0; for (let i = 0; i < u.length; i++) d |= u[i] ^ v[i]; return d === 0;
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const token = url.searchParams.get('token') || (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!env.ADMIN_TOKEN || !token || !(await same(token, env.ADMIN_TOKEN))) return new Response('Not found.\n', { status: 404, headers: { 'content-type': 'text/plain' } });
  const days = Math.min(Math.max(parseInt(url.searchParams.get('days') || '14', 10) || 14, 1), 365);
  const since = `-${days} days`;
  await ensureAiTables(env);
  const [summary, unanswered, down, top] = await Promise.all([
    env.DB.prepare("SELECT SUM(rating='up') AS up, SUM(rating='down') AS down, COUNT(*) AS total FROM ai_feedback WHERE created_at >= datetime('now', ?)").bind(since).first(),
    env.DB.prepare("SELECT created_at, question, page, reason FROM ai_unanswered WHERE created_at >= datetime('now', ?) ORDER BY created_at DESC LIMIT 200").bind(since).all(),
    env.DB.prepare("SELECT created_at, question, answer, reason, page, offline FROM ai_feedback WHERE rating='down' AND created_at >= datetime('now', ?) ORDER BY created_at DESC LIMIT 200").bind(since).all(),
    env.DB.prepare("SELECT lower(trim(question)) AS q, COUNT(*) AS n FROM ai_unanswered WHERE created_at >= datetime('now', ?) GROUP BY q ORDER BY n DESC LIMIT 20").bind(since).all()
  ]);
  const data = { days, summary, topUnanswered: top.results, unanswered: unanswered.results, thumbsDown: down.results };
  if (url.searchParams.get('format') === 'json') return new Response(JSON.stringify(data, null, 2), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  const rows = (list, cols) => list.length ? `<table><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr>${list.map(r => `<tr>${cols.map(c => `<td>${esc(r[c])}</td>`).join('')}</tr>`).join('')}</table>` : '<p class="muted">Nothing yet.</p>';
  const html = `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Zyro AI report</title>
<style>body{font:14px/1.5 Inter,system-ui,sans-serif;background:#05070c;color:#e6eef6;margin:0;padding:24px;max-width:1200px}h1{margin:0 0 4px}h2{margin:28px 0 8px;color:#7fd6ff}.cards{display:flex;gap:12px;flex-wrap:wrap}.card{padding:14px 18px;border:1px solid #1f2d3d;border-radius:10px;background:#0b121c}.card b{display:block;font-size:24px}table{width:100%;border-collapse:collapse;font-size:13px}th,td{padding:8px;border-bottom:1px solid #1a2532;text-align:left;vertical-align:top}th{color:#8fa3b8;font-weight:600}td{max-width:520px;white-space:pre-wrap;word-break:break-word}.muted{color:#7d90a5}</style>
<h1>Zyro AI report</h1><p class="muted">Last ${days} days · <a style="color:#5fdcff" href="?token=${esc(token)}&days=${days}&format=json">JSON</a></p>
<div class="cards"><div class="card"><b>${summary?.up ?? 0}</b>Helpful</div><div class="card"><b>${summary?.down ?? 0}</b>Not helpful</div><div class="card"><b>${unanswered.results.length}</b>Unanswered</div></div>
<h2>Most-asked unanswered questions</h2>${rows(top.results, ['n', 'q'])}
<h2>Unanswered questions</h2>${rows(unanswered.results, ['created_at', 'question', 'page', 'reason'])}
<h2>Thumbs down</h2>${rows(down.results, ['created_at', 'reason', 'question', 'answer', 'page'])}`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
}
