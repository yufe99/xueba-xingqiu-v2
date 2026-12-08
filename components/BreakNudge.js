"use client";

import { useEffect, useState } from "react";

const KEY = "xq_study_start";
const LIMIT_MS = 25 * 60 * 1000;

// 约 25 分钟后温和提醒休息。不强制退出，不计入任何记录。
export default function BreakNudge() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!sessionStorage.getItem(KEY)) {
      sessionStorage.setItem(KEY, String(Date.now()));
    }
    const timer = setInterval(() => {
      const start = Number(sessionStorage.getItem(KEY)) || Date.now();
      if (Date.now() - start >= LIMIT_MS) setShow(true);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  function rest() {
    sessionStorage.setItem(KEY, String(Date.now()));
    setShow(false);
  }

  if (!show) return null;
  return (
    <div className="nudge">
      <h3>学了一会儿啦 🌤️</h3>
      <p>要不要伸个懒腰、喝口水？休息好了再回来，星星不会跑。</p>
      <button className="btn" onClick={rest}>知道了，我休息一下</button>
    </div>
  );
}
