"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { themeOf } from "../lib/star/theme.js";
import BreakNudge from "./BreakNudge.js";

const ROLE_TEXT = { parent: "家长", child: "学生", org: "机构老师" };

export default function Shell({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [me, setMe] = useState(null);

  useEffect(() => {
    api("/api/me")
      .then(setMe)
      .catch((e) => {
        if (e.status === 401) router.replace("/login");
      });
  }, [router]);

  async function logout() {
    try {
      sessionStorage.removeItem("xq_study_start");
    } catch {}
    try {
      await api("/api/auth/logout", { method: "POST" });
    } catch {}
    router.replace("/login");
  }

  const role = me?.user?.role;
  const theme = role === "child" ? themeOf(me?.profile?.grade) : "";

  const links = [{ href: "/home", label: "首页" }];
  if (role === "child") {
    links.push({ href: "/starmap", label: "学霸星图" });
    links.push({ href: "/study", label: "🧠 学习台" });
  }
  links.push({ href: "/catalog", label: "知识目录" });

  const name = me?.user?.display_name || me?.user?.displayName || "";
  const who = `${ROLE_TEXT[role] || ""}${name ? ` · ${name}` : ""}`;

  return (
    <div className={`mm-app ${theme}`}>
      <header className="pill-nav">
        <Link href="/home" className="brand">
          <span className="brand-mark" aria-hidden="true">🌟</span>
          <span>学霸星球</span>
        </Link>

        <nav className="pill-links" aria-label="主导航">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={pathname.startsWith(l.href) ? "active" : ""}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        {who.trim() && <span className="pill-who">{who}</span>}

        <button className="btn ghost pill-cta" onClick={logout}>退出登录</button>
      </header>

      <main className="page">{children}</main>

      {role === "child" && <BreakNudge />}
    </div>
  );
}
