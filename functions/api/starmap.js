import { json } from "../../server/http.js";
import { requireChild } from "../../server/guard.js";
import { getProgressMap, summarize } from "../../server/progress.js";
import { buildIslands, stageOf, gradeLabel, EDITION_NAMES } from "../../lib/star/plan.js";

const THREE_DAYS = 3 * 24 * 3600 * 1000;

export async function onRequestGet(context) {
  const { env, request } = context;
  const auth = await requireChild(request, env);
  if (auth instanceof Response) return auth;

  const { edition, grade } = auth.profile;
  const childId = auth.user.id;
  const stage = stageOf(grade);
  const map = await getProgressMap(env.DB, childId);

  const diag = await env.DB
    .prepare("SELECT stage FROM diagnostics WHERE child_id = ? AND stage = ?")
    .bind(childId, stage)
    .first();

  // 最近一次学习时间（进度或尝试记录中的最新值）
  const last = await env.DB
    .prepare(
      `SELECT MAX(t) AS last FROM (
         SELECT updated_at AS t FROM kp_progress WHERE child_id = ?
         UNION ALL
         SELECT created_at AS t FROM attempts WHERE child_id = ?
       )`
    )
    .bind(childId, childId)
    .first();
  const lastMs = last && last.last ? Date.parse(last.last) : null;
  // 超过 3 天没来：只显示"欢迎回来"，不扣任何东西
  const welcomeBack = !!lastMs && Date.now() - lastMs > THREE_DAYS;

  const islands = buildIslands(edition, grade).map((isl) => ({
    subject: isl.subject,
    name: isl.name,
    icon: isl.icon,
    units: isl.units.map((u) => ({
      id: u.id,
      name: u.name,
      kps: u.kps.map((k) => ({ id: k.id, name: k.name, status: map[k.id] || "new" })),
    })),
  }));

  return json({
    name: auth.user.display_name,
    edition,
    editionName: EDITION_NAMES[edition],
    grade,
    gradeLabel: gradeLabel(grade),
    stage,
    diagnosed: !!diag,
    welcomeBack,
    islands,
    growth: summarize(islands),
  });
}
