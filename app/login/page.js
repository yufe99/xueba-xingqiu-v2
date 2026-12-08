"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "../../lib/api";

const EMPTY = {
  role: "parent",
  username: "",
  password: "",
  displayName: "",
  orgName: "",
  inviteCode: "",
};

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      if (mode === "login") {
        await api("/api/auth/login", {
          method: "POST",
          body: { username: form.username, password: form.password },
        });
      } else {
        await api("/api/auth/register", { method: "POST", body: form });
      }
      router.replace("/home");
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  const isOrg = mode === "register" && form.role === "org";

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <h1 className="brand-lg">学霸星球</h1>

        <div className="tabs">
          <button type="button" className={mode === "login" ? "on" : ""} onClick={() => setMode("login")}>
            登录
          </button>
          <button type="button" className={mode === "register" ? "on" : ""} onClick={() => setMode("register")}>
            注册
          </button>
        </div>

        {mode === "register" && (
          <>
            <label className="field">
              注册身份
              <select value={form.role} onChange={(e) => set("role", e.target.value)}>
                <option value="parent">家长</option>
                <option value="org">托管机构老师</option>
              </select>
            </label>
            <label className="field">
              昵称
              <input value={form.displayName} maxLength={20} onChange={(e) => set("displayName", e.target.value)} />
            </label>
          </>
        )}

        <label className="field">
          用户名
          <input
            value={form.username}
            autoComplete="username"
            onChange={(e) => set("username", e.target.value)}
          />
        </label>
        <label className="field">
          密码
          <input
            type="password"
            value={form.password}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            onChange={(e) => set("password", e.target.value)}
          />
        </label>

        {isOrg && (
          <>
            <label className="field">
              机构名称
              <input value={form.orgName} onChange={(e) => set("orgName", e.target.value)} />
            </label>
            <label className="field">
              机构邀请码
              <input type="password" value={form.inviteCode} onChange={(e) => set("inviteCode", e.target.value)} />
            </label>
          </>
        )}

        {msg && <p className="warn">{msg}</p>}
        <button className="primary wide" disabled={busy}>
          {busy ? "请稍候…" : mode === "login" ? "登录" : "注册"}
        </button>
        <p className="note">孩子账号由家长在“我的孩子”中添加，无需单独注册。</p>
      </form>
    </div>
  );
}
