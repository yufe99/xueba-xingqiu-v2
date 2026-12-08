# 数据来源与授权

本仓库包含两类内容，许可证不同，请分别遵守。

## 1. 代码

应用代码沿用 `xueba-xingqiu` 原仓库，见 [LICENSE](LICENSE)（MIT）。

## 2. 知识点图谱与题目数据

`lib/content/generated/` 中的数据由 `scripts/build_content.py` 从
[K12-KGraph](https://github.com/haolpku/K12-KGraph) 转换生成。

- 作者：Hao Liang 等，北京大学 PKU-DCAI 团队
- 论文：K12-KGraph: A Curriculum-Aligned Knowledge Graph for Benchmarking and Training Educational LLMs（NeurIPS 2026 Evaluations & Datasets Track）
- 许可：**CC BY-NC-SA 4.0**（署名 — 非商业性使用 — 相同方式共享）

**重要：**

- 个人学习、研究、非商业教学使用：可以，但必须署名，且衍生数据须以相同方式共享。
- **商业使用（付费课程、付费 App、机构收费服务等）：不可直接使用。**
  需联系原作者取得授权，或替换为自有 / 已获授权的数据源。
- 当前只转换了**数学**学科，覆盖小学一年级至初中三年级，共 1718 个知识点。

转换过程中做的改动：

- 只保留数学学科，按年级合并上下册，单元序号跨册连续。
- 为适配本项目的 `kp_id` 规则重新编号，并保留 `sourceId` 指回原始知识点。
- 只收录答案与选项结构完整的选择题作为真题；其余题目未纳入。
- `prerequisites_for` 边转换为 `prerequisites` 字段（只保留同批次转换成功的知识点）。

## 3. 其他学科

语文、英语、科学、物理、化学、生物、历史、地理、道德与法治目前仍为占位目录，
不包含第三方数据。后续接入时需在此文件补充各自的来源与授权。
