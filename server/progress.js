// 知识点状态：new（未探索）→ learning（进行中）→ lit（点亮）→ mastered（掌握）。只升不降。
const RANK = { new: -1, learning: 0, lit: 1, mastered: 2 };

export async function getProgressMap(db, childId) {
  const { results } = await db
    .prepare("SELECT kp_id, status FROM kp_progress WHERE child_id = ?")
    .bind(childId)
    .all();
  const map = {};
  for (const r of results || []) map[r.kp_id] = r.status;
  return map;
}

export async function raiseStatus(db, childId, kpId, target, at) {
  const cur = await db
    .prepare("SELECT status FROM kp_progress WHERE child_id = ? AND kp_id = ?")
    .bind(childId, kpId)
    .first();
  const curStatus = cur ? cur.status : "new";
  if (RANK[target] <= RANK[curStatus]) return curStatus;

  await db
    .prepare(
      `INSERT INTO kp_progress (child_id, kp_id, status, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(child_id, kp_id) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at`
    )
    .bind(childId, kpId, target, at)
    .run();
  return target;
}

// islands 为带 status 的星图结构，返回成长树数据（无排名、无对比）
export function summarize(islands) {
  let total = 0, lit = 0, mastered = 0, unitsDone = 0, subjectsDone = 0;
  for (const isl of islands) {
    let subjLit = 0, subjTotal = 0;
    for (const u of isl.units) {
      let uLit = 0;
      for (const k of u.kps) {
        total++;
        subjTotal++;
        if (k.status === "lit" || k.status === "mastered") { lit++; uLit++; subjLit++; }
        if (k.status === "mastered") mastered++;
      }
      if (uLit === u.kps.length) unitsDone++;
    }
    if (subjLit === subjTotal) subjectsDone++;
  }
  const ratio = total ? lit / total : 0;
  const level = ratio === 0 ? "幼苗" : ratio < 0.25 ? "小树苗" : ratio < 0.6 ? "大树" : "森林";
  return { total, lit, mastered, leaves: lit, unitsDone, subjectsDone, level };
}
