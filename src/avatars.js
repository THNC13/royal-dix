// Player profile photos (Our Team). Stored in the same KV namespace as the photo album, under "a:<ball number>".
// Anyone with the link can add a player's first photo. To replace one, you need the private token from the phone that
// added it, or the team code (TEAM_CODE secret).
const MAX_BYTES = 1.5 * 1024 * 1024;
const json = (obj, status = 200, extra = {}) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...extra } });
function sniff(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  return null;
}
const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((x) => x.toString(16).padStart(2, "0")).join("");

export async function handleAvatars(request, env, url) {
  const kv = env.PHOTOS;
  if (!kv) return json({ error: "Profile photos aren't switched on yet." }, 503);
  const parts = url.pathname.split("/").filter(Boolean);   // ["api","avatars",ball?]
  const ball = parts[2];

  if (!ball) {
    if (request.method !== "GET") return json({ error: "Method not allowed" }, 405, { allow: "GET" });
    const list = await kv.list({ prefix: "a:", limit: 100 });
    const out = {};
    list.keys.forEach((k) => { out[k.name.slice(2)] = (k.metadata && k.metadata.ts) || 1; });
    return json({ avatars: out });
  }
  if (!/^[0-9]{1,3}$/.test(ball)) return json({ error: "Not found" }, 404);

  if (request.method === "GET") {
    const { value, metadata } = await kv.getWithMetadata("a:" + ball, { type: "arrayBuffer" });
    if (!value) return json({ error: "Not found" }, 404);
    return new Response(value, { headers: { "content-type": (metadata && metadata.type) || "image/jpeg", "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
  }
  if (request.method === "POST") {
    let form;
    try { form = await request.formData(); } catch { return json({ error: "Could not read the upload." }, 400); }
    const file = form.get("photo");
    if (!file || typeof file === "string") return json({ error: "No photo found." }, 400);
    if (file.size > MAX_BYTES) return json({ error: "That photo is too big." }, 413);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = sniff(bytes);
    if (!type) return json({ error: "Only JPG, PNG or WebP photos, please." }, 415);
    const existing = await kv.get("ak:" + ball);
    const tok = request.headers.get("x-edit-token"), code = request.headers.get("x-team-code");
    const had = await kv.get("a:" + ball, { type: "stream" });
    if (had) {
      let ok = false;
      if (existing && tok) ok = existing === (await sha(tok));
      if (!ok && code) ok = !!env.TEAM_CODE && code === env.TEAM_CODE;
      if (!ok) return json({ error: "This player already has a photo. Only the phone that added it, or the captain's team code, can change it." }, 401);
    }
    const token = crypto.randomUUID() + crypto.randomUUID();
    const ts = Date.now();
    await kv.put("ak:" + ball, await sha(token));
    await kv.put("a:" + ball, bytes, { metadata: { ts, type } });
    return json({ ok: true, token, ts }, 201);
  }
  return json({ error: "Method not allowed" }, 405, { allow: "GET, POST" });
}
