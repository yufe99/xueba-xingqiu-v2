# 学霸星球 · xueba-xingqiu

面向孩子、家长和机构的学习平台。孩子进入「学霸星图」，一颗星一个知识点，
听讲解 → 自己讲 → 闯关 → 点亮；家长管理孩子账号，机构管理班级与作业。

这是 `yufe99/xueba-xingqiu` 的公开优化版。原仓库保持私有，本仓库在其代码基础上
接入真实知识点内容并继续迭代。

## 当前状态

| 模块 | 状态 |
|---|---|
| 家长 / 机构 / 孩子三角色登录 | 可用 |
| 学霸星图、成长树、主题（童话森林 / 探险地图 / 侦探解谜） | 可用 |
| 摸底冒险 | 可用，每单元一道门题，答对点亮对应知识点 |
| 知识点目录 | **人教版数学已接入真实数据：1-9 年级、1718 个知识点** |
| 讲解 | 人教版数学使用真实定义与例子；其余学科占位 |
| 题目 | 4 道真题可取；其余为明确标注的「示例题」，等待 AI 出题接入 |
| 错题本 / 家长学情报告 | 设计中 |

其他学科（语文、英语、科学、物理、化学、生物、历史、地理、道德与法治）目前是
占位目录。`lib/star/plan.js` 里的 `hasRealContent()` 控制哪些学科走真实数据。

## 数据来源

人教版数学知识点来自 [K12-KGraph](https://github.com/haolpku/K12-KGraph)（北京大学 PKU-DCAI 团队），
许可 **CC BY-NC-SA 4.0，不可商用**。在开始任何商业使用前请阅读 [DATA-LICENSE.md](DATA-LICENSE.md)。

代码为 MIT，见 [LICENSE](LICENSE)。

## 本地运行

需要 Node 22+。

```bash
npm install
npm run dev
```

访问 http://localhost:3000。首次使用需要注册家长账号，再添加孩子账号。

后端使用 Cloudflare Pages Functions + D1，数据库结构见 `migrations/`。
本地开发需要配置 D1 绑定（`env.DB`），或直接部署到 Cloudflare Pages。

## 重新生成内容数据

内容产物已提交在 `lib/content/generated/`，运行时不需要 Python。
只有更新图谱源数据时才需要重跑：

```bash
python3 scripts/build_content.py \
  --graph <path/to/math.json> \
  --exercises <path/to/math-exercises.json> \
  --out-dir lib/content/generated
```

生成包含两个模块：

- `math-topics.js`：按年级组织的单元与知识点，含定义、例子、先修关系
- `math-questions.js`：可结构化使用的真题，按 `kp_id` 索引

## 目录说明

```
app/                  页面（Next.js App Router）
components/           Shell、成长树、休息提醒
functions/api/        Cloudflare Pages Functions：登录、目录、摸底、星图、学习
lib/content/          学科目录与生成的内容数据
lib/star/             星图结构、知识点详情、主题词
migrations/           D1 数据库迁移
scripts/              内容数据转换脚本（离线用）
server/               鉴权、进度、HTTP 工具
```

## 进度模型

`new → learning → lit → mastered`，只升不降，见 `server/progress.js`。
与内容源无关，替换知识点数据时只要 `kp_id` 规则不变，孩子已有进度就不会错位。
