import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { availableIds, catalogStep, loadStep, neighbor, TOTAL_STEPS, weekOf } from '../content/loader';
import type { Step as StepT } from '../content/types';
import { doneCount, markOpened, recordCheck, saveAnswer, useProgress } from '../store/progress';
import DecideItem from '../components/DecideItem';
import ResultBlock, { fillTemplate } from '../components/ResultBlock';
import CheckQuiz from '../components/CheckQuiz';
import Markdown from '../components/Markdown';
import WeekMap from '../components/WeekMap';
import { PayoffView } from '../components/PayoffTable';
import { TreeView } from '../components/GameTree';
import { PlotView } from '../components/Market';

const STAGES = ['場面', '判断', '結果', '種明かし', '命名', '確認'];

function Stage({ no, children }: { no: number; children: React.ReactNode }) {
  return (
    <section className={`gt-stage gt-stage-${no}`} aria-labelledby={`stage-h-${no}`}>
      <h2 id={`stage-h-${no}`} className="gt-stage-h">
        <span className="how-no">{no}</span>
        {STAGES[no - 1]}
      </h2>
      {children}
    </section>
  );
}

export default function Step() {
  const { id = '' } = useParams();
  const progress = useProgress();
  // 読み込んだステップを番号つきで持つ。番号が変わった直後に、前のステップの中身を新しい番号で出さないため
  const [loaded, setLoaded] = useState<{ id: string; step: StepT | null } | null>(null);
  const step = loaded && loaded.id === id ? loaded.step : undefined;
  const cat = catalogStep(id);
  const week = weekOf(id);

  useEffect(() => {
    let alive = true;
    loadStep(id).then((s) => {
      if (!alive) return;
      setLoaded({ id, step: s });
      if (s) {
        document.title = `${Number(id)}. ${s.title} | 読み合いの108ステップ`;
        markOpened(id);
      }
    });
    window.scrollTo(0, 0);
    return () => {
      alive = false;
    };
  }, [id]);

  const save = useCallback((did: string, v: unknown) => saveAnswer(id, did, v), [id]);

  if (!cat || !week) {
    return (
      <div className="page">
        <p>ステップ {id} は見つかりません。</p>
        <Link to="/">目次へ</Link>
      </div>
    );
  }
  const prev = neighbor(id, -1);
  const next = neighbor(id, 1);
  const sp = progress.steps[id];
  const answers = sp?.answers ?? {};
  const index = week.steps.findIndex((s) => s.id === id) + 1;

  const head = (
    <div className="step-bar">
      <div className="step-pos">
        <Link to="/">目次</Link>
        <span aria-hidden="true">›</span>
        <span>第{week.id}週 {week.title}</span>
        <span className="pos-badge">{index} / {week.steps.length}</span>
      </div>
      <WeekMap week={week} progress={progress} current={id} />
      <div className="step-overall">全体 <strong>{doneCount(progress)}</strong> / {TOTAL_STEPS}</div>
    </div>
  );
  const nav = (
    <nav className="step-nav" aria-label="前後のステップ">
      {prev ? <Link to={`/step/${prev.id}`}>← {Number(prev.id)}. {prev.title}</Link> : <span />}
      {next && availableIds.has(next.id) ? <Link to={`/step/${next.id}`}>{Number(next.id)}. {next.title} →</Link> : <Link to="/">目次へ</Link>}
    </nav>
  );
  const title = (t: string) => (
    <h1 className="step-title">
      <span className="sno">ステップ {Number(id)}</span>
      {t}
      {cat.star && <span className="tag tag-star step-star">★ゼミで対戦</span>}
    </h1>
  );

  if (step === undefined) return <div className="page">{head}<p className="note">読み込み中…</p></div>;
  if (step === null) {
    return (
      <div className="page">
        {head}
        {title(cat.title)}
        <p className="note">このステップは準備中です。</p>
        {nav}
      </div>
    );
  }

  const decided = step.decide.every((d) => answers[d.id] !== undefined);
  const remaining = step.decide.filter((d) => answers[d.id] === undefined).length;

  return (
    <div className="page step-page">
      {head}
      <article className="gt-flow">
        {title(step.title)}
        {step.star && (
          <p className="note">ゼミでは全員がそろって答えるステップです。ゼミの前に一人で先に解かないでください。一人で進める場合は、参考の分布や相手のbotと比べます。</p>
        )}
        <Stage no={1}>
          <Markdown source={step.scene.text} />
          {step.scene.matrix && <PayoffView m={step.scene.matrix} />}
          {step.scene.tree && <TreeView tree={step.scene.tree} />}
          {step.scene.plot && <PlotView p={step.scene.plot} />}
        </Stage>
        <Stage no={2}>
          {step.decide.map((d) => (
            <DecideItem key={`${id}-${d.id}`} d={d} saved={answers[d.id]} onSave={(v) => save(d.id, v)} />
          ))}
          {!decided && <p className="muted">あと {remaining} つ答えると、結果が開きます。</p>}
        </Stage>
        {decided && (
          <>
            <Stage no={3}>
              <ResultBlock step={step} answers={answers} onSave={save} />
            </Stage>
            <Stage no={4}>
              <Markdown source={fillTemplate(step.reveal, step, answers)} />
            </Stage>
            {step.name && (
              <Stage no={5}>
                <div className="gt-name">
                  <p className="gt-name-lead">今あなたがやった考え方を、こう呼びます。</p>
                  <p className="gt-term">
                    {step.name.term}
                    <span className="gt-en">{step.name.en}</span>
                  </p>
                  <Markdown source={step.name.definition} />
                  <div className="gt-example">
                    <span className="gt-example-label">現実では</span>
                    <Markdown source={step.name.example} inline />
                  </div>
                </div>
              </Stage>
            )}
            <Stage no={6}>
              <CheckQuiz step={step} saved={sp?.checks ?? {}} onResult={(i, ok) => recordCheck(id, i, ok, step.check.length)} />
              {sp?.done && (
                <div className="feedback feedback-pass step-done" role="status">
                  <span className="clear-badge" aria-hidden="true">CLEAR!</span>
                  <strong>このステップは完了です。</strong>
                  {next && availableIds.has(next.id) && <Link to={`/step/${next.id}`}>次のステップへ進む →</Link>}
                </div>
              )}
              {sp?.done && step.card && (
                <div className="rule-card">
                  <p className="rule-kicker">鉄則カード {week.id}</p>
                  <p className="rule-text">{step.card}</p>
                  <Link to="/cards">集めたカードを見る →</Link>
                </div>
              )}
              {sp?.done && step.next && <Markdown source={step.next} />}
            </Stage>
          </>
        )}
      </article>
      {nav}
    </div>
  );
}
