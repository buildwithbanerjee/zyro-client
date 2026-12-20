import { getStats } from './api/stats.js';
import { getAnnouncements } from './api/announcements.js';
import { getReleases } from './api/releases.js';

// Renders live release info and the visitor's platform into HTML at the edge,
// so pages never flash stale values (e.g. an old version number) after load.
let cached = { meta: null, at: 0 };

async function latest(env) {
  if (cached.meta && Date.now() - cached.at < 60_000) return cached.meta;
  try {
    const raw = env.DOWNLOADS ? await env.DOWNLOADS.get('meta-latest') : null;
    if (raw) cached = { meta: JSON.parse(raw), at: Date.now() };
  } catch {}
  return cached.meta;
}

function platformOf(request) {
  const hint = (request.headers.get('sec-ch-ua-platform') || '').replace(/"/g, '').toLowerCase();
  const ua = request.headers.get('user-agent') || '';
  if (/android|iphone|ipad|ipod/i.test(ua) || hint === 'android' || hint === 'ios') return 'other';
  if (hint === 'windows' || /Windows NT/i.test(ua)) return 'windows';
  if (hint === 'macos' || /Macintosh|Mac OS X/i.test(ua)) return 'macos';
  if (hint === 'linux' || hint === 'chrome os' || /Linux|X11|CrOS/i.test(ua)) return 'linux';
  return 'other';
}

const esc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = n => n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'k' : n.toLocaleString('en-US');
const fmtDate = d => d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : 'Date not recorded';
const LEVEL = { info: 'Update', warning: 'Heads up', issue: 'Known issue' };

function bannerHtml(list, path) {
  const items = list.filter(a => !a.pages || a.pages.some(p => p === path || (p.endsWith('*') && path.startsWith(p.slice(0, -1)))));
  if (!items.length) return '';
  const a = items[0];
  const link = a.link ? ` <a href="${esc(a.link)}"${a.link.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(a.linkText)} →</a>` : '';
  const more = items.length > 1 ? ` <a class="zb-more" href="/changelog/#known-issues">+${items.length - 1} more</a>` : '';
  return `<div class="zb-bar zb-${a.level}" data-ann-id="${esc(a.id)}" role="region" aria-label="Site announcement"><div class="wrap zb-in"><span class="zb-tag">${esc(a.title || LEVEL[a.level])}</span><p>${esc(a.text)}${link}${more}</p><button class="zb-x" type="button" aria-label="Dismiss announcement">×</button></div></div>`
    + `<script>(function(){var b=document.currentScript.previousElementSibling,id=b.getAttribute('data-ann-id'),k='zyro-dismissed';try{var d=JSON.parse(localStorage.getItem(k)||'[]');if(d.indexOf(id)>-1){b.remove();return}}catch(e){}b.querySelector('.zb-x').onclick=function(){try{var d=JSON.parse(localStorage.getItem(k)||'[]');d.push(id);localStorage.setItem(k,JSON.stringify(d.slice(-30)))}catch(e){}b.classList.add('zb-out');setTimeout(function(){b.remove()},250)}})();</script>`;
}

function changelogHtml(releases, issues) {
  const issueBlock = issues.length ? `<section class="cg-issues" id="known-issues"><h2>Known issues</h2><ul>${issues.map(i => `<li><strong>${esc(i.title || LEVEL[i.level])}</strong> ${esc(i.text)}${i.link ? ` <a href="${esc(i.link)}">${esc(i.linkText)} →</a>` : ''}</li>`).join('')}</ul></section>` : `<section class="cg-issues cg-clear" id="known-issues"><h2>Known issues</h2><p>No known issues right now. Found one? <a href="/community/#feedback">Report it</a>.</p></section>`;
  const list = releases.map(r => {
    const lists = ['added', 'changed', 'fixed'].filter(k => Array.isArray(r[k]) && r[k].length).map(k => `<div class="cg-group"><h4>${k[0].toUpperCase() + k.slice(1)}</h4><ul>${r[k].map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('');
    return `<article class="cg-item${r.latest ? ' is-latest' : ''}" id="v${esc(r.version)}"><div class="cg-meta"><time${r.date ? ` datetime="${esc(r.date)}"` : ''}>${esc(fmtDate(r.date))}</time><span class="cg-ver">${esc(r.version)}</span>${r.latest ? '<span class="cg-badge">Latest</span>' : ''}<span class="cg-chan cg-${esc(r.channel || 'beta')}">${esc(r.channel || 'beta')}</span></div><div class="cg-body"><h3>${esc(r.title || 'Zyro Client ' + r.version)}</h3>${r.summary ? `<p>${esc(r.summary)}</p>` : ''}${lists}${r.latest ? '<a class="button primary" href="/downloads/">Download ' + esc(r.version) + ' ↓</a>' : ''}</div></article>`;
  }).join('');
  return issueBlock + `<div class="cg-list">${list || '<p>No releases published yet.</p>'}</div>`;
}

const CTA = {
  windows: { href: '/thanks/?for=download&p=windows', text: 'Download for Windows ↓' },
  linux: { href: '/thanks/?for=download&p=appimage', text: 'Download for Linux ↓' },
  macos: { href: '/downloads/#macos', text: 'Get the macOS preview ↓' },
  other: { href: '/downloads/#all-packages', text: 'Choose your download ↓' }
};
const DL_MAIN = {
  windows: { href: '/download/windows', text: 'Download for Windows ↓', sub: 'Installer · Windows 10 and 11, 64-bit' },
  linux: { href: '/download/appimage', text: 'Download for Linux ↓', sub: 'AppImage · x86_64, runs on most distributions' },
  macos: { href: '/downloads/2.0-beta/ZyroClient-2.0-beta-macOS-universal.dmg', text: 'Download for macOS ↓', sub: 'Experimental · .dmg · updated less often than Windows and Linux' }
};

export async function onRequest(context) {
  const response = await context.next();
  const type = response.headers.get('content-type') || '';
  if (!type.includes('text/html')) return response;

  const url = new URL(context.request.url);
  const path = url.pathname;
  const [meta, stats, announcements, releases] = await Promise.all([
    latest(context.env),
    getStats(context.env).catch(() => ({})),
    getAnnouncements(context.env).catch(() => []),
    path.startsWith('/changelog') ? getReleases(context.env, url.origin).catch(() => []) : Promise.resolve(null)
  ]);
  const os = platformOf(context.request);
  const cta = CTA[os];
  const dl = DL_MAIN[os];

  let rewriter = new HTMLRewriter()
    .on('html', { element(e) { e.setAttribute('data-os', os); if (meta?.version) e.setAttribute('data-release', meta.version); } })
    .on('[data-os-download]', { element(e) { e.setAttribute('href', cta.href); e.setInnerContent(cta.text); e.setAttribute('data-ssr', ''); } });

  // live assets for banner + counters + RSS discovery on every page
  rewriter = rewriter.on('head', { element(e) { e.append('<link rel="stylesheet" href="/assets/live.css?v=1"><link rel="alternate" type="application/rss+xml" title="Zyro Client releases" href="/changelog.xml">', { html: true }); } });
  const banner = bannerHtml(announcements || [], path);
  if (banner) rewriter = rewriter.on('body', { element(e) { e.prepend(banner, { html: true }); } });
  const chips = [];
  if (stats?.downloads != null) chips.push(`<span class="live-stat"><strong data-stat="downloads">${fmt(stats.downloads)}</strong> Downloads</span>`);
  if (stats?.discordMembers != null) chips.push(`<span class="live-stat"><strong data-stat="discord">${fmt(stats.discordMembers)}</strong> Discord members${stats.discordOnline ? ` <i class="live-dot" title="${esc(stats.discordOnline)} online now"></i>` : ''}</span>`);
  if (chips.length) rewriter = rewriter.on('.hero-meta', { element(e) { e.append(chips.join(''), { html: true }); } });
  rewriter = rewriter.on('[data-stat="downloads"]', { element(e) { if (stats?.downloads != null) e.setInnerContent(fmt(stats.downloads)); } })
    .on('[data-stat="discord"]', { element(e) { if (stats?.discordMembers != null) e.setInnerContent(fmt(stats.discordMembers)); } })
    .on('[data-stat="discord-online"]', { element(e) { if (stats?.discordOnline != null) e.setInnerContent(fmt(stats.discordOnline)); } });
  if (releases) {
    const issues = (announcements || []).filter(a => a.level === 'issue' || a.level === 'warning');
    rewriter = rewriter.on('[data-changelog]', { element(e) { e.setInnerContent(changelogHtml(releases, issues), { html: true }); } });
  }

  if (meta?.version) {
    rewriter = rewriter.on('[data-release-version]', { element(e) { e.setInnerContent(meta.version); } });
  }
  if (dl) {
    rewriter = rewriter
      .on('[data-dl-main]', { element(e) { e.setAttribute('href', dl.href); if (!dl.href.startsWith('/thanks')) e.setAttribute('download', ''); e.setInnerContent(dl.text); e.setAttribute('data-ssr', ''); } })
      .on('[data-dl-sub]', { element(e) { e.setInnerContent(dl.sub); } })
      .on(`[data-platform="${os}"]`, { element(e) { const c = e.getAttribute('class') || ''; e.setAttribute('class', (c + ' is-yours').trim()); } });
  }

  const out = rewriter.transform(response);
  const headers = new Headers(out.headers);
  headers.set('Cache-Control', 'no-cache, must-revalidate');
  headers.append('Vary', 'User-Agent, Sec-CH-UA-Platform');
  headers.set('Accept-CH', 'Sec-CH-UA-Platform');
  return new Response(out.body, { status: out.status, statusText: out.statusText, headers });
}
