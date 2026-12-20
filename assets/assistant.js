/* Zyro AI widget: streaming answers from /api/assistant with an offline fallback. */
(() => {
  if (document.getElementById('zx-ai')) return;
  const KEY = 'zyro-ai-chat-v2', OPEN_KEY = 'zyro-ai-open';
  const page = location.pathname;
  const os = document.documentElement.dataset.os || (/Windows NT/i.test(navigator.userAgent) ? 'windows' : /Android|iPhone|iPad/i.test(navigator.userAgent) ? 'other' : /Mac OS X/i.test(navigator.userAgent) ? 'macos' : /Linux|X11/i.test(navigator.userAgent) ? 'linux' : 'other');
  const SUGGEST = {
    '/downloads/': ['Which file should I download?', 'Windows says the app is unsafe. Is it?', 'How do I verify the checksum?', 'How do I install on Arch?'],
    '/faq/': ['Is Zyro free?', 'Does it support Fabric and Forge?', 'How is it different from Prism Launcher?', 'Is Zyro open source?'],
    '/roadmap/': ['What changed in the latest beta?', 'What is coming next?', 'When is the stable release?', 'How can I help test?'],
    '/community/': ['How do I report a bug?', 'Where do I find my logs?', 'My game crashed. What do I do?', 'How do I contact the developer?'],
    default: ['Which download is right for me?', 'What can Zyro do right now?', 'Is it safe to install?', 'What is the latest version?']
  };
  const suggestions = SUGGEST[page] || SUGGEST.default;
  const greet = { windows: 'Looks like you are on Windows.', linux: 'Looks like you are on Linux.', macos: 'Looks like you are on a Mac.', other: '' }[os];

  const root = document.createElement('div');
  root.id = 'zx-ai';
  root.innerHTML = `
<button class="zx-launch" type="button" aria-expanded="false" aria-controls="zx-panel" aria-label="Open Zyro AI (press /)">
  <span class="zx-orb" aria-hidden="true"><i></i></span><span class="zx-launch-label">Ask Zyro AI</span><kbd aria-hidden="true">/</kbd>
</button>
<section class="zx-panel" id="zx-panel" role="dialog" aria-label="Zyro AI" aria-hidden="true">
  <header class="zx-head">
    <span class="zx-orb zx-orb-sm" aria-hidden="true"><i></i></span>
    <div class="zx-title"><strong>Zyro AI</strong><span><i class="zx-live"></i><em data-zx-status>Answers from Zyro's docs</em></span></div>
    <button class="zx-icon" type="button" data-zx-new title="New chat" aria-label="Start a new chat"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>
    <button class="zx-icon zx-expand" type="button" data-zx-expand title="Expand" aria-label="Expand chat"><svg viewBox="0 0 24 24"><path d="M4 10V4h6M20 14v6h-6M4 4l7 7M20 20l-7-7"/></svg></button>
    <button class="zx-icon" type="button" data-zx-close title="Close" aria-label="Close Zyro AI"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
  </header>
  <div class="zx-body" role="log" aria-live="polite">
    <div class="zx-empty">
      <span class="zx-orb zx-orb-lg" aria-hidden="true"><i></i></span>
      <h2>Hey, I'm Zyro AI.</h2>
      <p>Ask me anything about Zyro Client: downloads, installing, features, the roadmap or fixing a problem. ${greet}</p>
      <div class="zx-chips">${suggestions.map(s => `<button type="button" data-q="${s.replace(/"/g, '&quot;')}">${s}</button>`).join('')}</div>
    </div>
  </div>
  <form class="zx-form">
    <label class="zx-sr" for="zx-input">Message Zyro AI</label>
    <textarea id="zx-input" rows="1" maxlength="1000" placeholder="Ask about Zyro…" autocomplete="off"></textarea>
    <button class="zx-send" type="submit" aria-label="Send"><svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>
    <button class="zx-stop" type="button" aria-label="Stop answering" hidden><svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="1.5"/></svg></button>
  </form>
  <p class="zx-foot">AI can make mistakes. Check important steps on <a href="/downloads/">Downloads</a> or ask in <a href="https://discord.gg/C6Zd6HZ4ma" target="_blank" rel="noopener noreferrer">Discord</a>.</p>
</section>`;
  document.body.append(root);

  const $ = s => root.querySelector(s);
  const panel = $('.zx-panel'), launch = $('.zx-launch'), body = $('.zx-body'), empty = $('.zx-empty'), form = $('.zx-form'), input = $('#zx-input'), send = $('.zx-send'), stop = $('.zx-stop'), status = $('[data-zx-status]');
  let history = [], busy = false, controller = null, kb = null;
  try { history = JSON.parse(sessionStorage.getItem(KEY) || '[]').slice(-20); } catch {}
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(history.slice(-20))); } catch {} };

  // ---- tiny, safe markdown ----
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const safeUrl = u => /^(https?:\/\/|\/|#|mailto:)/i.test(u) ? u : '#';
  function inline(s) {
    return s.replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => { const href = safeUrl(u.replace(/&amp;/g, '&')); const ext = /^https?:/i.test(href) && !href.includes(location.host); return `<a href="${esc(href)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}>${t}</a>`; })
      .replace(/(^|\s)(https?:\/\/[^\s<]+[^\s<.,)])/g, (_, a, u) => `${a}<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
  }
  function md(src) {
    const out = []; const parts = esc(src).split(/```/);
    parts.forEach((part, i) => {
      if (i % 2) { const code = part.replace(/^[a-z]*\n/i, '').replace(/\n$/, ''); out.push(`<div class="zx-code"><button type="button" class="zx-copy">Copy</button><pre><code>${code}</code></pre></div>`); return; }
      let list = null;
      for (const raw of part.split('\n')) {
        const line = raw.trimEnd();
        const ul = line.match(/^\s*[-*•]\s+(.*)/), ol = line.match(/^\s*\d+[.)]\s+(.*)/), h = line.match(/^#{1,4}\s+(.*)/);
        if (ul || ol) { const tag = ul ? 'ul' : 'ol'; if (!list || list.tag !== tag) { if (list) out.push(`</${list.tag}>`); out.push(`<${tag}>`); list = { tag }; } out.push(`<li>${inline((ul || ol)[1])}</li>`); continue; }
        if (list) { out.push(`</${list.tag}>`); list = null; }
        if (h) out.push(`<p class="zx-h">${inline(h[1])}</p>`); else if (line.trim()) out.push(`<p>${inline(line)}</p>`);
      }
      if (list) out.push(`</${list.tag}>`);
    });
    return out.join('');
  }

  const PAGE_NAMES = { '/': 'Home', '/2.0/': '2.0 Preview', '/downloads/': 'Downloads', '/faq/': 'FAQ', '/roadmap/': 'Roadmap', '/community/': 'Community', '/contact/': 'Contact', '/privacy/': 'Privacy', '/terms/': 'Terms', '/watch/': 'Watch', '/media/': 'Media kit' };
  function bubble(role, content, opts = {}) {
    empty.hidden = true;
    const el = document.createElement('article');
    el.className = 'zx-msg zx-' + role;
    if (role === 'user') el.textContent = content;
    else { el.innerHTML = `<div class="zx-md">${content ? md(content) : ''}</div>`; if (opts.sources?.length) sourcesFor(el, opts.sources); }
    body.append(el); body.scrollTop = body.scrollHeight;
    return el;
  }
  function sourcesFor(el, sources) {
    const s = document.createElement('div'); s.className = 'zx-sources';
    s.innerHTML = '<span>Sources</span>' + sources.map(x => `<a href="${esc(x.page)}">${esc(PAGE_NAMES[x.page] || x.title || x.page)}</a>`).join('');
    el.append(s);
  }
  function render() { body.querySelectorAll('.zx-msg').forEach(x => x.remove()); empty.hidden = history.length > 0; history.forEach((m, i) => { const el = bubble(m.role, m.content, { sources: m.sources }); if (m.role === 'assistant') addRate(el, i); }); }

  // ---- thumbs up / down, logged to D1 so unanswered or wrong answers can be fixed ----
  const ICON_UP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11v9H4v-9h3zm3 9h7.2a2 2 0 0 0 2-1.6l1.3-6A2 2 0 0 0 18.5 10H14V6.5A2.5 2.5 0 0 0 11.5 4L10 11v9z"/></svg>';
  const ICON_DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 13V4h3v9h-3zm-3-9H6.8a2 2 0 0 0-2 1.6l-1.3 6A2 2 0 0 0 5.5 14H10v3.5a2.5 2.5 0 0 0 2.5 2.5L14 13V4z"/></svg>';
  function addRate(el, idx) {
    const m = history[idx]; if (!m || !m.content || m.content === '_Stopped._') return;
    let q = ''; for (let i = idx - 1; i >= 0; i--) if (history[i].role === 'user') { q = history[i].content; break; }
    if (!q) return;
    const bar = document.createElement('div'); bar.className = 'zx-rate';
    const done = r => { bar.innerHTML = `<span class="zx-rate-done">${r === 'up' ? 'Thanks! Glad it helped.' : 'Thanks. This helps fix the answer.'}</span>`; };
    if (m.rated) { done(m.rated); el.append(bar); return; }
    bar.innerHTML = `<span>Helpful?</span><button type="button" class="zx-thumb" data-r="up" aria-label="Helpful">${ICON_UP}</button><button type="button" class="zx-thumb" data-r="down" aria-label="Not helpful">${ICON_DOWN}</button>`;
    const send = (rating, reason) => {
      m.rated = rating; save(); done(rating);
      fetch('/api/ai-feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, keepalive: true, body: JSON.stringify({ rating, reason, question: q, answer: m.content, page, sources: (m.sources || []).map(s => s.page), offline: !!m.offline }) }).catch(() => {});
    };
    bar.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.r === 'up') return send('up');
      if (t.dataset.r === 'down') { bar.innerHTML = '<span>What was wrong?</span>' + [['wrong', 'Wrong'], ['unanswered', "Didn't answer"], ['outdated', 'Out of date'], ['unclear', 'Unclear']].map(([k, l]) => `<button type="button" class="zx-reason" data-reason="${k}">${l}</button>`).join('') + '<button type="button" class="zx-reason zx-skip" data-reason="">Skip</button>'; return; }
      if ('reason' in t.dataset) send('down', t.dataset.reason || null);
    });
    el.append(bar);
  }

  body.addEventListener('click', async e => {
    const c = e.target.closest('.zx-copy'); if (c) { try { await navigator.clipboard.writeText(c.nextElementSibling.textContent); c.textContent = 'Copied ✓'; } catch { c.textContent = 'Select to copy'; } setTimeout(() => c.textContent = 'Copy', 1800); return; }
    const q = e.target.closest('[data-q]'); if (q) ask(q.dataset.q);
    const r = e.target.closest('[data-zx-retry]'); if (r) { r.closest('.zx-msg').remove(); const last = history.filter(m => m.role === 'user').pop(); if (last) { history.pop(); ask(last.content, true); } }
  });

  // ---- offline fallback: ranks the local knowledge file ----
  async function local(q) {
    if (!kb) { try { kb = await (await fetch('/data/assistant-kb.json', { cache: 'no-cache' })).json(); } catch { kb = {}; } }
    const v = document.documentElement.dataset.release || kb.version || 'the current beta';
    const s = q.toLowerCase(), a = kb.answers || {}, i = kb.install || {};
    if (/which|download|get|install.*windows|exe|right for me/.test(s) && !/linux|arch|deb|appimage/.test(s)) return os === 'linux' ? `On Linux, grab the **AppImage** (works on most distros), or the .deb / Arch package.\n\n[Open Downloads](/downloads/)` : os === 'windows' ? `On Windows 10/11, get the **Windows installer** (.exe). The beta is unsigned, so if SmartScreen appears pick **More info → Run anyway**.\n\n[Download for Windows](/thanks/?for=download&p=windows)` : `${a.chooseUnknown || 'Pick your platform on the Downloads page.'}\n\n[Open Downloads](/downloads/)`;
    if (/arch|pacman/.test(s)) return 'Arch Linux:\n```\n' + (i.arch || '') + '\n```';
    if (/deb|ubuntu|apt/.test(s)) return 'Debian / Ubuntu:\n```\n' + (i.debian || '') + '\n```';
    if (/linux|appimage/.test(s)) return 'AppImage:\n```\n' + (i.appimage || '') + '\n```';
    if (/checksum|sha|verify/.test(s)) return (a.checksum || '') + '\n\n[Release checksums](/api/latest)';
    if (/safe|virus|smartscreen|unsafe|security/.test(s)) return 'The beta installer is unsigned, which is why Windows SmartScreen warns about it. Every package has a published **SHA-256 checksum** so you can confirm the file is genuine. ' + (a.safety || '');
    if (/bug|crash|broke|error|report|log/.test(s)) return (a.reportBug || '') + '\n\n[Report a bug](/community/#feedback)';
    if (/version|latest|update/.test(s)) return `The latest public beta is **${v}**.\n\n[See the roadmap and changelog](/roadmap/)`;
    if (/roadmap|next|stable|plan/.test(s)) return (kb.roadmap || '') + '\n\n[Roadmap](/roadmap/)';
    if (/prism|multimc|modrinth|atlauncher|differ|compare/.test(s)) return kb.comparison || '';
    if (/contact|email|developer|discord/.test(s)) return 'Fastest help is the [Discord](https://discord.gg/C6Zd6HZ4ma). For email and private reports, see the [contact page](/contact/).';
    if (/size|big|mb/.test(s)) return a.size || '';
    return "I couldn't reach the AI just now, so I'm answering from the offline docs and don't have a match for that. Try the [FAQ](/faq/) or ask in the [Discord](https://discord.gg/C6Zd6HZ4ma).";
  }

  function setBusy(v) { busy = v; send.hidden = v; stop.hidden = !v; input.disabled = false; panel.classList.toggle('is-busy', v); status.textContent = v ? 'Thinking…' : "Answers from Zyro's docs"; }

  async function ask(q, isRetry) {
    q = (q || '').trim(); if (!q || busy) return;
    if (!isRetry || history[history.length - 1]?.role !== 'user') { history.push({ role: 'user', content: q }); bubble('user', q); }
    save();
    const el = bubble('assistant', ''); const mdEl = el.querySelector('.zx-md');
    mdEl.innerHTML = '<span class="zx-dots"><i></i><i></i><i></i></span>';
    setBusy(true); controller = new AbortController();
    let text = '', sources = [], usedLocal = false;
    try {
      const r = await fetch('/api/assistant', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })), page, os }), signal: controller.signal });
      if (!r.ok || !r.body) { const j = await r.json().catch(() => ({})); if (r.status === 429) throw Object.assign(new Error(j.error), { soft: true }); throw new Error('fallback'); }
      const reader = r.body.getReader(), dec = new TextDecoder(); let buf = '', frame = 0;
      for (;;) {
        const { done, value } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n'); buf = lines.pop();
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const d = line.slice(5).trim(); if (!d || d === '[DONE]') continue;
          try { const j = JSON.parse(d); if (j.sources) { sources = j.sources; if (j.version) document.documentElement.dataset.release = j.version; continue; } const t = j.response ?? j.choices?.[0]?.delta?.content ?? ''; if (t) text += t; } catch {}
        }
        if (!frame) frame = requestAnimationFrame(() => { frame = 0; mdEl.innerHTML = md(text) + '<span class="zx-caret"></span>'; body.scrollTop = body.scrollHeight; });
      }
      if (!text.trim()) throw new Error('fallback');
    } catch (err) {
      if (err.name === 'AbortError') { text = text || '_Stopped._'; }
      else if (err.soft) { text = err.message; }
      else { usedLocal = true; text = await local(q); sources = []; }
    }
    mdEl.innerHTML = md(text);
    if (sources.length) sourcesFor(el, sources);
    if (usedLocal) { const n = document.createElement('p'); n.className = 'zx-note'; n.innerHTML = 'Offline answer · <button type="button" data-zx-retry>Retry with AI</button>'; el.append(n); }
    history.push({ role: 'assistant', content: text, sources, offline: usedLocal }); save();
    addRate(el, history.length - 1);
    setBusy(false); body.scrollTop = body.scrollHeight;
  }

  // ---- open / close ----
  const isOpen = () => panel.classList.contains('is-open');
  function open(prompt) {
    panel.classList.add('is-open'); panel.setAttribute('aria-hidden', 'false'); launch.setAttribute('aria-expanded', 'true'); root.classList.add('is-open');
    try { sessionStorage.setItem(OPEN_KEY, '1'); } catch {}
    if (!body.querySelector('.zx-msg') && history.length) render();
    setTimeout(() => input.focus({ preventScroll: true }), 60);
    if (prompt) ask(prompt);
  }
  function shut() { panel.classList.remove('is-open', 'is-wide'); panel.setAttribute('aria-hidden', 'true'); launch.setAttribute('aria-expanded', 'false'); root.classList.remove('is-open'); try { sessionStorage.removeItem(OPEN_KEY); } catch {} launch.focus({ preventScroll: true }); }
  launch.addEventListener('click', () => isOpen() ? shut() : open());
  $('[data-zx-close]').addEventListener('click', shut);
  $('[data-zx-expand]').addEventListener('click', () => panel.classList.toggle('is-wide'));
  $('[data-zx-new]').addEventListener('click', () => { if (controller) controller.abort(); history = []; save(); render(); input.focus(); });
  stop.addEventListener('click', () => controller && controller.abort());
  const looksLikeLog = t => t.length > 600 && /(---- Minecraft Crash Report ----|Exception|Caused by:|\n\s*at [\w$.]+\(|\[ERROR GAME-EXIT\]|A fatal error has been detected)/.test(t);
  form.addEventListener('submit', e => { e.preventDefault(); const q = input.value; if (looksLikeLog(q)) { try { sessionStorage.setItem('zyro-crash-log', q); } catch {} location.href = '/crash-log/'; return; } input.value = ''; grow(); ask(q); });
  const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 140) + 'px'; };
  input.addEventListener('input', grow);
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen()) { shut(); return; }
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !document.querySelector('.zx-palette[open]')) { e.preventDefault(); open(); }
  });
  window.ZyroAI = { open, close: shut, ask: q => open(q) };
  window.dispatchEvent(new Event('zyro-ai-ready'));
  render();
  try { if (sessionStorage.getItem(OPEN_KEY) === '1' && matchMedia('(min-width: 761px)').matches) open(); } catch {}
  requestAnimationFrame(() => root.classList.add('is-ready'));
})();
