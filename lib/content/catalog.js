import { buildIslands } from "../star/plan.js";

export const EDITIONS = [
  { key: "renjiao", name: "人教版" },
  { key: "yuejiao", name: "粤教版" },
];

export const STAGES = {
  primary: { key: "primary", name: "小学" },
  junior: { key: "junior", name: "初中" },
};

export const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9];

const SUBJECTS = {
  primary: [
    { key: "chinese", name: "语文" },
    { key: "math", name: "数学" },
    { key: "english", name: "英语" },
    { key: "science", name: "科学" },
  ],
  junior: [
    { key: "chinese", name: "语文" },
    { key: "math", name: "数学" },
    { key: "english", name: "英语" },
    { key: "physics", name: "物理" },
    { key: "chemistry", name: "化学" },
    { key: "biology", name: "生物" },
    { key: "history", name: "历史" },
    { key: "geography", name: "地理" },
    { key: "politics", name: "道德与法治" },
  ],
};

export function stageOfGrade(grade) {
  if (grade >= 1 && grade <= 6) return STAGES.primary;
  if (grade >= 7 && grade <= 9) return STAGES.junior;
  return null;
}

export function subjectsFor(stageKey) {
  return SUBJECTS[stageKey] || [];
}

export function isValidEdition(key) {
  return EDITIONS.some((e) => e.key === key);
}

export function editionName(key) {
  return EDITIONS.find((e) => e.key === key)?.name || key;
}

export function gradeName(grade) {
  if (grade <= 6) return `小学${grade}年级`;
  return `初${"一二三"[grade - 7]}`;
}

// 人教版数学已接入 K12-KGraph 真实目录，其余学科仍是占位。
// id 规则保持稳定，后续接入真实内容时孩子的进度不会错位。
export function getCatalog(edition, grade, subject) {
  const stage = stageOfGrade(grade);
  if (!stage || !isValidEdition(edition)) return null;
  const sub = subjectsFor(stage.key).find((s) => s.key === subject);
  if (!sub) return null;

  const island = buildIslands(edition, grade).find((i) => i.subject === subject);
  if (!island) return null;

  return {
    edition,
    grade,
    stage: stage.key,
    subject,
    subjectName: sub.name,
    source: island.real ? "k12-kgraph" : "placeholder",
    units: island.units.map((u) => ({
      id: u.id,
      title: u.name,
      kps: u.kps.map((k) => ({ id: k.id, title: k.name })),
    })),
  };
}
