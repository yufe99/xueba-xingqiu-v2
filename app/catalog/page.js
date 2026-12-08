"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Shell from "../../components/Shell.js";
import { api } from "../../lib/api.js";
import {
  EDITION_NAMES,
  gradeLabel,
  subjectsOf,
  buildIslands,
} from "../../lib/star/plan.js";

export default function CatalogPage() {
  return (
    <Suspense fallback={<Shell><p className="meta">加载中…</p></Shell>}>
      <CatalogInner />
    </Suspense>
  );
}

function CatalogInner() {
  const sp = useSearchParams();
  const [role, setRole] = useState(null);
  const [edition, setEdition] = useState(sp.get("edition") || "renjiao");
  const [grade, setGrade] = useState(Number(sp.get("grade")) || 3);
  const [subject, setSubject] = useState(sp.get("subject") || "");

  const subjects = subjectsOf(grade);
  const activeSubject = subjects.some((s) => s.key === subject)
    ? subject
    : subjects[0].key;

  useEffect(() => {
    api("/api/me")
      .then((d) => setRole(d.user.role))
      .catch(() => {});
  }, []);

  function changeGrade(value) {
    const g = Number(value);
    setGrade(g);
    const list = subjectsOf(g);
    if (!list.some((s) => s.key === subject)) setSubject(list[0].key);
  }

  const island = buildIslands(edition, grade).find((i) => i.subject === activeSubject);

  return (
    <Shell>
      <h1>知识目录</h1>
      <p className="meta">
        按版本、年级、科目查看知识结构。人教版数学已接入真实知识点，其余学科正在补充。
      </p>

      <div className="card">
        <div className="form-grid">
          <select className="field" value={edition} onChange={(e) => setEdition(e.target.value)}>
            {Object.entries(EDITION_NAMES).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <select className="field" value={grade} onChange={(e) => changeGrade(e.target.value)}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => (
              <option key={g} value={g}>{gradeLabel(g)}</option>
            ))}
          </select>
          <select className="field" value={activeSubject} onChange={(e) => setSubject(e.target.value)}>
            {subjects.map((s) => (
              <option key={s.key} value={s.key}>{s.name}</option>
            ))}
          </select>
        </div>
      </div>

      {island && (
        <div className="card">
          <h3>{island.icon} {island.name} · {EDITION_NAMES[edition]} · {gradeLabel(grade)}</h3>

          {island.units.map((u) => (
            <div key={u.id} className="cat-unit">
              <div className="cat-unit-name">{u.name}</div>
              <div>
                {u.kps.map((k) => (
                  <span key={k.id} className="cat-kp">{k.name}</span>
                ))}
              </div>
            </div>
          ))}

          {role === "child" ? (
            <Link className="btn" href="/starmap">去学霸星图点亮它们</Link>
          ) : (
            <p className="meta">
              成长树和学霸星图在孩子账号中查看。
            </p>
          )}
        </div>
      )}
    </Shell>
  );
}
