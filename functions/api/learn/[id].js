import { json } from "../../../server/http.js";
import { requireChild } from "../../../server/guard.js";
import { getProgressMap, raiseStatus } from "../../../server/progress.js";
import { nowIso, uid } from "../../../server/util.js";
import { findKp } from "../../../lib/star/plan.js";
import { makeExplain, makeQuestions, makeRiddle } from "../../../lib/star/lesson.js";
import mathQuestions from "../../../lib/content/generated/math-questions.js";

// 真题优先；不足 3 道时用示例题补足，并在返回里标明，不冒充真题库。
function questionsFor(kp) {
  const real = (mathQuestions.byKp[kp.id] || []).slice(0, 3).map((q) => ({ ...q, placeholder: false }));
  const fake = makeQuestions(kp.id, Math.max(0, 3 - real.length))
    .map((q) => ({ ...q, placeholder: true }));
  return [...real, ...fake];
}

function explainFor(kp) {
  if (!kp.definition) return makeExplain(kp.name);
  const parts = [`${kp.name}：${kp.definition}`];
  if (kp.examples && kp.examples.length) {
    parts.push(`举个例子：${kp.examples.slice(0, 2).join("；")}`);
  }
  parts.push("现在用自己的话讲一遍：这个知识点说的是什么？能举个例子吗？");
  return parts;
}

// 进入知识点：返回讲解与题目（不含答案）
export async function onRequestGet(context) {
  const { env, request, params } = context;
  const auth = await requireChild(request, env);
  if (auth instanceof Response) return auth;

  const { edition, grade } = auth.profile;
  const kp = findKp(edition, grade, params.id);
  if (!kp) return json({ error: "知识点不存在" }, 404);

  const map = await getProgressMap(env.DB, auth.user.id);
  if (!map[kp.id]) {
    await raiseStatus(env.DB, auth.user.id, kp.id, "learning", nowIso());
  }

  const qs = questionsFor(kp);
  return json({
    id: kp.id,
    name: kp.name,
    subject: kp.subjectName,
    unit: kp.unitName,
    grade,
    real: !!kp.definition,
    realQuestions: qs.filter((q) => !q.placeholder).length,
    explain: explainFor(kp),
    questions: qs.map((q) => ({ q: q.q, options: q.options, placeholder: q.placeholder })),
    status: map[kp.id] || "learning",
    next: kp.next,
  });
}

// 提交答案：服务端判分、更新状态、记录一次尝试
export async function onRequestPost(context) {
  const { env, request, params } = context;
  const auth = await requireChild(request, env);
  if (auth instanceof Response) return auth;

  const { edition, grade } = auth.profile;
  const kp = findKp(edition, grade, params.id);
  if (!kp) return json({ error: "知识点不存在" }, 404);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "请求格式错误" }, 400);
  }

  const qs = questionsFor(kp);
  const answers = Array.isArray(body?.answers) ? body.answers : [];
  if (answers.length !== qs.length) return json({ error: "请先完成全部题目" }, 400);

  let correct = 0;
  const results = qs.map((q, i) => {
    if (Number(answers[i]) === q.answer) {
      correct++;
      return { ok: true };
    }
    return { ok: false, hint: q.hint, answer: q.options[q.answer] };
  });
  const total = qs.length;

  // 2 题对点亮，3 题全对掌握（不扣分、不限次）
  const target = correct === total ? "mastered" : correct >= 2 ? "lit" : null;
  let status = (await getProgressMap(env.DB, auth.user.id))[kp.id] || "learning";
  if (target) {
    status = await raiseStatus(env.DB, auth.user.id, kp.id, target, nowIso());
  }

  await env.DB
    .prepare("INSERT INTO attempts (id, child_id, kp_id, correct, total, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(uid(), auth.user.id, kp.id, correct, total, nowIso())
    .run();

  return json({
    correct,
    total,
    results,
    passed: correct >= 2,
    status,
    next: kp.next,
    riddle: makeRiddle(kp.name),
  });
}
