import { json, readJson } from "../../server/http.js";
import { getCurrentUser, hashPassword } from "../../server/auth.js";
import { uid, nowIso, cleanText, isValidUsername, isValidPassword } from "../../server/util.js";
import { GRADES, isValidEdition } from "../../lib/content/catalog.js";

export async function onRequestPost({ request, env }) {
  const user = await getCurrentUser(request, env);
  if (!user) return json({ error: "未登录" }, 401);
  if (user.role !== "parent") return json({ error: "只有家长可以添加孩子" }, 403);

  const body = await readJson(request);
  if (!body) return json({ error: "请求格式错误" }, 400);

  const displayName = cleanText(body.displayName, 20);
  const username = cleanText(body.username, 20);
  const password = String(body.password ?? "");
  const edition = String(body.edition ?? "");
  const grade = Number(body.grade);

  if (!displayName) return json({ error: "请填写孩子昵称" }, 400);
  if (!isValidUsername(username)) return json({ error: "用户名为 4–20 位字母、数字或下划线" }, 400);
  if (!isValidPassword(password)) return json({ error: "密码为 6–32 位" }, 400);
  if (!isValidEdition(edition)) return json({ error: "版本不正确" }, 400);
  if (!GRADES.includes(grade)) return json({ error: "年级不正确" }, 400);

  const exists = await env.DB.prepare("SELECT 1 FROM users WHERE username = ?").bind(username).first();
  if (exists) return json({ error: "用户名已被使用" }, 409);

  const id = uid();
  const now = nowIso();
  const passwordHash = await hashPassword(password);

  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO users (id, role, username, password_hash, display_name, created_at) VALUES (?, 'child', ?, ?, ?, ?)"
    ).bind(id, username, passwordHash, displayName, now),
    env.DB.prepare(
      "INSERT INTO children (id, parent_id, edition, grade, created_at) VALUES (?, ?, ?, ?, ?)"
    ).bind(id, user.id, edition, grade, now),
  ]);

  return json({ ok: true, id });
}
