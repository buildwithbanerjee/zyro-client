/* Crash log explainer: client-side redaction, streaming explanation from /api/crash. */
(() => {
  const $ = s => document.querySelector(s);
  const form = $('#cl-form'), ta = $('#cl-log'), drop = $('#cl-drop'), file = $('#cl-file'), go = $('#cl-go'), status = $('#cl-status'), count = $('#cl-count');
  const result = $('#cl-result'), factsEl = $('#cl-facts'), sigEl = $('#cl-signals'), answer = $('#cl-answer');
  if (!form) return;
  const MAX = 400000;
  let controller = null, lastText = '', lastFacts = null;

  const redact = s => s
    .replace(/(--accessToken|--session|--uuid|--xuid|--clientId)\s+\S+/gi, '$1 [redacted]')
    .replace(/(accessToken|access_token|refresh_token|session(?:Id)?)["'=:\s]+[A-Za-z0-9._\-]{12,}/gi, '$1=[redacted]')
    .replace(/eyJ[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-]{5,}/g, '[redacted-token]')
    .replace(/([A-Za-z]:\\Users\\)[^\\\s]+/gi, '$1<user>')
    .replace(/(\/home\/|\/Users\/)[^\/\s]+/g, '$1<user>')
    .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '<ip>')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '<email>');

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const inline = s => s.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/)[^)\s]+)\)/g, (_, t, u) => `<a href="${u}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener noreferrer"' : ''}>${t}</a>`);
  function md(src) {
    const out = []; let list = null;
    esc(src).split(/```/).forEach((part, i) => {
      if (i % 2) { out.push(`<div class="zx-code"><pre><code>${part.replace(/^[a-z]*\n/i, '')}</code></pre></div>`); return; }
      for (const raw of part.split('\n')) {
        const line = raw.trimEnd(), ul = line.match(/^\s*[-*•]\s+(.*)/), ol = line.match(/^\s*\d+[.)]\s+(.*)/);
        if (ul || ol) { const tag = ul ? 'ul' : 'ol'; if (!list || list !== tag) { if (list) out.push(`</${list}>`); out.push(`<${tag}>`); list = tag; } out.push(`<li>${inline((ul || ol)[1])}</li>`); continue; }
        if (list) { out.push(`</${list}>`); list = null; }
        if (line.trim()) out.push(`<p>${inline(line.replace(/^#{1,4}\s+/, ''))}</p>`);
      }
      if (list) { out.push(`</${list}>`); list = null; }
    });
    return out.join('');
  }

  const updateCount = () => { const n = ta.value.length; count.textContent = n ? `${(n / 1024).toFixed(n > 10240 ? 0 : 1)} KB · ${ta.value.split('\n').length} lines` : ''; };
  ta.addEventListener('input', updateCount);
  async function loadFile(f) {
    if (!f) return;
    if (f.size > MAX) { status.textContent = 'That file is over 400 KB. Open it and paste the crash report section, or the last few hundred lines.'; status.classList.add('err'); return; }
    ta.value = await f.text(); updateCount(); status.textContent = `Loaded ${f.name}.`; status.classList.remove('err');
  }
  file.addEventListener('change', () => loadFile(file.files[0]));
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('is-over'); }));
  drop.addEventListener('drop', e => loadFile(e.dataTransfer.files[0]));

  $('#cl-sample').addEventListener('click', () => {
    ta.value = `---- Minecraft Crash Report ----\n// Who set us up the TNT?\n\nTime: 2026-12-19 21:14:03\nDescription: Initializing game\n\njava.lang.RuntimeException: Mixin transformation of net.minecraft.class_310 failed\n\tat net.fabricmc.loader.impl.launch.knot.KnotClassDelegate.getPostMixinClassByteArray(KnotClassDelegate.java:427)\n\tat net.fabricmc.loader.impl.launch.knot.KnotClassDelegate.tryLoadClass(KnotClassDelegate.java:323)\nCaused by: org.spongepowered.asm.mixin.transformer.throwables.MixinTransformerError: An unexpected critical error was encountered\nCaused by: org.spongepowered.asm.mixin.injection.throwables.InvalidInjectionException: Critical injection failure: @Inject annotation on onRender could not find any targets matching 'render' in net.minecraft.class_310. Using refmap examplezoom-refmap.json [PREINJECT Applicator Phase -> examplezoom.mixins.json:MinecraftClientMixin from mod examplezoom -> Parse]\n\n-- System Details --\nDetails:\n\tMinecraft Version: 1.21.1\n\tOperating System: Windows 11 (amd64) version 10.0\n\tJava Version: 21.0.5, Eclipse Adoptium\n\tFabric Mods: \n\t\tfabric-api: Fabric API 0.107.0+1.21.1\n\t\tfabricloader: Fabric Loader 0.16.9\n\t\texamplezoom: Example Zoom 1.4.0+1.20.4\n\t\tsodium: Sodium 0.6.0+mc1.21.1\n\tSuspected Mods: Example Zoom (examplezoom)\n`;
    updateCount(); ta.focus();
  });

  function showFacts(f) {
    const chips = [['Log', f.kind], ['Minecraft', f.minecraft], ['Loader', f.loader], ['Java', f.java], ['Mods', f.mods ? String(f.mods) : null], ['Exit code', f.exitCode], ['Suspected', f.suspects && f.suspects.join(', ')]].filter(x => x[1]);
    factsEl.innerHTML = chips.map(([k, v]) => `<span class="cl-chip${k === 'Suspected' ? ' warn' : ''}"><b>${esc(k)}</b>${esc(v)}</span>`).join('');
    sigEl.innerHTML = (f.signatures || []).map(s => `<div class="cl-sig"><strong>${esc(s.title)}</strong><span>${esc(s.fix)}</span></div>`).join('');
  }
  function fallbackText(f) {
    const s = (f.signatures || [])[0];
    if (!s) return `**What happened**\nThe AI is unavailable right now and none of the known crash patterns matched.\n\n**What to try**\n1. Look at the first line that starts with \`Caused by\` or the exception${f.exception ? ` (\`${f.exception.slice(0, 120)}\`)` : ''}.\n2. Remove or update any mod named in the first few \`at\` lines.\n3. Share the log in the Zyro Discord or [report a bug](/community/#feedback).`;
    return `**What happened**\n${s.title}.\n\n**How to fix it**\n1. ${s.fix}\n2. Relaunch the instance.\n\n**If that doesn't work**\nShare the log in the Zyro Discord or [report a bug](/community/#feedback).`;
  }

  function setBusy(v) { go.disabled = v; go.setAttribute('aria-busy', String(v)); go.innerHTML = v ? '<span class="spinner" aria-hidden="true"></span> Reading your log…' : 'Explain my crash'; }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const raw = ta.value.trim();
    status.classList.remove('err');
    if (raw.length < 40) { status.textContent = 'Paste a full crash report or log first. That looks too short.'; status.classList.add('err'); ta.setAttribute('aria-invalid', 'true'); ta.focus(); return; }
    ta.removeAttribute('aria-invalid');
    const log = redact(raw.slice(-MAX));
    status.textContent = '';
    result.hidden = false; factsEl.innerHTML = ''; sigEl.innerHTML = ''; answer.innerHTML = '<span class="zx-dots"><i></i><i></i><i></i></span>';
    result.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    setBusy(true); controller = new AbortController(); lastText = ''; lastFacts = null;
    try {
      const r = await fetch('/api/crash', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ log }), signal: controller.signal });
      const type = r.headers.get('content-type') || '';
      if (!type.includes('event-stream')) {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || 'Could not analyse the log.');
        lastFacts = j.facts; showFacts(j.facts); lastText = fallbackText(j.facts); answer.innerHTML = md(lastText) + '<p class="cl-note">Offline analysis: the AI was not reachable, so this comes from Zyro\'s known crash patterns.</p>';
        return;
      }
      const reader = r.body.getReader(), dec = new TextDecoder(); let buf = '', frame = 0;
      for (;;) {
        const { done, value } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true }); const lines = buf.split('\n'); buf = lines.pop();
        for (const line of lines) {
          if (!line.startsWith('data:')) continue; const d = line.slice(5).trim(); if (!d || d === '[DONE]') continue;
          try { const j = JSON.parse(d); if (j.facts) { lastFacts = j.facts; showFacts(j.facts); continue; } const t = j.response ?? j.choices?.[0]?.delta?.content ?? ''; if (t) lastText += t; } catch {}
        }
        if (!frame) frame = requestAnimationFrame(() => { frame = 0; answer.innerHTML = md(lastText) + '<span class="zx-caret"></span>'; });
      }
      if (!lastText.trim()) { lastText = fallbackText(lastFacts || {}); }
      answer.innerHTML = md(lastText);
    } catch (err) {
      if (err.name === 'AbortError') return;
      answer.innerHTML = `<p class="cl-error">${esc(err.message && err.message !== 'Failed to fetch' ? err.message : 'Could not reach the server. Check your connection and try again.')}</p>`;
    } finally { setBusy(false); }
  });

  $('#cl-copy').addEventListener('click', async e => { try { await navigator.clipboard.writeText(lastText); e.target.textContent = 'Copied ✓'; } catch { e.target.textContent = 'Select the text to copy'; } setTimeout(() => e.target.textContent = 'Copy explanation', 1800); });
  $('#cl-reset').addEventListener('click', () => { if (controller) controller.abort(); result.hidden = true; ta.value = ''; updateCount(); ta.focus(); scrollTo({ top: 0 }); });
  $('#cl-ask').addEventListener('click', () => {
    const f = lastFacts || {};
    const q = `I used the crash log explainer. ${f.signatures && f.signatures[0] ? 'It says: ' + f.signatures[0].title + '.' : ''} ${f.minecraft ? 'Minecraft ' + f.minecraft + '.' : ''} ${f.loader ? f.loader + '.' : ''} What should I check next?`.replace(/\s+/g, ' ').trim();
    const open = () => window.ZyroAI && window.ZyroAI.open(q);
    if (window.ZyroAI) open(); else { window.__zyroLoadAssistant && window.__zyroLoadAssistant(); addEventListener('zyro-ai-ready', open, { once: true }); }
  });

  // Hand-off from the Zyro AI chat when someone pastes a log there
  try { const handed = sessionStorage.getItem('zyro-crash-log'); if (handed) { sessionStorage.removeItem('zyro-crash-log'); ta.value = handed; updateCount(); requestAnimationFrame(() => form.requestSubmit()); } } catch {}
})();
