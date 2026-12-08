import { json } from "./http.js";

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function readSid(request) {
  const cookie = request.headers.get("Cookie") || "";
  const m = cookie.match(/(?:^|;\s*)sid=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

// 返回 { user } 或 Response（401 / 403）
export async function requireRole(request, env, roles) {
  const sid = readSid(request);
  if (!sid) return json({ error: "未登录" }, 401);

  const row = await env.DB.prepare(
    `SELECT u.id, u.role, u.display_name, s.expires_at
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?`
  ).bind(await sha256Hex(sid)).first();

  if (!row || Date.parse(row.expires_at) < Date.now()) {
    return json({ error: "未登录" }, 401);
  }
  if (!roles.includes(row.role)) return json({ error: "无权访问" }, 403);
  return { user: row };
}

// 返回 { user, profile: { edition, grade } } 或 Response
export async function requireChild(request, env) {
  const r = await requireRole(request, env, ["child"]);
  if (r instanceof Response) return r;
  const profile = await env.DB.prepare(
    "SELECT edition, grade FROM children WHERE id = ?"
  ).bind(r.user.id).first();
  if (!profile) return json({ error: "孩子档案不存在" }, 404);
  return { user: r.user, profile };
}
