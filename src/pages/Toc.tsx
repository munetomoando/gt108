import { Link } from 'react-router-dom';
import { allSteps, availableIds, parts, TOTAL_STEPS, weeks } from '../content/loader';
import { doneCount, useProgress } from '../store/progress';
import WeekMap from '../components/WeekMap';

export default function Toc() {
  const progress = useProgress();
  const done = doneCount(progress);
  const next = allSteps.find((s) => availableIds.has(s.id) && !progress.steps[s.id]?.done);

  return (
    <div className="page toc">
      <section className="hero">
        <div className="hero-text">
          <p className="sticker">ゼミと自習のための教材</p>
          <h1>
            読み合いの <span className="hl">108ステップ</span>
          </h1>
          <svg className="squiggle" viewBox="0 0 150 16" aria-hidden="true">
            <path d="M2 10 Q 14 2 26 10 T 50 10 T 74 10 T 98 10 T 122 10 T 146 10" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          </svg>
          <p className="lead">
            店の値付け、採用の時期、出店、入札。相手も考えている場面で、あなたならどうするかを先に決めてから、その考え方の名前を知る。そんな順番で、ゲーム理論を14週・108ステップで学びます。
          </p>
          <ol className="how" aria-label="1ステップの進め方">
            <li><span className="how-no">1</span>場面を読んで決める</li>
            <li><span className="how-no">2</span>結果と種明かしを見る</li>
            <li><span className="how-no">3</span>確認問題に正解でクリア</li>
          </ol>
          <p className="meta">1ステップ約10分。★はゼミで全員が同時に答えるステップです。進捗はこのブラウザに保存されます（ログイン不要）。</p>
          <div className="hero-actions">
            {next && (
              <Link className="btn btn-primary btn-lg" to={`/step/${next.id}`}>
                {done === 0 ? 'ステップ1から始める' : `続きから（ステップ${Number(next.id)}）`}
              </Link>
            )}
            <span className="overall">完了 <strong>{done}</strong> / {TOTAL_STEPS}</span>
          </div>
        </div>
        <div className="hero-deco" aria-hidden="true">
          <span className="blob blob-yellow" />
          <span className="blob blob-coral" />
          <div className="deco-card">
            <table>
              <thead>
                <tr><th>自店＼隣</th><th>据え置き</th><th>値下げ</th></tr>
              </thead>
              <tbody>
                <tr><th>据え置き</th><td>5 , 5</td><td>2 , 7</td></tr>
                <tr><th>値下げ</th><td>7 , 2</td><td>3 , 3</td></tr>
              </tbody>
            </table>
            <p className="deco-hand">隣の店は、どう出る？</p>
          </div>
          <span className="sticker sticker-coral hero-badge">スマホでもOK</span>
        </div>
      </section>

      {parts.map((p, pi) => (
        <section key={p.id} className="stage" aria-labelledby={`part-${p.id}`}>
          <h2 id={`part-${p.id}`}>
            <span className={`stage-name sticker stage-sticker-${(pi % 4) + 1}`}>{p.name}</span>
            {p.title}
            <span className="stage-range">第{p.weeks[0]}{p.weeks.length > 1 ? `〜${p.weeks.at(-1)}` : ''}週</span>
          </h2>
          <div className="parts">
            {weeks
              .filter((w) => p.weeks.includes(w.id))
              .map((w) => {
                const ready = w.steps.filter((s) => availableIds.has(s.id)).length;
                const wdone = w.steps.filter((s) => progress.steps[s.id]?.done).length;
                return (
                  <article key={w.id} className={`part-card ${ready === 0 ? 'is-pending' : 'tilt'}`}>
                    <h3><span className="part-no">第{w.id}週</span> {w.title}</h3>
                    <WeekMap week={w} progress={progress} />
                    <p className="part-meta">{ready === 0 ? '準備中' : `完了 ${wdone} / ${w.steps.length}`}</p>
                    <ul className="step-list">
                      {w.steps.map((s) => (
                        <li key={s.id} className={progress.steps[s.id]?.done ? 'is-done' : ''}>
                          {availableIds.has(s.id) ? (
                            <Link to={`/step/${s.id}`}><span className="sno">{Number(s.id)}</span>{s.title}</Link>
                          ) : (
                            <span className="is-pending"><span className="sno">{Number(s.id)}</span>{s.title}</span>
                          )}
                          {s.star && <span className="tag tag-star">★ゼミで対戦</span>}
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
          </div>
        </section>
      ))}
    </div>
  );
}
