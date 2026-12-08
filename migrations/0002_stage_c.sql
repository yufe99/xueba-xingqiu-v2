-- 阶段 C：摸底冒险记录（每个学段一次）
CREATE TABLE IF NOT EXISTS diagnostics (
  child_id TEXT NOT NULL,
  stage TEXT NOT NULL CHECK (stage IN ('primary','junior')),
  done_at TEXT NOT NULL,
  lit_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (child_id, stage)
);
