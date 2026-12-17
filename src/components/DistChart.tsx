/** 割合の横棒。rows の値は 0〜1 の配列。mine は自分が選んだ番号（印をつける） */
export type DistRow = { name: string; values: number[] | null; note?: string };

export default function DistChart({ labels, rows, mine, big = false }: { labels: string[]; rows: DistRow[]; mine?: number; big?: boolean }) {
  return (
    <div className={`dist ${big ? 'dist-big' : ''}`}>
      {rows.map((r) => (
        <div key={r.name} className="dist-group">
          <p className="dist-name">
            {r.name}
            {r.note && <span className="dist-note">{r.note}</span>}
          </p>
          {r.values === null ? (
            <p className="muted dist-empty">未入力</p>
          ) : (
            <ul className="dist-bars">
              {labels.map((l, i) => {
                const pct = Math.round((r.values![i] ?? 0) * 100);
                return (
                  <li key={i} className="dist-row">
                    <span className="dist-label">
                      {l}
                      {mine === i && <span className="dist-mine">あなた</span>}
                    </span>
                    <span className="bar dist-bar" aria-hidden="true">
                      <span className={`bar-fill dist-fill dist-c${i % 4}`} style={{ width: `${pct}%` }} />
                    </span>
                    <span className="dist-pct">{pct}%</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}
