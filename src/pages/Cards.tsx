import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { loadCards, weeks } from '../content/loader';
import { useProgress } from '../store/progress';

/** 集めた鉄則カード。第1〜13週の最後のステップを完了すると手に入る */
export default function Cards() {
  const p = useProgress();
  const [cards, setCards] = useState<Awaited<ReturnType<typeof loadCards>>>([]);
  useEffect(() => {
    loadCards().then(setCards);
  }, []);
  const got = cards.filter((c) => p.steps[c.stepId]?.done);
  const cardWeeks = weeks.filter((w) => w.id <= 13);

  return (
    <div className="page cards-page">
      <h1>鉄則カード</h1>
      <p className="lead no-print">
        各週の最後のステップを完了すると、その週の考え方を一文にまとめた鉄則カードが手に入ります。集めたカード：{got.length} / {cardWeeks.length}
      </p>
      <div className="actions no-print">
        <button type="button" className="btn" onClick={() => window.print()} disabled={got.length === 0}>印刷する</button>
      </div>
      <div className="rule-grid">
        {cardWeeks.map((w) => {
          const c = got.find((x) => x.week.id === w.id);
          const last = w.steps[w.steps.length - 1];
          return c ? (
            <div key={w.id} className="rule-card">
              <p className="rule-kicker">鉄則カード {w.id}</p>
              <p className="rule-week">第{w.id}週 {w.title}</p>
              <p className="rule-text">{c.text}</p>
            </div>
          ) : (
            <div key={w.id} className="rule-card is-locked no-print">
              <p className="rule-kicker">鉄則カード {w.id}</p>
              <p className="rule-week">第{w.id}週 {w.title}</p>
              <p className="muted">
                まだ手に入れていません。<Link to={`/step/${last.id}`}>ステップ{Number(last.id)}</Link>を完了すると手に入ります。
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
