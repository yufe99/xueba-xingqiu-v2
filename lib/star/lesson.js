// 占位内容（阶段 C）。阶段 D 接入题库与讲解 API 后替换实现，保持函数签名不变。
// 答案只在服务端使用，不下发到前端。

function hash(text) {
let h = 0;
for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
return h;
}

export function makeExplain(name) {
return [
`这里将显示「${name}」的讲解。`,
"阶段 D 接入讲解接口后，这里会是分步骤的讲解、例子和小结。",
"讲解会一段一段出现，读完一段再点继续。",
];
}

export function makeQuestions(seedId, n = 3) {
const list = [];
for (let i = 0; i < n; i++) {
list.push({
q: `请选出正确的选项（阶段 D 替换为题库题目）`,
options: ["选项 A（占位）", "选项 B（占位）", "选项 C（占位）"],
answer: hash(`${seedId}#${i}`) % 3,
hint: "再读一遍讲解里的关键词，再试一次。（占位提示）",
});
}
return list;
}

// 没解开的谜：每次闯关结束都留一个，不催促，只是一个下次的钩子
export function makeRiddle(name) {
return `「${name}」还藏着一个没解开的小谜题。下次来的时候，我们一起把它解开。（占位）`;
}
