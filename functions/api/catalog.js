import { json } from "../../server/http.js";
import { getCurrentUser } from "../../server/auth.js";
import { getCatalog } from "../../lib/content/catalog.js";

export async function onRequestGet({ request, env }) {
  const user = await getCurrentUser(request, env);
  if (!user) return json({ error: "未登录" }, 401);

  const url = new URL(request.url);
  const edition = url.searchParams.get("edition") || "";
  const grade = Number(url.searchParams.get("grade"));
  const subject = url.searchParams.get("subject") || "";

  const catalog = getCatalog(edition, grade, subject);
  if (!catalog) return json({ error: "暂无内容" }, 404);
  return json(catalog);
}
