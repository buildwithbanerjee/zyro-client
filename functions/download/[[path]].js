const FILES = {
  windows: { key: "win", filename: "ZyroClient-Windows-x64-Setup.exe" },
  arch: { key: "arch", filename: "zyro-client-x86_64.pkg.tar.zst" },
  deb: { key: "deb", filename: "zyro-client_amd64.deb" },
  appimage: { key: "appimage", filename: "ZyroClient.AppImage" }
};

const responseHeaders = {
  "cache-control": "public, max-age=60",
  "x-content-type-options": "nosniff"
};

function notFound() {
  return new Response("Download not found.\n", {
    status: 404,
    headers: { ...responseHeaders, "content-type": "text/plain; charset=utf-8" }
  });
}

// ---- Download analytics (privacy-minimal) ---------------------------------
// One row per installer request in D1 `download_events`. No IP address or
// raw user agent is stored. `visitor_day` is a truncated SHA-256 of
// (daily random salt + IP + user agent); the salt lives in D1 and is deleted
// after two days, so it only supports "approximate unique downloaders per day"
// and cannot be linked across days or back to an IP once the salt is gone.

function clientType(ua) {
  const s = String(ua || "");
  if (/zyro-analytics-check/i.test(s)) return "internal";
  if (/bot|crawl|spider|slurp|virustotal|preview|facebookexternalhit|headless/i.test(s)) return "bot";
  if (/scoop/i.test(s)) return "scoop";
  if (/curl|wget|powershell|aria2|python-requests|go-http|libwww|httpie/i.test(s)) return "cli";
  if (/mozilla/i.test(s)) return "browser";
  return "other";
}

async function visitorDay(env, request) {
  try {
    const day = new Date().toISOString().slice(0, 10);
    const fresh = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
    await env.DB.prepare("INSERT OR IGNORE INTO analytics_salts (day, salt) VALUES (?, ?)").bind(day, fresh).run();
    const row = await env.DB.prepare("SELECT salt FROM analytics_salts WHERE day = ?").bind(day).first();
    await env.DB.prepare("DELETE FROM analytics_salts WHERE day < date('now', '-1 day')").run();
    if (!row) return null;
    const ip = request.headers.get("cf-connecting-ip") || "";
    const ua = request.headers.get("user-agent") || "";
    const data = new TextEncoder().encode(row.salt + "|" + ip + "|" + ua);
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
    return Array.from(digest.slice(0, 8), b => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return null;
  }
}

async function servedVersion(env, version) {
  if (version !== "latest") return version;
  try {
    const meta = await env.DOWNLOADS.get("meta-latest", { type: "json" });
    return (meta && meta.version) || "latest";
  } catch {
    return "latest";
  }
}

async function logDownload(env, request, fields) {
  if (!env.DB) return;
  try {
    const ua = request.headers.get("user-agent") || "";
    const client = clientType(ua);
    const country = (request.cf && request.cf.country) || null;
    const hash = client === "internal" ? null : await visitorDay(env, request);
    const version = await servedVersion(env, fields.version);
    await env.DB.prepare(
      "INSERT INTO download_events (platform, requested_version, version, outcome, bytes, client, country, visitor_day) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(fields.platform, fields.version, version, fields.outcome, fields.bytes || 0, client, country, hash).run();
  } catch {
    // Analytics must never break a download.
  }
}

export async function onRequest({ request, env, params, waitUntil }) {
  if (!env.DOWNLOADS) {
    return new Response("Downloads storage is not configured.\n", {
      status: 503,
      headers: { ...responseHeaders, "content-type": "text/plain; charset=utf-8" }
    });
  }

  // Pages passes a [[path]] catch-all as an array of segments.
  const rawPath = Array.isArray(params.path) ? params.path.join("/") : String(params.path || "");
  const path = rawPath.split("/").filter(Boolean);
  if (path.length < 1 || path.length > 3) return notFound();

  const platform = FILES[path[0]];
  if (!platform) return notFound();

  let version = "latest";
  let checksum = false;

  if (path.length === 2) {
    if (path[1] === "sha256") checksum = true;
    else version = path[1];
  } else if (path.length === 3) {
    version = path[1];
    checksum = path[2] === "sha256";
    if (!checksum) return notFound();
  }

  if (version !== "latest" && !/^[0-9A-Za-z][0-9A-Za-z.+-]*$/.test(version)) {
    return notFound();
  }

  const key = checksum
    ? platform.key + "-" + (version === "latest" ? "latest" : version) + "-sha256"
    : platform.key + "-" + version;

  // Only installer GETs are analytics events; checksum and HEAD requests are not.
  const track = !checksum && request.method === "GET";

  const value = await env.DOWNLOADS.get(key, checksum ? { type: "text" } : { type: "stream" });
  if (value === null) {
    if (track) waitUntil(logDownload(env, request, { platform: path[0], version, outcome: "not_found", bytes: 0 }));
    return notFound();
  }

  const headers = new Headers(responseHeaders);
  if (checksum) {
    headers.set("content-type", "text/plain; charset=utf-8");
    return new Response(String(value).trim() + "\n", { headers });
  }

  headers.set("content-type", "application/octet-stream");
  headers.set("content-disposition", 'attachment; filename="' + platform.filename + '"');

  if (!track) return new Response(value, { headers });

  // Count bytes as they are streamed. "completed" means the whole file was
  // handed to the client connection; "incomplete" means the client cancelled
  // or the stream failed before the end.
  let bytes = 0;
  const counter = new TransformStream({
    transform(chunk, controller) {
      bytes += chunk.byteLength;
      controller.enqueue(chunk);
    }
  });
  const piped = value.pipeTo(counter.writable).then(
    () => logDownload(env, request, { platform: path[0], version, outcome: "completed", bytes }),
    () => logDownload(env, request, { platform: path[0], version, outcome: "incomplete", bytes })
  );
  waitUntil(piped);
  return new Response(counter.readable, { headers });
}
