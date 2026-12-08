import { json, readJson } from "../../../server/http.js";
import { verifyPassword, createSession, sessionCookieHeader } from "../../../server/auth.js";
import { cleanText } from "../../../server/util.js";

export async function onRequestPost({ request, env }) {
  const body = await readJson(request);
  const username = cleanText(body?.username, 20);
  const password = String(body?.password ?? "");
  if (!username || !password) return json({ error: "请输入用户名和密码" }, 400);

  const user = await env.DB.prepare("SELECT id, role, password_hash FROM users WHERE username = ?")
    .bind(username)
    .first();
  const ok = user && (await verifyPassword(password, user.password_hash));
  if (!ok) return json({ error: "用户名或密码错误" }, 401);

  const token = await createSession(env, user.id);
  return json({ ok: true, role: user.role }, 200, { "Set-Cookie": sessionCookieHeader(token) });
}
