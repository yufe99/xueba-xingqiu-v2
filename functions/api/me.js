import { json } from "../../server/http.js";
import { getCurrentUser } from "../../server/auth.js";

export async function onRequestGet({ request, env }) {
  const user = await getCurrentUser(request, env);
  if (!user) return json({ error: "未登录" }, 401);

  const result = { user };

  if (user.role === "parent") {
    const { results } = await env.DB.prepare(
      `SELECT c.id, u.username, u.display_name, c.edition, c.grade
         FROM children c JOIN users u ON u.id = c.id
        WHERE c.parent_id = ?
        ORDER BY c.created_at`
    )
      .bind(user.id)
      .all();
    result.children = results.map((r) => ({
      id: r.id,
      username: r.username,
      displayName: r.display_name,
      edition: r.edition,
      grade: r.grade,
    }));
  }

  if (user.role === "child") {
    const row = await env.DB.prepare("SELECT edition, grade FROM children WHERE id = ?").bind(user.id).first();
    result.profile = row ? { edition: row.edition, grade: row.grade } : null;
  }

  if (user.role === "org" && user.orgId) {
    const row = await env.DB.prepare("SELECT name FROM orgs WHERE id = ?").bind(user.orgId).first();
    result.org = row ? { name: row.name } : null;
  }

  return json(result);
}
