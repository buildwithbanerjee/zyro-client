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

  const meta = await latest(context.env);
  const os = platformOf(context.request);
  const cta = CTA[os];
  const dl = DL_MAIN[os];

  let rewriter = new HTMLRewriter()
    .on('html', { element(e) { e.setAttribute('data-os', os); if (meta?.version) e.setAttribute('data-release', meta.version); } })
    .on('[data-os-download]', { element(e) { e.setAttribute('href', cta.href); e.setInnerContent(cta.text); e.setAttribute('data-ssr', ''); } });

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
