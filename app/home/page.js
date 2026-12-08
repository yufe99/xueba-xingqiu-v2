"use client";

import { useCallback, useEffect, useState } from "react";
import Shell from "../../components/Shell";
import { api } from "../../lib/api";
import { EDITIONS, GRADES, gradeName, editionName } from "../../lib/content/catalog";

export default function HomePage() {
  const [me, setMe] = useState(null);
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    return api("/api/me")
      .then(setMe)
      .catch((e) => {
        if (e.status !== 401) setErr(e.message);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Shell>
      {err && <p className="warn">{err}</p>}
      {!me && !err && <p className="note">加载中…</p>}
      {me && <Home me={me} load={load} />}
    </Shell>
  );
}

function Home({ me, load }) {
  if (me.user.role === "parent") return <ParentHome me={me} load={load} />;
  if (me.user.role === "child") return <ChildHome me={me} />;
  return <OrgHome me={me} />;
}

function ParentHome({ me, load }) {
  const [form, setForm] = useState({
    displayName: "",
    username: "",
    password: "",
    edition: "renjiao",
    grade: 3,
  });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function addChild(e) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      await api("/api/children", { method: "POST", body: { ...form, grade: Number(form.grade) } });
      setForm((f) => ({ ...f, displayName: "", username: "", password: "" }));
      setMsg("已添加孩子");
      load();
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  const children = me.children || [];

  return (
    <>
      <section className="card">
        <h2>我的孩子</h2>
        {children.length === 0 ? (
          <p className="empty">还没有添加孩子</p>
        ) : (
          children.map((c) => (
            <div className="list-row" key={c.id}>
              <div>
                <b>{c.displayName}</b>
                <div className="meta">
                  登录账号 {c.username} · {editionName(c.edition)} · {gradeName(c.grade)}
                </div>
              </div>
              <a className="small" href={`/catalog?edition=${c.edition}&grade=${c.grade}`}>
                看目录
              </a>
            </div>
          ))
        )}
      </section>

      <section className="card">
        <h2>添加孩子</h2>
        <form className="form-grid" onSubmit={addChild}>
          <label className="field">
            孩子昵称
            <input value={form.displayName} maxLength={20} onChange={(e) => set("displayName", e.target.value)} />
          </label>
          <label className="field">
            登录用户名
            <input value={form.username} onChange={(e) => set("username", e.target.value)} />
          </label>
          <label className="field">
            登录密码
            <input type="password" value={form.password} onChange={(e) => set("password", e.target.value)} />
          </label>
          <label className="field">
            版本
            <select value={form.edition} onChange={(e) => set("edition", e.target.value)}>
              {EDITIONS.map((e) => (
                <option key={e.key} value={e.key}>
                  {e.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            年级
            <select value={form.grade} onChange={(e) => set("grade", Number(e.target.value))}>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {gradeName(g)}
                </option>
              ))}
            </select>
          </label>
          <div>
            <button className="primary" disabled={busy}>
              {busy ? "添加中…" : "添加"}
            </button>
          </div>
        </form>
        {msg && <p className="note">{msg}</p>}
      </section>
    </>
  );
}

function ChildHome({ me }) {
  const p = me.profile;
  return (
    <>
      <section className="card">
        <h1 className="display">欢迎回来，{me.user.displayName}</h1>
        {p ? (
          <p className="note">
            {editionName(p.edition)} · {gradeName(p.grade)}
          </p>
        ) : (
          <p className="note">还没有设置学段，请家长在账号中添加。</p>
        )}
        <a className="primary-link" href={p ? `/catalog?edition=${p.edition}&grade=${p.grade}` : "/catalog"}>
          进入知识目录
        </a>
      </section>
      <section className="card">
        <h2>学霸星图</h2>
        <p className="empty">即将开放</p>
      </section>
    </>
  );
}

function OrgHome({ me }) {
  return (
    <section className="card">
      <h2>{me.org?.name || "机构后台"}</h2>
      <p className="note">班级管理、作业布置与学情汇总将在后续阶段开放。</p>
    </section>
  );
}
