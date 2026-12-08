"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Shell from "../../components/Shell.js";
import GrowthTree from "../../components/GrowthTree.js";
import { api } from "../../lib/api.js";

const ICON = { new: "🌫️", learning: "✨", lit: "⭐", mastered: "🌟" };
const LABEL = { new: "迷雾中", learning: "探索中", lit: "已点亮", mastered: "已掌握" };

export default function StarmapPage() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api("/api/starmap").then(setData).catch((e) => setErr(e.message));
  }, []);

  if (err) return <Shell><div className="warn">{err}</div></Shell>;
  if (!data) return <Shell><p className="meta">星图加载中…</p></Shell>;

  const next = findNext(data.islands);

  return (
    <Shell>
      <h1>学霸星图</h1>
      <p className="meta">{data.name} · {data.editionName} · {data.gradeLabel}</p>

      {data.welcomeBack && (
        <div className="card welcome">
          <h3>欢迎回来！</h3>
          <p>星星都还在这里等你。不用补什么，从你想去的那一颗开始就好。</p>
        </div>
      )}

      <GrowthTree growth={data.growth} />

      {!data.diagnosed && (
        <div className="card">
          <h3>第一次来？先玩一次摸底冒险</h3>
          <p className="meta">
            几道小门题，答对的题会点亮对应的星星。答错没关系，不扣分，也不会被记录。
          </p>
          <Link className="btn" href="/diagnostic">开始摸底冒险</Link>
        </div>
      )}

      {next && (
        <div className="card sm2-next">
          <div>
            <div className="meta">下一颗星</div>
            <strong>{next.name}</strong>
            <div className="meta">{next.subjectName} · {next.unitName}</div>
          </div>
          <Link className="btn" href={`/learn?id=${encodeURIComponent(next.id)}`}>出发</Link>
        </div>
      )}

      <div className="meta legend">
        {Object.keys(ICON).map((k) => (
          <span key={k} className="legend-item">{ICON[k]} {LABEL[k]}</span>
        ))}
      </div>

      {data.islands.map((isl) => (
        <Island key={isl.subject} isl={isl} />
      ))}
    </Shell>
  );
}

function Island({ isl }) {
  const all = isl.units.flatMap((u) => u.kps);
  const lit = all.filter((k) => k.status === "lit" || k.status === "mastered").length;
  const pct = all.length ? Math.round((lit / all.length) * 100) : 0;

  return (
    <section className="sm2-island">
      <div className="sm2-island-head">
        <h3>{isl.icon} {isl.name}</h3>
        <span className="meta">{lit}/{all.length} 颗星</span>
      </div>
      <div className="sm2-bar"><i style={{ width: pct + "%" }} /></div>

      {isl.units.map((u) => (
        <div key={u.id} className="sm2-unit">
          <div className="sm2-unit-name">{u.name}</div>
          <div className="sm2-path">
            {u.kps.map((k) => (
              <Link
                key={k.id}
                href={`/learn?id=${encodeURIComponent(k.id)}`}
                className={`sm2-node ${k.status}`}
              >
                <span className="ic">{ICON[k.status]}</span>
                <span>{k.name}</span>
                <small>{LABEL[k.status]}</small>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

function findNext(islands) {
  for (const isl of islands) {
    for (const u of isl.units) {
      for (const k of u.kps) {
        if (k.status === "new" || k.status === "learning") {
          return { ...k, subjectName: isl.name, unitName: u.name };
        }
      }
    }
  }
  return null;
}
