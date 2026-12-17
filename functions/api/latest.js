export async function onRequestGet({ env }) {
  if (!env.DOWNLOADS) {
    return new Response(JSON.stringify({ error: "Downloads storage is not configured." }), {
      status: 503,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
    });
  }

  const value = await env.DOWNLOADS.get("meta-latest");
  if (value === null) {
    return new Response(JSON.stringify({ error: "No published downloads yet." }), {
      status: 404,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
    });
  }

  try {
    const metadata = JSON.parse(value);
    return new Response(JSON.stringify(metadata), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "public, max-age=60",
        "x-content-type-options": "nosniff"
      }
    });
  } catch {
    return new Response(JSON.stringify({ error: "Download metadata is invalid." }), {
      status: 502,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
    });
  }
}
