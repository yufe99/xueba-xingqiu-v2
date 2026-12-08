"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "../lib/api";

export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    api("/api/me")
      .then(() => router.replace("/home"))
      .catch(() => router.replace("/login"));
  }, [router]);

  return <p className="note" style={{ padding: 28 }}>加载中…</p>;
}
