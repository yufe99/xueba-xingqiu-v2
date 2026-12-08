"""把 xgteacher 的 K12-KGraph 数学图谱转换成学霸星球可用的内容 JSON。

只用 Python 标准库。转换产物提交到 lib/content/generated/，运行时不需要 Python。

用法：
    python3 scripts/build_content.py --graph <math.json> --exercises <math-exercises.json> --out-dir lib/content/generated

数据授权：K12-KGraph，CC BY-NC-SA 4.0，不可商用，详见 DATA-LICENSE.md。
"""
import argparse
import json
import os
import re

SUBJECT = "math"
EDITION = "renjiao"
CHOICE_ANSWER = re.compile(r"^[ABCD]$")
OPTION_SPLIT = re.compile(r"\n\s*[（(]\s*([ABCD])\s*[）)]\s*")
BOOK_RE = re.compile(r"math_(\d)([ab])_rjb")


def grade_of(book_id):
    m = BOOK_RE.fullmatch(book_id)
    return int(m.group(1)) if m else None


def build_topics(graph):
    """按年级合并上下册，单元序号跨册连续，知识点 id 规则与 lib/star/plan.js 一致。"""
    chapter_of = {}
    for book in graph["books"]:
        for ch in book["chapters"]:
            chapter_of[ch["id"]] = (book["id"], ch)

    nodes = graph["nodes"]
    prereq = {}
    for edge in graph["edges"]:
        if len(edge) >= 3 and edge[2] == "prerequisites_for":
            # edge[0] 是 edge[1] 的先修
            prereq.setdefault(edge[1], []).append(edge[0])

    grades = {}
    id_map = {}
    for book in graph["books"]:
        grade = grade_of(book["id"])
        if not grade or not (1 <= grade <= 9):
            continue
        units = grades.setdefault(grade, [])
        for ch in book["chapters"]:
            unit_no = len(units) + 1
            unit_id = f"{EDITION}-g{grade}-{SUBJECT}-u{unit_no}"
            kps = []
            for node_id, node in nodes.items():
                if node.get("chapter") != ch["id"]:
                    continue
                kp_no = len(kps) + 1
                kp_id = f"{unit_id}-k{kp_no}"
                id_map[node_id] = kp_id
                kps.append({
                    "id": kp_id,
                    "name": node.get("name") or "未命名知识点",
                    "definition": node.get("definition") or "",
                    "examples": node.get("examples") or [],
                    "importance": node.get("importance") or "",
                    "sourceId": node_id,
                    "prerequisiteIds": prereq.get(node_id, []),
                })
            # 跳过没有知识点的章节（如「总复习」）
            if kps:
                units.append({
                    "id": unit_id,
                    "name": ch["name"],
                    "sourceId": ch["id"],
                    "bookId": book["id"],
                    "kps": kps,
                })

    # 把先修的图谱 id 换成人脑可读的学霸星球 kp id（只保留同级已转换的）
    for units in grades.values():
        for u in units:
            for kp in u["kps"]:
                kp["prerequisites"] = [id_map[x] for x in kp.pop("prerequisiteIds") if x in id_map]

    return {
        "schema": "xueba-topics/1",
        "subject": SUBJECT,
        "edition": EDITION,
        "source": "K12-KGraph (CC BY-NC-SA 4.0)",
        "grades": {str(g): grades[g] for g in sorted(grades)},
    }, id_map


def parse_choice(exercise):
    """只收答案确实是单个 A/B/C/D、且题干能拆出四个选项的题。"""
    ans = str(exercise.get("answer") or "").strip()
    if not CHOICE_ANSWER.fullmatch(ans):
        return None
    stem = exercise.get("stem") or ""
    parts = OPTION_SPLIT.split(stem)
    if len(parts) < 9:  # 题干 + 4 组 (字母, 文本)
        return None
    q = parts[0].strip()
    q = re.sub(r"^选择题\s*[.．、]\s*", "", q).strip()
    options = [parts[i + 1].strip() for i in range(1, 9, 2)]
    if len(options) != 4 or any(not o for o in options):
        return None
    if q.count("\n") > 30 or len(q) > 2500:
        return None  # 题干过长/结构复杂，不适合当前单选题页面
    return {
        "q": q,
        "options": options,
        "answer": "ABCD".index(ans),
        "analysis": exercise.get("analysis") or "",
        "sourceId": exercise.get("id"),
        "type": "选择题",
    }


def build_questions(exercises, id_map):
    by_kp = {}
    stats = {"total": 0, "usable": 0}
    for ex in exercises:
        stats["total"] += 1
        item = parse_choice(ex)
        if not item:
            continue
        kps = [id_map[n] for n in ex.get("nodes", []) if n in id_map]
        if not kps:
            continue
        stats["usable"] += 1
        for kp_id in kps:
            by_kp.setdefault(kp_id, []).append(item)
    return {
        "schema": "xueba-questions/1",
        "source": "K12-KGraph 课后习题 (CC BY-NC-SA 4.0)",
        "note": "仅收录答案与选项结构完整的真题；其余知识点需由 AI 实时出题。",
        "stats": stats,
        "byKp": by_kp,
    }


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--graph", required=True)
    p.add_argument("--exercises", required=True)
    p.add_argument("--out-dir", required=True)
    a = p.parse_args()

    graph = json.load(open(a.graph, encoding="utf-8"))
    exercises = json.load(open(a.exercises, encoding="utf-8"))["exercises"]
    topics, id_map = build_topics(graph)
    questions = build_questions(exercises, id_map)

    os.makedirs(a.out_dir, exist_ok=True)
    outputs = {}
    for name, data in [("math-topics", topics), ("math-questions", questions)]:
        path = os.path.join(a.out_dir, name + ".js")
        with open(path, "w", encoding="utf-8") as f:
            # ESM 模块：Next.js / Cloudflare Functions 都能直接 import
            f.write("// 由 scripts/build_content.py 生成，请勿手改。数据来源见 DATA-LICENSE.md。\n")
            f.write("export default ")
            json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
            f.write(";\n")
        outputs[name] = os.path.getsize(path)

    # 同时留一份 JSON，方便外部工具直接读取
    with open(os.path.join(a.out_dir, "math-topics.json"), "w", encoding="utf-8") as f:
        json.dump(topics, f, ensure_ascii=False, separators=(",", ":"))

    counts = {g: sum(len(u["kps"]) for u in us) for g, us in topics["grades"].items()}
    print(json.dumps({
        "ok": True,
        "nodes": len(id_map),
        "byGrade": counts,
        "questions": questions["stats"],
        "bytes": outputs,
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
