export default function GrowthTree({ growth }) {
  if (!growth) return null;
  const ratio = growth.total ? growth.lit / growth.total : 0;
  const tree = ratio === 0 ? "🌱" : ratio < 0.25 ? "🌿" : ratio < 0.6 ? "🌳" : "🌲";
  const pct = Math.round(ratio * 100);
  const leaves = Array.from({ length: Math.min(growth.leaves, 40) });

  return (
    <div className="card gt">
      <div className="gt-tree">{tree}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <h3>我的成长树 · {growth.level}</h3>
        <div className="sm2-bar"><i style={{ width: pct + "%" }} /></div>
        <div className="gt-leaves">
          {leaves.length ? (
            leaves.map((_, i) => (
              <span key={i} className="gt2-leaf" style={{ animationDelay: `${i * 60}ms` }}>🍃</span>
            ))
          ) : (
            <span className="meta">还没有叶子，点亮第一颗星吧</span>
          )}
        </div>
        <p className="meta">
          已点亮 {growth.lit}/{growth.total} 颗星 · 完成单元 {growth.unitsDone} 个 · 已掌握 {growth.mastered} 颗
        </p>
        {growth.subjectsDone > 0 && (
          <p className="meta">🏆 完整点亮 {growth.subjectsDone} 个科目岛</p>
        )}
      </div>
    </div>
  );
}
