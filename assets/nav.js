/* Zyro navigation: sliding desktop indicator, full-screen mobile menu and a Ctrl/Cmd+K command palette. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const path = location.pathname;
  const header = $('header');
  if (!header) return;

  // ---- make sure every page has the Guides link (pages added in other PRs may predate it) ----
  const dl = $('.navlinks a[data-route="/downloads/"]');
  if (dl && !$('.navlinks a[data-route="/guides/"]')) { const g = document.createElement('a'); g.dataset.route = '/guides/'; g.href = '/guides/'; g.textContent = 'Guides'; dl.after(g); }
  const mdl = $('.mnav-link[data-route="/downloads/"]');
  if (mdl && !$('.mnav-link[data-route="/guides/"]')) { const g = document.createElement('a'); g.className = 'mnav-link'; g.dataset.route = '/guides/'; g.href = '/guides/'; g.innerHTML = '<b>04</b>Guides<small>Install, mods and fixes</small>'; mdl.after(g); $$('.mnav-link b').forEach((b, i) => b.textContent = String(i + 1).padStart(2, '0')); }

  // ---- current page (already set in HTML; this keeps it right on any page) ----
  $$('header a[data-route]').forEach(a => { const r = a.dataset.route; const on = r === '/' ? path === '/' : path.startsWith(r); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });

  // ---- sliding indicator ----
  const links = $('.navlinks'), glider = $('.nav-glider');
  if (links && glider) {
    const place = a => { if (!a) { glider.style.opacity = '0'; return; } const lr = links.getBoundingClientRect(), r = a.getBoundingClientRect(); glider.style.opacity = '1'; glider.style.width = r.width + 'px'; glider.style.transform = `translateX(${r.left - lr.left}px)`; };
    const current = () => $('a[data-section].is-active', links) || $('a[aria-current="page"]', links);
    links._place = () => place(current());
    requestAnimationFrame(() => { links.classList.add('no-anim'); place(current()); requestAnimationFrame(() => links.classList.remove('no-anim')); });
    $$('a', links).forEach(a => { a.addEventListener('mouseenter', () => place(a)); a.addEventListener('focus', () => place(a)); });
    links.addEventListener('mouseleave', () => place(current()));
    addEventListener('resize', () => place(current()), { passive: true });
  }
  // shrink header on scroll
  const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const menu = $('.menu'), mobile = $('.mobile-nav');
  let menuT; const setMenu = v => { if (!menu || !mobile) return; clearTimeout(menuT); mobile.classList.toggle('open', v); menu.setAttribute('aria-expanded', String(v)); menu.setAttribute('aria-label', v ? 'Close menu' : 'Open menu'); if (v) document.documentElement.classList.add('menu-open'); else menuT = setTimeout(() => document.documentElement.classList.remove('menu-open'), 260); };
  if (menu && mobile) {
    menu.addEventListener('click', () => setMenu(!mobile.classList.contains('open')));
    $$('a', mobile).forEach(a => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape' && mobile.classList.contains('open')) { setMenu(false); menu.focus(); } });
    matchMedia('(min-width: 1021px)').addEventListener?.('change', e => e.matches && setMenu(false));
  }

  // ---- homepage section links (Features / Tour / FAQ): scroll-spy + smooth jump ----
  const sectionLinks = $$('a[data-section]');
  if (sectionLinks.length) {
    const ids = [...new Set(sectionLinks.map(a => a.dataset.section))];
    const targets = ids.map(id => document.getElementById(id)).filter(Boolean);
    let activeId = null;
    const setActive = id => {
      if (id === activeId) return; activeId = id;
      sectionLinks.forEach(a => { const on = a.dataset.section === id; a.classList.toggle('is-active', on); if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
      const home = $('.navlinks a[data-route="/"]'); if (home) { if (id) home.removeAttribute('aria-current'); else home.setAttribute('aria-current', 'page'); }
      if (links && links._place) links._place();
    };
    const spy = () => {
      const line = (header.getBoundingClientRect().bottom || 72) + innerHeight * 0.25;
      let id = null;
      for (const t of targets) { const r = t.getBoundingClientRect(); if (r.top <= line && r.bottom > line) id = t.id; }
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) { const last = targets[targets.length - 1]; if (last && last.getBoundingClientRect().top < innerHeight) id = last.id; }
      setActive(id);
    };
    let ticking = false;
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; spy(); }); } }, { passive: true });
    addEventListener('resize', spy, { passive: true });
    spy();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    sectionLinks.forEach(a => a.addEventListener('click', e => {
      const t = document.getElementById(a.dataset.section); if (!t) return;
      e.preventDefault();
      if (typeof setMenu === 'function') { setMenu(false); document.documentElement.classList.remove('menu-open'); }
      requestAnimationFrame(() => {
        t.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
        history.replaceState(null, '', '#' + t.id);
        setActive(t.id);
        t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
      });
    }));
  }

  // ---- command palette ----
  const ITEMS = [
    { t: 'Home', d: 'Overview, screenshots and install', u: '/', k: 'start landing' },
    { t: '2.0 Preview', d: 'The redesigned launcher, feature by feature', u: '/2.0/', k: 'features new ui' },
    { t: 'Guides', d: 'Install, import, mod loaders and common errors', u: '/guides/', k: 'help how to tutorial docs documentation' },
    { t: 'Guide: Install Zyro', d: 'Windows, Linux and macOS step by step', u: '/guides/install/', k: 'setup smartscreen scoop appimage deb arch' },
    { t: 'Guide: Move from Prism or CurseForge', d: 'Bring your mods, worlds and settings over', u: '/guides/import/', k: 'prism multimc curseforge migrate import modpack mrpack' },
    { t: 'Guide: Fabric, Quilt, NeoForge and Forge', d: 'Pick a loader and add mods', u: '/guides/mod-loaders/', k: 'fabric forge quilt neoforge mods loader' },
    { t: 'Guide: Common errors', d: 'Fixes for crashes and install problems', u: '/guides/common-errors/', k: 'error crash java memory fix problem' },
    { t: 'Downloads', d: 'Windows, Linux and macOS packages', u: '/downloads/', k: 'install exe appimage deb arch get' },
    { t: 'All packages', d: 'Every format with checksums', u: '/downloads/#all-packages', k: 'sha256 checksum verify files' },
    { t: 'macOS preview', d: 'Experimental .dmg build', u: '/downloads/#macos', k: 'mac apple dmg' },
    { t: 'Roadmap & changelog', d: "What shipped and what's next", u: '/roadmap/', k: 'changelog release notes updates plan' },
    { t: 'Changelog', d: 'Every release, updated automatically (RSS too)', u: '/changelog/', k: 'releases versions what is new rss updates notes' },
    { t: 'FAQ', d: 'Answers to common questions', u: '/faq/', k: 'help questions' },
    { t: 'Community', d: 'Discord and beta testing', u: '/community/', k: 'discord testers' },
    { t: 'Report a bug', d: 'Send your OS, what happened and logs', u: '/community/#feedback', k: 'bug crash issue feedback logs error' },
    { t: 'Crash log explainer', d: 'Paste a crash log and Zyro AI explains the fix', u: '/crash-log/', k: 'crash log error crashed exception fix mixin java' },
    { t: 'Zyro Watch', d: 'Videos from the creator network', u: '/watch/', k: 'video youtube' },
    { t: 'Screenshots', d: 'See the launcher in action', u: '/#proof', k: 'images proof pictures' },
    { t: 'Benchmarks', d: 'Measured performance', u: '/#benchmarks', k: 'performance speed ram' },
    { t: 'Install with Scoop', d: 'Windows package manager', u: '/#scoop', k: 'scoop powershell' },
    { t: 'Contact', d: 'Email, Discord and security reports', u: '/contact/', k: 'email support developer' },
    { t: 'Media kit', d: 'Logos and brand assets', u: '/media/', k: 'logo press brand' },
    { t: 'Privacy', d: 'What the site collects (no cookies)', u: '/privacy/', k: 'data cookies policy' },
    { t: 'Terms', d: 'Terms of use', u: '/terms/', k: 'legal' },
    { t: 'Join the Discord', d: 'Opens discord.gg', u: 'https://discord.gg/C6Zd6HZ4ma', k: 'chat community', ext: 1 },
    { t: 'Copy Scoop install command', d: 'scoop bucket add zyro … && scoop install zyro-client', a: 'copy', v: 'scoop bucket add zyro https://github.com/buildwithbanerjee/zyro-scoop\nscoop install zyro-client', k: 'windows command' }
  ];
  const dlg = document.createElement('dialog');
  dlg.className = 'zx-palette';
  dlg.setAttribute('aria-label', 'Search Zyro');
  dlg.innerHTML = `<div class="zp-box"><div class="zp-input"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input type="text" placeholder="Search pages or ask Zyro AI…" aria-label="Search" autocomplete="off" spellcheck="false" role="combobox" aria-controls="zp-list" aria-expanded="true"><kbd>Esc</kbd></div><ul class="zp-list" id="zp-list" role="listbox"></ul><div class="zp-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>/</kbd> Zyro AI</span></div></div>`;
  document.body.append(dlg);
  const qi = $('input', dlg), list = $('.zp-list', dlg);
  let shown = [], active = 0;
  const score = (item, q) => {
    if (!q) return 1;
    const hay = (item.t + ' ' + item.d + ' ' + (item.k || '')).toLowerCase(); let s = 0;
    for (const w of q.toLowerCase().split(/\s+/).filter(Boolean)) {
      if (item.t.toLowerCase().startsWith(w)) s += 6; else if (hay.includes(w)) s += 3;
      else { let i = 0; for (const ch of w) { i = hay.indexOf(ch, i); if (i < 0) return 0; i++; } s += 1; }
    }
    return s;
  };
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function draw() {
    const q = qi.value.trim();
    shown = ITEMS.map(i => ({ i, s: score(i, q) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).map(x => x.i).slice(0, 9);
    if (q) shown.unshift({ t: `Ask Zyro AI: “${q}”`, d: 'Get an answer from the docs', a: 'ai', v: q, ai: 1 });
    else shown.unshift({ t: 'Ask Zyro AI', d: 'Questions about installing, features or problems', a: 'ai', v: '', ai: 1 });
    active = Math.min(active, shown.length - 1);
    list.innerHTML = shown.map((x, n) => `<li role="option" id="zp-${n}" aria-selected="${n === active}" data-n="${n}" class="${x.ai ? 'zp-ai' : ''}"><span class="zp-ic">${x.ai ? '<i class="zx-orb zx-orb-xs"><i></i></i>' : x.a === 'copy' ? '⧉' : x.ext ? '↗' : '→'}</span><span class="zp-txt"><strong>${esc(x.t)}</strong><small>${esc(x.d)}</small></span></li>`).join('');
    qi.setAttribute('aria-activedescendant', 'zp-' + active);
  }
  function run(x) {
    if (!x) return;
    if (x.a === 'ai') { dlg.close(); const go = () => window.ZyroAI && window.ZyroAI.open(x.v || undefined); if (window.ZyroAI) go(); else { window.__zyroLoadAssistant && window.__zyroLoadAssistant(); addEventListener('zyro-ai-ready', go, { once: true }); } return; }
    if (x.a === 'copy') { navigator.clipboard?.writeText(x.v).then(() => { const li = $(`[data-n="${active}"] small`, list); if (li) li.textContent = 'Copied to clipboard ✓'; setTimeout(() => dlg.close(), 650); }); return; }
    dlg.close();
    if (x.ext) window.open(x.u, '_blank', 'noopener'); else location.href = x.u;
  }
  const openPalette = () => { if (dlg.open) return; setMenu(false); qi.value = ''; active = 0; draw(); dlg.showModal(); qi.focus(); };
  qi.addEventListener('input', () => { active = 0; draw(); });
  qi.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % shown.length; draw(); $(`[data-n="${active}"]`, list)?.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + shown.length) % shown.length; draw(); $(`[data-n="${active}"]`, list)?.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter') { e.preventDefault(); run(shown[active]); }
  });
  list.addEventListener('click', e => { const li = e.target.closest('li'); if (li) { active = +li.dataset.n; run(shown[active]); } });
  list.addEventListener('mousemove', e => { const li = e.target.closest('li'); if (li && +li.dataset.n !== active) { active = +li.dataset.n; $$('li', list).forEach(x => x.setAttribute('aria-selected', String(+x.dataset.n === active))); } });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  $$('[data-palette]').forEach(b => b.addEventListener('click', openPalette));
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); dlg.open ? dlg.close() : openPalette(); } });
  $$('[data-ask-ai]').forEach(b => b.addEventListener('click', () => { setMenu(false); run({ a: 'ai', v: '' }); }));
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  $$('.nav-search kbd').forEach(k => k.textContent = mac ? '⌘K' : 'Ctrl K');

  // ---- back/forward cache: never show a stale page state ----
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    setMenu(false); if (dlg.open) dlg.close();
    $$('[aria-busy="true"]').forEach(el => { el.removeAttribute('aria-busy'); if ('disabled' in el) el.disabled = false; });
  });
})();
