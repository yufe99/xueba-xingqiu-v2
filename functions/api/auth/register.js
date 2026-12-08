import { json, readJson } from "../../../server/http.js";
import { hashPassword, createSession, sessionCookieHeader } from "../../../server/auth.js";
import { uid, nowIso, cleanText, isValidUsername, isValidPassword } from "../../../server/util.js";

export async function onRequestPost({ request, env }) {
  const body = await readJson(request);
  if (!body) return json({ error: "请求格式错误" }, 400);

  const role = body.role;
  const username = cleanText(body.username, 20);
  const password = String(body.password ?? "");
  const displayName = cleanText(body.displayName, 20);

  if (role !== "parent" && role !== "org") return json({ error: "注册身份不正确" }, 400);
  if (!isValidUsername(username)) return json({ error: "用户名为 4–20 位字母、数字或下划线" }, 400);
  if (!isValidPassword(password)) return json({ error: "密码为 6–32 位" }, 400);
  if (!displayName) return json({ error: "请填写昵称" }, 400);

  let orgId = null;
  let orgName = "";
  if (role === "org") {
    if (!env.ORG_INVITE_CODE || cleanText(body.inviteCode, 64) !== env.ORG_INVITE_CODE) {
      return json({ error: "机构邀请码错误" }, 403);
    }
    orgName = cleanText(body.orgName, 40);
    if (!orgName) return json({ error: "请填写机构名称" }, 400);
    orgId = uid();
  }

  const exists = await env.DB.prepare("SELECT 1 FROM users WHERE username = ?").bind(username).first();
  if (exists) return json({ error: "用户名已被使用" }, 409);

  const now = nowIso();
  const userId = uid();
  const passwordHash = await hashPassword(password);

  const stmts = [];
  if (orgId) {
    stmts.push(env.DB.prepare("INSERT INTO orgs (id, name, created_at) VALUES (?, ?, ?)").bind(orgId, orgName, now));
  }
  stmts.push(
    env.DB.prepare(
      "INSERT INTO users (id, role, username, password_hash, display_name, org_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).bind(userId, role, username, passwordHash, displayName, orgId, now)
  );
  await env.DB.batch(stmts);

  const token = await createSession(env, userId);
  return json({ ok: true, role }, 200, { "Set-Cookie": sessionCookieHeader(token) });
}
