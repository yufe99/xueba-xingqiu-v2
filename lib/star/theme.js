// 按年级选主题：1–3 年级童话森林，4–6 年级探险地图，初中侦探解谜。
export function themeOf(grade) {
  if (!grade) return "";
  if (grade <= 3) return "theme-forest";
  if (grade <= 6) return "theme-map";
  return "theme-detective";
}

// 同一套组件，按主题换用词
export const WORDS = {
  "theme-forest": { kp: "小星星", challenge: "小挑战", done: "亮起来啦" },
  "theme-map": { kp: "线索", challenge: "小挑战", done: "点亮了" },
  "theme-detective": { kp: "线索", challenge: "推理", done: "找到了证据" },
};
