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

export async function onRequest({ request, env, params }) {
  if (!env.DOWNLOADS) {
    return new Response("Downloads storage is not configured.\n", {
      status: 503,
      headers: { ...responseHeaders, "content-type": "text/plain; charset=utf-8" }
    });
  }

  const path = String(params.path || "").split("/").filter(Boolean);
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

  const value = await env.DOWNLOADS.get(key, checksum ? { type: "text" } : { type: "stream" });
  if (value === null) return notFound();

  const headers = new Headers(responseHeaders);
  if (checksum) {
    headers.set("content-type", "text/plain; charset=utf-8");
    return new Response(String(value).trim() + "\n", { headers });
  }

  headers.set("content-type", "application/octet-stream");
  headers.set("content-disposition", 'attachment; filename="' + platform.filename + '"');
  return new Response(value, { headers });
}
