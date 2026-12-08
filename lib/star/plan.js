// 星图结构：人教版数学已接入 K12-KGraph 真实知识点；其余学科暂时沿用占位目录。
// kp_id 规则保持稳定，替换内容时孩子已有进度不会错位。

import mathTopics from "../content/generated/math-topics.js";

export const EDITION_NAMES = { renjiao: "人教版", yuejiao: "粤教版" };

// 哪些学科已经接了真实内容
export function hasRealContent(edition, subject) {
  return edition === "renjiao" && subject === "math";
}

const PRIMARY = [
  { key: "chinese", name: "语文" },
  { key: "math", name: "数学" },
  { key: "english", name: "英语" },
  { key: "science", name: "科学" },
];

const JUNIOR = [
  { key: "chinese", name: "语文" },
  { key: "math", name: "数学" },
  { key: "english", name: "英语" },
  { key: "physics", name: "物理" },
  { key: "chemistry", name: "化学" },
  { key: "biology", name: "生物" },
  { key: "history", name: "历史" },
  { key: "geography", name: "地理" },
  { key: "politics", name: "道德与法治" },
];

export const SUBJECT_ICON = {
  chinese: "📖", math: "🔢", english: "🔤", science: "🔬",
  physics: "⚡", chemistry: "🧪", biology: "🌿",
  history: "🏛️", geography: "🗺️", politics: "⚖️",
};

export function stageOf(grade) {
  return grade <= 6 ? "primary" : "junior";
}

export function subjectsOf(grade) {
  return stageOf(grade) === "primary" ? PRIMARY : JUNIOR;
}

export function gradeLabel(grade) {
  return grade <= 6 ? `小学${grade}年级` : ["初一", "初二", "初三"][grade - 7];
}

export function buildIslands(edition, grade) {
  return subjectsOf(grade).map((s) => {
    const realUnits = hasRealContent(edition, s.key)
      ? (mathTopics.grades[String(grade)] || [])
      : null;

    const units = realUnits
      ? realUnits.map((u) => ({
          id: u.id,
          name: u.name,
          kps: u.kps.map((k) => ({ id: k.id, name: k.name })),
        }))
      : [1, 2].map((u) => {
          const unitId = `${edition}-g${grade}-${s.key}-u${u}`;
          return {
            id: unitId,
            name: `第${u}单元（待接入）`,
            kps: [1, 2, 3].map((k) => ({ id: `${unitId}-k${k}`, name: `线索 ${k}` })),
          };
        });

    return {
      subject: s.key,
      name: s.name,
      icon: SUBJECT_ICON[s.key],
      units,
      real: !!realUnits,
    };
  });
}

export function flatKps(edition, grade) {
  const out = [];
  for (const isl of buildIslands(edition, grade)) {
    for (const u of isl.units) {
      for (const k of u.kps) {
        out.push({
          id: k.id,
          name: k.name,
          subject: isl.subject,
          subjectName: isl.name,
          unitId: u.id,
          unitName: u.name,
        });
      }
    }
  }
  return out;
}

// 真实知识点的定义、例子、先修（占位学科返回 null）
export function topicDetail(edition, grade, kpId) {
  if (!hasRealContent(edition, "math")) return null;
  for (const u of mathTopics.grades[String(grade)] || []) {
    const hit = u.kps.find((k) => k.id === kpId);
    if (hit) return { ...hit, unitName: u.name, unitId: u.id };
  }
  return null;
}

export function findKp(edition, grade, kpId) {
  const list = flatKps(edition, grade);
  const i = list.findIndex((k) => k.id === kpId);
  if (i < 0) return null;
  return {
    ...list[i],
    next: list[i + 1] ? list[i + 1].id : null,
    ...(topicDetail(edition, grade, kpId) || {}),
  };
}
