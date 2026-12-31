// NLC GLR Resources — upload helper for lesson videos and course cover images (Neon Function).
// The website is static, so it can't hold storage keys. This small function
// checks the caller is a signed-in ADMIN, then returns a one-time upload form
// for one file in the public "videos" bucket. It can also delete a video the
// site uploaded earlier. Deployed once per branch (dev and main).
import { createHash, createHmac } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";

const BUCKET = "videos";
const MAX_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB per video
const KINDS = {
  video: { folder: "lessons", max: MAX_BYTES, types: { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov", "video/x-m4v": "m4v" } as Record<string, string>,
    wrongType: "Use an MP4, WebM or MOV video file.", tooBig: "That video is over 2 GB. Shrink it or use a link instead." },
  cover: { folder: "covers", max: 10 * 1024 * 1024, types: { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as Record<string, string>,
    wrongType: "Use a JPG, PNG or WebP image.", tooBig: "That image is over 10 MB. Save it smaller and try again." },
};
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ?? "https://yhwhdesign.github.io,http://localhost:3000")
  .split(",").map((s) => s.trim()).filter(Boolean);

const env = (k: string) => process.env[k] ?? "";
const endpoint = env("AWS_ENDPOINT_URL_S3").replace(/\/$/, "");
const region = env("AWS_REGION") || "us-east-2";
const publicBase = `${endpoint}/${BUCKET}/`;
const jwks = createRemoteJWKSet(new URL(env("NEON_AUTH_JWKS_URL")));
const issuer = new URL(env("NEON_AUTH_BASE_URL")).origin;

// ---- AWS Signature V4 (just the two calls we need) ----
const hmac = (key: Buffer | string, data: string) => createHmac("sha256", key).update(data).digest();
const sha256 = (data: string) => createHash("sha256").update(data).digest("hex");
function stamp() {
  const iso = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); // 20261231T180000Z
  return { amzDate: iso, day: iso.slice(0, 8) };
}
function signingKey(day: string) {
  return hmac(hmac(hmac(hmac("AWS4" + env("AWS_SECRET_ACCESS_KEY"), day), region), "s3"), "aws4_request");
}

// RFC 3986 encoding, as SigV4 wants it
const enc = (v: string) => encodeURIComponent(v).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());

/** A one-time PUT address for one object (expires in 1 hour). Only "host" is signed, so the
 *  browser can send the file with any Content-Type header. */
export function presignPut(key: string, now = new Date()) {
  const iso = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const day = iso.slice(0, 8);
  const u = new URL(`${endpoint}/${BUCKET}/${key.split("/").map(enc).join("/")}`);
  const scope = `${day}/${region}/s3/aws4_request`;
  const params: Record<string, string> = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${env("AWS_ACCESS_KEY_ID")}/${scope}`,
    "X-Amz-Date": iso,
    "X-Amz-Expires": "3600",
    "X-Amz-SignedHeaders": "host",
  };
  const token = env("AWS_SESSION_TOKEN");
  if (token) params["X-Amz-Security-Token"] = token;
  const query = Object.keys(params).sort().map((k) => `${enc(k)}=${enc(params[k])}`).join("&");
  const canonical = ["PUT", u.pathname, query, `host:${u.host}`, "", "host", "UNSIGNED-PAYLOAD"].join("\n");
  const toSign = ["AWS4-HMAC-SHA256", iso, scope, sha256(canonical)].join("\n");
  const sig = hmac(signingKey(day), toSign).toString("hex");
  return `${u.origin}${u.pathname}?${query}&X-Amz-Signature=${sig}`;
}

async function deleteObject(key: string) {
  const { amzDate, day } = stamp();
  const u = new URL(`${endpoint}/${BUCKET}/${key.split("/").map(encodeURIComponent).join("/")}`);
  const token = env("AWS_SESSION_TOKEN");
  const headers: Record<string, string> = {
    host: u.host, "x-amz-content-sha256": "UNSIGNED-PAYLOAD", "x-amz-date": amzDate,
    ...(token ? { "x-amz-security-token": token } : {}),
  };
  const names = Object.keys(headers).sort();
  const canonical = ["DELETE", u.pathname, "", ...names.map((n) => `${n}:${headers[n]}`), "", names.join(";"), "UNSIGNED-PAYLOAD"].join("\n");
  const scope = `${day}/${region}/s3/aws4_request`;
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonical)].join("\n");
  const sig = hmac(signingKey(day), toSign).toString("hex");
  const { host: _h, ...send } = headers;
  const res = await fetch(u, {
    method: "DELETE",
    headers: { ...send, authorization: `AWS4-HMAC-SHA256 Credential=${env("AWS_ACCESS_KEY_ID")}/${scope}, SignedHeaders=${names.join(";")}, Signature=${sig}` },
  });
  if (!res.ok && res.status !== 404) throw new Error(`delete failed ${res.status}`);
}

// ---- Who is calling? A signed-in admin only ----
async function isAdmin(request: Request): Promise<boolean> {
  const h = request.headers.get("authorization") ?? "";
  if (!h.toLowerCase().startsWith("bearer ")) return false;
  const jwt = h.slice(7);
  try {
    const { payload } = await jwtVerify(jwt, jwks, { issuer });
    if (!payload.sub) return false;
    // Ask the Data API as that user (row security lets people read their own profile).
    const res = await fetch(`${env("NEON_DATA_API_URL").replace(/\/$/, "")}/profiles?select=role&user_id=eq.${encodeURIComponent(payload.sub)}`,
      { headers: { authorization: `Bearer ${jwt}`, accept: "application/json" } });
    if (!res.ok) return false;
    const rows = (await res.json()) as { role?: string }[];
    return rows[0]?.role === "admin";
  } catch {
    return false;
  }
}

function cors(origin: string | null): Record<string, string> {
  return {
    ...(origin && ALLOWED_ORIGINS.includes(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
    "Access-Control-Allow-Headers": "authorization, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
  };
}

const handler = {
  async fetch(request: Request): Promise<Response> {
    const origin = request.headers.get("origin");
    const headers = cors(origin);
    const reply = (body: unknown, status = 200) => Response.json(body, { status, headers });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (request.method === "GET") return reply({ ok: true, service: "nlc-glr upload" });
    if (request.method !== "POST") return reply({ error: "Use POST." }, 405);
    if (origin && !ALLOWED_ORIGINS.includes(origin)) return reply({ error: "This site isn't allowed to upload." }, 403);
    if (!(await isAdmin(request))) return reply({ error: "Only admins can upload videos. Sign out, sign back in, and try again." }, 401);

    let body: { action?: string; kind?: string; contentType?: string; size?: number; url?: string };
    try { body = await request.json(); } catch { return reply({ error: "Bad request." }, 400); }

    if (body.action === "delete") {
      const url = String(body.url ?? "");
      if (!url.startsWith(publicBase + "lessons/") && !url.startsWith(publicBase + "covers/")) return reply({ ok: true, skipped: true });
      await deleteObject(url.slice(publicBase.length));
      return reply({ ok: true });
    }

    const kind = body.kind === "cover" ? KINDS.cover : KINDS.video;
    const type = String(body.contentType ?? "");
    const ext = kind.types[type];
    if (!ext) return reply({ error: kind.wrongType }, 400);
    if (typeof body.size === "number" && body.size > kind.max) return reply({ error: kind.tooBig }, 400);
    const key = `${kind.folder}/${crypto.randomUUID()}.${ext}`;
    return reply({ method: "PUT", uploadUrl: presignPut(key), contentType: type, publicUrl: publicBase + key });
  },
};
export default handler;
