import { json } from "../../server/http.js";
import { requireChild } from "../../server/guard.js";
import { raiseStatus } from "../../server/progress.js";
import { nowIso } from "../../server/util.js";
import { buildIslands, stageOf } from "../../lib/star/plan.js";
import { makeQuestions } from "../../lib/star/lesson.js";
import mathQuestions from "../../lib/content/generated/math-questions.js";

// 每个单元一道"门题"：优先用真题，覆盖哪个知识点就点亮哪颗星。
function gateItems(edition, grade) {
  const items = [];
  for (const isl of buildIslands(edition, grade)) {
    for (const u of isl.units) {
      let realKp = null;
      let q = makeQuestions(u.id, 1)[0];
      for (const kp of u.kps) {
        const hit = (mathQuestions.byKp[kp.id] || [])[0];
        if (hit) {
          realKp = kp.id;
          q = hit;
          break;
        }
      }
      items.push({
        id: u.id,
        subject: isl.subject,
        subjectName: isl.name,
        unitName: u.name,
        kps: u.kps.map((k) => k.id),
        realKp,
        q,
      });
    }
  }
  return items;
}

async function isDone(db, childId, stage) {
  const row = await db
    .prepare("SELECT 1 AS x FROM diagnostics WHERE child_id = ? AND stage = ?")
    .bind(childId, stage)
    .first();
  return !!row;
}

export async function onRequestGet(context) {
  const { env, request } = context;
  const auth = await requireChild(request, env);
  if (auth instanceof Response) return auth;

  const { edition, grade } = auth.profile;
  if (await isDone(env.DB, auth.user.id, stageOf(grade))) {
    return json({ done: true, items: [] });
  }

  const items = gateItems(edition, grade).map((it) => ({
    id: it.id,
    subject: it.subject,
    subjectName: it.subjectName,
    unitName: it.unitName,
    q: it.q.q,
    options: it.q.options,
  }));
  return json({ done: false, items });
}

export async function onRequestPost(context) {
  const { env, request } = context;
  const auth = await requireChild(request, env);
  if (auth instanceof Response) return auth;

  const { edition, grade } = auth.profile;
  const stage = stageOf(grade);
  if (await isDone(env.DB, auth.user.id, stage)) {
    return json({ error: "本学段摸底已完成" }, 409);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "请求格式错误" }, 400);
  }
  const answers = body && typeof body.answers === "object" ? body.answers : {};

  const items = gateItems(edition, grade);
  let litStars = 0;
  for (const it of items) {
    if (Number(answers[it.id]) === it.q.answer) {
      // 真题能定位到具体知识点；找不到真题时退回到单元第一个知识点。
      const target = it.realKp || it.kps[0];
      if (target) {
        await raiseStatus(env.DB, auth.user.id, target, "lit", nowIso());
        litStars++;
      }
    }
  }

  await env.DB
    .prepare("INSERT INTO diagnostics (child_id, stage, done_at, lit_count) VALUES (?, ?, ?, ?)")
    .bind(auth.user.id, stage, nowIso(), litStars)
    .run();

  return json({
    litStars,
    totalStars: items.length,
    message: litStars > 0
      ? `摸底完成！点亮了 ${litStars} 颗星，去星图看看吧。`
      : "摸底完成！星图已经准备好了，从任意一颗星开始吧。",
  });
}
