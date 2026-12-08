"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Shell from "../../components/Shell.js";
import { api } from "../../lib/api.js";
import { themeOf, WORDS } from "../../lib/star/theme.js";

export default function LearnPage() {
  return (
    <Suspense fallback={<Shell><p className="meta">线索加载中…</p></Shell>}>
      <LearnInner />
    </Suspense>
  );
}

function LearnInner() {
  const id = useSearchParams().get("id");
  const [lesson, setLesson] = useState(null);
  const [err, setErr] = useState("");
  const [phase, setPhase] = useState("explain"); // explain | challenge | result
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) {
      setErr("缺少知识点编号");
      return;
    }
    api(`/api/learn/${encodeURIComponent(id)}`)
      .then(setLesson)
      .catch((e) => setErr(e.message));
  }, [id]);

  if (!lesson) {
    return (
      <Shell>
        {err ? (
          <>
            <div className="warn">{err}</div>
            <Link className="btn ghost" href="/starmap">回到星图</Link>
          </>
        ) : (
          <p className="meta">线索加载中…</p>
        )}
      </Shell>
    );
  }

  const words = WORDS[themeOf(lesson.grade)] || WORDS["theme-map"];
  const q = lesson.questions[i];
  const stepIdx = phase === "explain" ? 0 : phase === "challenge" ? 1 : 2;
  const total = phase === "explain" ? lesson.explain.length : lesson.questions.length;
  const pct = phase === "result" ? 100 : Math.round(((i + 1) / total) * 100);

  function nextExplain() {
    if (i + 1 < lesson.explain.length) {
      setI(i + 1);
    } else {
      setPhase("challenge");
      setI(0);
    }
  }

  function pick(oi) {
    setAnswers((a) => {
      const n = [...a];
      n[i] = oi;
      return n;
    });
  }

  async function submit(finalAnswers) {
    setBusy(true);
    setErr("");
    try {
      const r = await api(`/api/learn/${encodeURIComponent(id)}`, {
        method: "POST",
        body: { answers: finalAnswers },
      });
      setResult(r);
      setPhase("result");
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  function nextQuestion() {
    if (i + 1 < lesson.questions.length) setI(i + 1);
    else submit(answers);
  }

  function retry() {
    setAnswers([]);
    setI(0);
    setResult(null);
    setPhase("challenge");
  }

  return (
    <Shell>
      <div className="meta">{lesson.subject} · {lesson.unit}</div>
      <h1>{lesson.name}</h1>

      {lesson.real && lesson.realQuestions < lesson.questions.length && (
        <p className="note">
          这个知识点已接入真实讲解。题库还在补充中，标注「示例」的题目仅用于体验流程，正式题目会陆续替换。
        </p>
      )}

      <div className="steps">
        {["听讲解", words.challenge, words.done].map((s, k) => (
          <div
            key={s}
            className={`step ${k === stepIdx ? "on" : ""} ${k < stepIdx ? "past" : ""}`}
          >
            {k + 1}. {s}
          </div>
        ))}
      </div>
      <div className="sm2-bar"><i style={{ width: pct + "%" }} /></div>

      {err && <div className="warn">{err}</div>}

      {phase === "explain" && (
        <div className="card lr-card explain" key={`e${i}`}>
          <p className="lr-count">讲解 {i + 1} / {lesson.explain.length}</p>
          <p>{lesson.explain[i]}</p>
          <div className="actions">
            {i > 0 && <button className="btn ghost" onClick={() => setI(i - 1)}>上一段</button>}
            <button className="btn" onClick={nextExplain}>
              {i + 1 < lesson.explain.length ? "继续" : "我听懂了，去挑战"}
            </button>
          </div>
        </div>
      )}

      {phase === "challenge" && q && (
        <div className="card lr-card" key={`q${i}`}>
          <p className="lr-count">
            {words.challenge} {i + 1} / {lesson.questions.length}
            {q.placeholder ? " · 示例题" : ""}
          </p>
          <p className="q-text">{q.q}</p>
          {q.options.map((opt, oi) => (
            <button
              key={oi}
              className={`opt ${answers[i] === oi ? "on" : ""}`}
              onClick={() => pick(oi)}
            >
              {opt}
            </button>
          ))}
          <div className="actions">
            {i > 0 && <button className="btn ghost" onClick={() => setI(i - 1)}>上一题</button>}
            <button className="btn" disabled={busy || answers[i] === undefined} onClick={nextQuestion}>
              {i + 1 < lesson.questions.length
                ? "下一题"
                : busy ? "判分中…" : `提交${words.kp}`}
            </button>
          </div>
        </div>
      )}

      {phase === "result" && result && (
        <>
          <div className="card lr-card pop">
            <div className="lr-big">
              {result.status === "mastered" ? "🌟" : result.passed ? "⭐" : "🌫️"}
            </div>
            <h3>
              {result.status === "mastered"
                ? "全部答对，已掌握！"
                : result.passed
                  ? `${words.kp}${words.done}！`
                  : "差一点点，再想想"}
            </h3>
            <p className="meta">答对 {result.correct} / {result.total}</p>
            {!result.passed && (
              <p className="meta">答错没关系，错的地方正是下一次要看的地方。</p>
            )}

            {result.results.map((r, k) =>
              r.ok ? (
                <p key={k} className="fb-ok">第 {k + 1} 题 ✓ 答对了</p>
              ) : (
                <div key={k} className="fb-bad">
                  <p>第 {k + 1} 题 ✗　{r.hint}</p>
                  <p className="meta">正确答案：{r.answer}</p>
                </div>
              )
            )}
          </div>

          <div className="card riddle">
            <h3>没解开的谜</h3>
            <p>{result.riddle}</p>
          </div>

          <div className="actions">
            {result.status !== "mastered" && (
              <button className="btn ghost" onClick={retry}>
                {result.passed ? "再挑战，争取全部答对" : "再想想，重试"}
              </button>
            )}
            {result.passed && result.next && (
              <Link className="btn" href={`/learn?id=${encodeURIComponent(result.next)}`}>
                下一条{words.kp}
              </Link>
            )}
            <Link className="btn ghost" href="/starmap">回到星图</Link>
          </div>
        </>
      )}
    </Shell>
  );
}
