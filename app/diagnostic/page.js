"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Shell from "../../components/Shell.js";
import { api } from "../../lib/api.js";

export default function DiagnosticPage() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/api/diagnostic")
      .then(setData)
      .catch((e) => setErr(e.message));
  }, []);

  const items = data?.items || [];
  const cur = items[i];
  const answeredAll = items.length > 0 && items.every((it) => answers[it.id] !== undefined);

  async function submit() {
    setBusy(true);
    setErr("");
    try {
      setResult(await api("/api/diagnostic", { method: "POST", body: { answers } }));
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  let body;
  if (!data && !err) {
    body = <p className="meta">加载中…</p>;
  } else if (result) {
    body = (
      <div className="card lr-card pop">
        <div className="lr-big">🌟</div>
        <h3>摸底完成</h3>
        <p>{result.message}</p>
        <p className="meta">点亮了 {result.litStars} / {result.totalStars} 颗星</p>
        <Link className="btn" href="/starmap">去星图看看</Link>
      </div>
    );
  } else if (data?.done) {
    body = (
      <div className="card">
        <p>本学段的摸底已经完成啦。</p>
        <Link className="btn" href="/starmap">回到星图</Link>
      </div>
    );
  } else if (!started) {
    body = (
      <div className="card lr-card">
        <h3>准备好了吗？</h3>
        <p className="meta">
          共 {items.length} 道门题，每个单元一道。答对的题会点亮它对应的那颗星；答错不扣分，也不会被记录。
        </p>
        <button className="btn" onClick={() => setStarted(true)}>开始摸底</button>
      </div>
    );
  } else if (cur) {
    body = (
      <>
        <div className="sm2-bar">
          <i style={{ width: `${Math.round(((i + 1) / items.length) * 100)}%` }} />
        </div>
        <div className="card lr-card" key={cur.id}>
          <p className="lr-count">
            {cur.subjectName} · {cur.unitName} · {i + 1} / {items.length}
          </p>
          <p className="q-text">{cur.q}</p>
          {cur.options.map((opt, oi) => (
            <button
              key={oi}
              className={`opt ${answers[cur.id] === oi ? "on" : ""}`}
              onClick={() => setAnswers({ ...answers, [cur.id]: oi })}
            >
              {opt}
            </button>
          ))}
          <div className="actions">
            {i > 0 && <button className="btn ghost" onClick={() => setI(i - 1)}>上一题</button>}
            {i + 1 < items.length ? (
              <button
                className="btn"
                disabled={answers[cur.id] === undefined}
                onClick={() => setI(i + 1)}
              >
                下一题
              </button>
            ) : (
              <button className="btn" disabled={!answeredAll || busy} onClick={submit}>
                {busy ? "点亮中…" : "完成摸底"}
              </button>
            )}
          </div>
        </div>
      </>
    );
  }

  return (
    <Shell>
      <h1>摸底冒险</h1>
      {err && <div className="warn">{err}</div>}
      {body}
    </Shell>
  );
}
