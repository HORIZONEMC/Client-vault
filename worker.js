const ALLOWED_ORIGIN = "https://horizonemc.github.io";
const MAX_FILE_SIZE = 50 * 1024 * 1024;

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}
function json(data, status, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...headers } });
}
async function verifyAdmin(request, env) {
  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return false;
  const response = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + encodeURIComponent(env.FIREBASE_API_KEY), {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: auth.slice(7) })
  });
  if (!response.ok) return false;
  const data = await response.json();
  return data.users?.[0]?.localId === env.ADMIN_UID;
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin);
    if (request.method === "OPTIONS") return origin === ALLOWED_ORIGIN ? new Response(null, { status: 204, headers }) : new Response(null, { status: 403 });
    const url = new URL(request.url);
    if (request.method === "POST" && url.pathname === "/upload") {
      if (origin !== ALLOWED_ORIGIN) return json({ error: "Origin not allowed." }, 403, headers);
      if (!(await verifyAdmin(request, env))) return json({ error: "Admin authentication failed." }, 401, headers);
      const length = Number(request.headers.get("Content-Length") || 0);
      if (length > MAX_FILE_SIZE) return json({ error: "Maximum file size is 50 MB." }, 413, headers);
      if (!request.body) return json({ error: "No file was received." }, 400, headers);
      const rawName = url.searchParams.get("name") || "download";
      const fileName = rawName.split(/[\\/]/).pop().replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "download";
      const key = "clients/" + crypto.randomUUID() + "/" + fileName;
      try {
        await env.CLIENTS_BUCKET.put(key, request.body, {
          httpMetadata: { contentType: request.headers.get("Content-Type") || "application/octet-stream", contentDisposition: 'attachment; filename="' + fileName + '"' },
          customMetadata: { originalName: fileName }
        });
      } catch (error) {
        return json({ error: "R2 upload failed. Check the bucket binding and account limits." }, 500, headers);
      }
      return json({ key, url: new URL("/download/" + key.split("/").map(encodeURIComponent).join("/"), request.url).toString() }, 200, headers);
    }
    if (request.method === "GET" && url.pathname.startsWith("/download/")) {
      let key;
      try { key = url.pathname.slice("/download/".length).split("/").map(decodeURIComponent).join("/"); } catch { return new Response("Not found", { status: 404 }); }
      if (!key.startsWith("clients/") || key.includes("..")) return new Response("Not found", { status: 404 });
      const object = await env.CLIENTS_BUCKET.get(key);
      if (!object) return new Response("Not found", { status: 404 });
      const responseHeaders = new Headers(headers);
      object.writeHttpMetadata(responseHeaders);
      responseHeaders.set("ETag", object.httpEtag);
      responseHeaders.set("Cache-Control", "public, max-age=3600");
      return new Response(object.body, { headers: responseHeaders });
    }
    return json({ error: "Not found." }, 404, headers);
  }
};
