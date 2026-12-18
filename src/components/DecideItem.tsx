import { useState } from 'react';
import type { Decide, Option } from '../content/types';
import { parseNum } from '../game/parse';
import Markdown from './Markdown';
import { BestTable, EliminateTable, FillTable, type TableAnswer } from './PayoffTable';
import { TreeSolve, type TreeAnswer } from './GameTree';
import { BargainPlay, ChainPlay, RepeatPlay, TournamentPlay, type BargainAnswer, type ChainAnswer, type RepeatAnswer, type TournamentAnswer } from './Play';
import { AuctionPlay, MatchingPlay, type AuctionAnswer, type MatchingAnswer } from './Market';

/** 判断の答え。choice は選んだ番号、predict・number は数、quiz・table は正誤つき、text は文字、writeout は行ごとの3欄 */
export type Graded<T> = { value: T; ok: boolean };

type Props = { d: Decide; saved: unknown; onSave: (v: unknown) => void };

export default function DecideItem({ d, saved, onSave }: Props) {
  return (
    <div className={`exercise decide ${saved !== undefined ? 'is-answered' : ''}`}>
      <div className="exercise-head">
        <h3 className="decide-prompt"><Markdown source={d.prompt} inline /></h3>
        {saved !== undefined && <span className="done-mark decide-mark">回答済み</span>}
      </div>
      <Body d={d} saved={saved} onSave={onSave} />
    </div>
  );
}

function Body({ d, saved, onSave }: Props) {
  switch (d.type) {
    case 'choice':
      return <ChoiceInput options={d.options} saved={saved as number | undefined} onSave={onSave} />;
    case 'predict':
      return <PredictInput options={d.options} saved={saved as number | undefined} onSave={onSave} />;
    case 'number':
      return <NumberInput d={d} saved={saved as Graded<number> | number | undefined} onSave={onSave} />;
    case 'quiz':
      return <QuizInput options={d.options} saved={saved as Graded<number> | undefined} onSave={onSave} />;
    case 'table':
      if (d.mode === 'fill') return <FillTable m={d.matrix} blanks={d.blanks ?? []} saved={saved as TableAnswer | undefined} onSubmit={onSave} />;
      if (d.mode === 'best') return <BestTable m={d.matrix} saved={saved as TableAnswer | undefined} onSubmit={onSave} />;
      return <EliminateTable m={d.matrix} saved={saved as TableAnswer | undefined} onSubmit={onSave} />;
    case 'text':
      return <TextInput placeholder={d.placeholder} saved={saved as string | undefined} onSave={onSave} />;
    case 'writeout':
      return <WriteOut scenes={d.scenes} saved={saved as string[][] | undefined} onSave={onSave} />;
    case 'tree':
      return <TreeSolve tree={d.tree} saved={saved as TreeAnswer | undefined} onSubmit={onSave} />;
    case 'repeat':
      return <RepeatPlay d={d} saved={saved as RepeatAnswer | undefined} onSave={onSave} />;
    case 'tournament':
      return <TournamentPlay d={d} saved={saved as TournamentAnswer | undefined} onSave={onSave} />;
    case 'chain':
      return <ChainPlay d={d} saved={saved as ChainAnswer | undefined} onSave={onSave} />;
    case 'bargain':
      return <BargainPlay d={d} saved={saved as BargainAnswer | undefined} onSave={onSave} />;
    case 'auction':
      return <AuctionPlay d={d} saved={saved as AuctionAnswer | undefined} onSave={onSave} />;
    case 'matching':
      return <MatchingPlay d={d} saved={saved as MatchingAnswer | undefined} onSave={onSave} />;
  }
}

/** 自分の手を選ぶ。決めたら変えない（★ステップで、結果を見てから選び直せないように） */
function ChoiceInput({ options, saved, onSave }: { options: string[]; saved?: number; onSave: (v: number) => void }) {
  const [sel, setSel] = useState<number | null>(saved ?? null);
  const locked = saved !== undefined;
  return (
    <div className="choice">
      <fieldset disabled={locked}>
        <legend className="sr-only">選択肢</legend>
        {options.map((o, i) => (
          <label key={i} className={`choice-item ${sel === i ? 'is-selected' : ''}`}>
            <input type="radio" checked={sel === i} onChange={() => setSel(i)} />
            <Markdown source={o} inline />
          </label>
        ))}
      </fieldset>
      {!locked && (
        <div className="actions">
          <button type="button" className="btn btn-primary" disabled={sel === null} onClick={() => sel !== null && onSave(sel)}>これに決める</button>
        </div>
      )}
    </div>
  );
}

/** options[0] を選ぶ人の割合を予想する */
function PredictInput({ options, saved, onSave }: { options: [string, string]; saved?: number; onSave: (v: number) => void }) {
  const [v, setV] = useState(saved ?? 50);
  const locked = saved !== undefined;
  return (
    <div className="predict">
      <div className="predict-row">
        <span className="predict-label">「{options[0]}」<strong>{v}%</strong></span>
        <span className="predict-label predict-right">「{options[1]}」<strong>{100 - v}%</strong></span>
      </div>
      <input
        type="range" min={0} max={100} step={5} value={v} disabled={locked}
        aria-label={`「${options[0]}」を選ぶ人の割合（%）`}
        onChange={(e) => setV(Number(e.target.value))}
        className="predict-range"
      />
      {!locked && (
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={() => onSave(v)}>この予想で決める</button>
        </div>
      )}
    </div>
  );
}

function NumberInput({ d, saved, onSave }: { d: Extract<Decide, { type: 'number' }>; saved?: Graded<number> | number; onSave: (v: unknown) => void }) {
  const init = typeof saved === 'number' ? saved : saved?.value;
  const [s, setS] = useState(init !== undefined ? String(init) : '');
  const [touched, setTouched] = useState(saved !== undefined);
  const n = parseNum(s);
  const inRange = n !== null && n >= d.min && n <= d.max;
  const graded = d.answer !== undefined;
  const ok = graded && n !== null && Math.abs(n - d.answer!) <= (d.tol ?? 0);
  const locked = !graded && saved !== undefined;
  return (
    <div className="num-input">
      <div className="num-row">
        <input inputMode="decimal" value={s} disabled={locked} aria-label="数を入れる" onChange={(e) => { setS(e.target.value); setTouched(false); }} />
        {d.unit && <span>{d.unit}</span>}
      </div>
      {s.trim() !== '' && !inRange && <p className="note note-error">{d.min}から{d.max}までの数を半角か全角の数字で入れてください。</p>}
      {!locked && (
        <div className="actions">
          <button type="button" className="btn btn-primary" disabled={!inRange} onClick={() => { setTouched(true); onSave(graded ? { value: n, ok } : n); }}>
            {graded ? '答え合わせ' : 'これに決める'}
          </button>
        </div>
      )}
      {graded && touched && inRange && (
        <p className={`feedback ${ok ? 'feedback-pass' : 'feedback-fail'}`} role="status">
          {ok ? <strong>正しい値です。</strong> : <><strong>違います。</strong>計算をもう一度確かめましょう（このまま先へ進むこともできます）。</>}
        </p>
      )}
    </div>
  );
}

/** 理由つきの4択。間違えても理由を読んで選び直せる */
export function QuizInput({ options, saved, onSave }: { options: Option[]; saved?: Graded<number>; onSave: (v: Graded<number>) => void }) {
  const [sel, setSel] = useState<number | null>(saved?.value ?? null);
  const [shown, setShown] = useState<number | null>(saved?.value ?? null);
  return (
    <div className="choice">
      <fieldset>
        <legend className="sr-only">選択肢</legend>
        {options.map((o, i) => (
          <label key={i} className={`choice-item ${sel === i ? 'is-selected' : ''}`}>
            <input type="radio" checked={sel === i} onChange={() => { setSel(i); setShown(null); }} />
            <Markdown source={o.text} inline />
          </label>
        ))}
      </fieldset>
      <div className="actions">
        <button type="button" className="btn btn-primary" disabled={sel === null} onClick={() => { if (sel === null) return; setShown(sel); onSave({ value: sel, ok: Boolean(options[sel].correct) }); }}>
          答え合わせ
        </button>
      </div>
      {shown !== null && (
        <div className={`feedback ${options[shown].correct ? 'feedback-pass' : 'feedback-fail'}`} role="status">
          <strong>{options[shown].correct ? '正解です。' : '違います。'}</strong>
          <Markdown source={options[shown].why} inline />
        </div>
      )}
    </div>
  );
}

function TextInput({ placeholder, saved, onSave }: { placeholder?: string; saved?: string; onSave: (v: string) => void }) {
  const [t, setT] = useState(saved ?? '');
  const dirty = t !== (saved ?? '');
  return (
    <div className="free-text">
      <textarea rows={4} value={t} placeholder={placeholder} aria-label="自由に書く" onChange={(e) => setT(e.target.value)} />
      <div className="actions">
        <button type="button" className="btn btn-primary" disabled={t.trim() === '' || !dirty} onClick={() => onSave(t.trim())}>保存する</button>
        {saved !== undefined && !dirty && <span className="muted">この端末に保存しました。</span>}
      </div>
    </div>
  );
}

const COLS = ['誰が', '何を選べるか', '何が嬉しいか'];

/** 場面ごとに「誰が・何を選べるか・何が嬉しいか」を書き出す */
function WriteOut({ scenes, saved, onSave }: { scenes: string[]; saved?: string[][]; onSave: (v: string[][]) => void }) {
  const [rows, setRows] = useState<string[][]>(() => scenes.map((_, i) => saved?.[i] ?? ['', '', '']));
  const filled = rows.every((r) => r.every((x) => x.trim() !== ''));
  const dirty = JSON.stringify(rows) !== JSON.stringify(saved ?? null);
  return (
    <div className="writeout">
      {scenes.map((sc, i) => (
        <fieldset key={i} className="wo-scene">
          <legend>{sc}</legend>
          {COLS.map((c, j) => (
            <label key={j} className="wo-field">
              <span>{c}</span>
              <input
                value={rows[i][j]}
                onChange={(e) => {
                  const v = e.target.value;
                  setRows((prev) => prev.map((r, a) => (a === i ? r.map((x, b) => (b === j ? v : x)) : r)));
                }}
              />
            </label>
          ))}
        </fieldset>
      ))}
      <div className="actions">
        <button type="button" className="btn btn-primary" disabled={!filled || !dirty} onClick={() => onSave(rows.map((r) => r.map((x) => x.trim())))}>保存する</button>
        {!filled && <span className="muted">すべての欄を埋めると保存できます。</span>}
      </div>
    </div>
  );
}
