import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { allSteps, availableIds, loadStep } from '../content/loader';
import type { Step } from '../content/types';
import { parseNum } from '../game/parse';
import { clearTally, getTally, setTally, shares, useTally } from '../store/tally';
import DistChart from '../components/DistChart';

const starSteps = allSteps.filter((s) => s.star && availableIds.has(s.id));

/** 教員用：★ステップの人数を手で入れて、投影用に大きく表示する */
export default function Tally() {
  const { id } = useParams();
  if (!id) {
    return (
      <div className="page tally-page">
        <h1>★ステップの集計（教員用）</h1>
        <p className="lead">
          ゼミで挙手などで数えた人数を入れると、参考の分布と並べて投影できます。入れた人数はこの端末にだけ保存され、学生の端末には送られません。
        </p>
        <ul className="step-list tally-list">
          {starSteps.map((s) => (
            <li key={s.id}>
              <Link to={`/tally/${s.id}`}>
                <span className="sno">{Number(s.id)}</span>
                {s.title}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return <TallyStep key={id} id={id} />;
}

function TallyStep({ id }: { id: string }) {
  const tally = useTally();
  const [step, setStep] = useState<Step | null | undefined>(undefined);
  const [big, setBig] = useState(false);
  useEffect(() => {
    loadStep(id).then(setStep);
  }, [id]);
  if (step === undefined) return <div className="page"><p className="note">読み込み中…</p></div>;
  if (!step || !step.star || !step.result.reference?.length) {
    return (
      <div className="page">
        <p>このステップには集計する項目がありません。</p>
        <Link to="/tally">一覧へ</Link>
      </div>
    );
  }
  return (
    <div className={`page tally-page ${big ? 'is-big' : ''}`}>
      <p className="no-print"><Link to="/tally">← ★ステップの一覧</Link></p>
      <h1>ステップ{Number(step.id)}　{step.title}</h1>
      <div className="actions no-print">
        <button type="button" className="btn btn-primary" onClick={() => setBig(!big)}>{big ? '入力に戻る' : '投影用に大きく表示'}</button>
        {!big && <button type="button" className="btn btn-quiet" onClick={() => clearTally(step.id)}>このステップの人数を消す</button>}
      </div>
      {step.result.reference.map((r) => {
        const d = step.decide.find((x) => x.id === r.decide)!;
        const counts = getTally(step.id, r.decide, tally) ?? r.labels.map(() => 0);
        const sum = counts.reduce((a, b) => a + b, 0);
        return (
          <section key={r.decide} className="tally-block">
            <h2>{d.prompt}</h2>
            {!big && (
              <div className="tally-inputs">
                {r.labels.map((l, i) => (
                  <label key={i} className="tally-field">
                    <span>{l}</span>
                    <input
                      inputMode="numeric"
                      value={counts[i] ? String(counts[i]) : ''}
                      placeholder="0"
                      onChange={(e) => {
                        const n = parseNum(e.target.value) ?? 0;
                        setTally(step.id, r.decide, counts.map((c, j) => (j === i ? n : c)));
                      }}
                    />
                    <span>人</span>
                  </label>
                ))}
                <p className="muted">合計 {sum}人</p>
              </div>
            )}
            <DistChart
              big={big}
              labels={r.labels}
              rows={[
                { name: 'ゼミの集計', values: shares(counts), note: sum ? `${sum}人` : undefined },
                { name: '人間らしい分布', values: r.human, note: r.fictional ? '架空の値' : undefined },
                ...(r.theory ? [{ name: '理論どおりに考えた場合', values: r.theory }] : []),
              ]}
            />
          </section>
        );
      })}
    </div>
  );
}
