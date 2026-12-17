import { useState } from 'react';
import type { Matrix } from '../content/types';
import { bestResponses, iesds, strictlyDominated, type Alive } from '../game/matrix';
import { parseNum } from '../game/parse';

type Key = string; // "r,c,p"
const key = (r: number, c: number, p: 0 | 1) => `${r},${c},${p}`;

/** 表示だけの表。mark の欄を黄色く塗り、alive にない手を薄くする */
export function PayoffView({ m, mark = [], alive }: { m: Matrix; mark?: [number, number][]; alive?: Alive }) {
  return (
    <TableShell m={m} alive={alive} cell={(r, c) => (
      <td key={c} className={`pt-cell ${mark.some(([a, b]) => a === r && b === c) ? 'is-mark' : ''}`}>
        <Pay v={m.cells[r][c][0]} p={0} /> <span className="pt-sep">,</span> <Pay v={m.cells[r][c][1]} p={1} />
      </td>
    )} />
  );
}

function Pay({ v, p, under }: { v: number | string; p: 0 | 1; under?: boolean }) {
  return <span className={`pt-pay pt-p${p} ${under ? 'is-best' : ''}`}>{v}</span>;
}

function TableShell({ m, cell, alive, rowHead, colHead }: {
  m: Matrix;
  cell: (r: number, c: number) => React.ReactNode;
  alive?: Alive;
  rowHead?: (r: number) => React.ReactNode;
  colHead?: (c: number) => React.ReactNode;
}) {
  const deadR = (r: number) => alive && !alive.rows.includes(r);
  const deadC = (c: number) => alive && !alive.cols.includes(c);
  return (
    <div className="pt-wrap">
      <table className="payoff">
        <caption className="pt-caption">
          各欄の左が<span className="pt-p0">{m.rowPlayer}</span>、右が<span className="pt-p1">{m.colPlayer}</span>の数字
        </caption>
        <thead>
          <tr>
            <th className="pt-corner" scope="col">
              <span className="pt-p0">{m.rowPlayer}</span> ＼ <span className="pt-p1">{m.colPlayer}</span>
            </th>
            {m.cols.map((c, j) => (
              <th key={j} scope="col" className={`pt-col ${deadC(j) ? 'is-dead' : ''}`}>
                {c}
                {colHead?.(j)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {m.rows.map((rname, i) => (
            <tr key={i} className={deadR(i) ? 'is-dead' : ''}>
              <th scope="row" className="pt-row">
                {rname}
                {rowHead?.(i)}
              </th>
              {m.cols.map((_, j) => (deadR(i) || deadC(j) ? <td key={j} className="pt-cell is-dead">{m.cells[i][j][0]} , {m.cells[i][j][1]}</td> : cell(i, j)))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export type TableAnswer = { ok: boolean; values?: Record<Key, number | null>; marks?: Key[]; removed?: string[]; mistakes?: number };

/** 空欄を埋める */
export function FillTable({ m, blanks, saved, onSubmit }: { m: Matrix; blanks: [number, number, 0 | 1][]; saved?: TableAnswer; onSubmit: (a: TableAnswer) => void }) {
  const [vals, setVals] = useState<Record<Key, string>>(() => {
    const o: Record<Key, string> = {};
    for (const [r, c, p] of blanks) o[key(r, c, p)] = saved?.values?.[key(r, c, p)]?.toString() ?? '';
    return o;
  });
  const [checked, setChecked] = useState(Boolean(saved));
  const isBlank = (r: number, c: number, p: 0 | 1) => blanks.some(([a, b, q]) => a === r && b === c && q === p);
  const okOf = (k: Key) => {
    const [r, c, p] = k.split(',').map(Number);
    return parseNum(vals[k]) === m.cells[r][c][p as 0 | 1];
  };
  const submit = () => {
    const values: Record<Key, number | null> = {};
    for (const k of Object.keys(vals)) values[k] = parseNum(vals[k]);
    setChecked(true);
    onSubmit({ ok: Object.keys(vals).every(okOf), values });
  };
  const slot = (r: number, c: number, p: 0 | 1) => {
    if (!isBlank(r, c, p)) return <Pay v={m.cells[r][c][p]} p={p} />;
    const k = key(r, c, p);
    const state = checked && vals[k] !== '' ? (okOf(k) ? 'is-ok' : 'is-ng') : '';
    return (
      <input
        className={`pt-input pt-p${p} ${state}`}
        inputMode="numeric"
        aria-label={`${m.rows[r]}・${m.cols[c]}のときの${p === 0 ? m.rowPlayer : m.colPlayer}の数字`}
        value={vals[k]}
        onChange={(e) => {
          const v = e.target.value;
          setVals((prev) => ({ ...prev, [k]: v }));
          setChecked(false);
        }}
      />
    );
  };
  const filled = Object.values(vals).every((v) => v.trim() !== '');
  const allOk = checked && Object.keys(vals).every(okOf);
  return (
    <div>
      <TableShell m={m} cell={(r, c) => (
        <td key={c} className="pt-cell">
          {slot(r, c, 0)} <span className="pt-sep">,</span> {slot(r, c, 1)}
        </td>
      )} />
      <div className="actions">
        <button type="button" className="btn btn-primary" onClick={submit} disabled={!filled}>答え合わせ</button>
      </div>
      {checked && (
        <p className={`feedback ${allOk ? 'feedback-pass' : 'feedback-fail'}`} role="status">
          {allOk ? <><strong>すべて正しく埋まりました。</strong></> : <><strong>黄色の枠の欄が違います。</strong>文章をもう一度読んで直してみましょう（このまま先へ進むこともできます）。</>}
        </p>
      )}
    </div>
  );
}

/** 各欄で「その人の最善手」の利得に印をつける */
export function BestTable({ m, saved, onSubmit }: { m: Matrix; saved?: TableAnswer; onSubmit: (a: TableAnswer) => void }) {
  const [marks, setMarks] = useState<Set<Key>>(new Set(saved?.marks ?? []));
  const [checked, setChecked] = useState(Boolean(saved));
  const b = [bestResponses(m, 0), bestResponses(m, 1)];
  const truth = new Set<Key>();
  m.rows.forEach((_, r) => m.cols.forEach((_, c) => ([0, 1] as const).forEach((p) => b[p][r][c] && truth.add(key(r, c, p)))));
  const wrong = [...new Set([...marks, ...truth])].filter((k) => marks.has(k) !== truth.has(k));
  const toggle = (k: Key) => {
    setMarks((prev) => {
      const n = new Set(prev);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
    setChecked(false);
  };
  const submit = () => {
    setChecked(true);
    onSubmit({ ok: wrong.length === 0, marks: [...marks] });
  };
  const btn = (r: number, c: number, p: 0 | 1) => {
    const k = key(r, c, p);
    const state = checked && wrong.includes(k) ? 'is-ng' : '';
    return (
      <button
        type="button"
        className={`pt-mark pt-p${p} ${marks.has(k) ? 'is-on' : ''} ${state}`}
        aria-pressed={marks.has(k)}
        aria-label={`${m.rows[r]}・${m.cols[c]}の${p === 0 ? m.rowPlayer : m.colPlayer}の数字 ${m.cells[r][c][p]}`}
        onClick={() => toggle(k)}
      >
        {m.cells[r][c][p]}
      </button>
    );
  };
  return (
    <div>
      <TableShell m={m} cell={(r, c) => (
        <td key={c} className="pt-cell">
          {btn(r, c, 0)} <span className="pt-sep">,</span> {btn(r, c, 1)}
        </td>
      )} />
      <p className="muted pt-help">数字を押すと丸い印がつきます。もう一度押すと外れます。</p>
      <div className="actions">
        <button type="button" className="btn btn-primary" onClick={submit}>答え合わせ</button>
      </div>
      {checked && (
        <p className={`feedback ${wrong.length === 0 ? 'feedback-pass' : 'feedback-fail'}`} role="status">
          {wrong.length === 0 ? <strong>印はすべて正しくついています。</strong> : <><strong>{wrong.length}か所が違います。</strong>黄色の枠の数字を見直しましょう（このまま先へ進むこともできます）。</>}
        </p>
      )}
    </div>
  );
}

/** 相手がどう出ても損になる手を、1つずつ消していく */
export function EliminateTable({ m, saved, onSubmit }: { m: Matrix; saved?: TableAnswer; onSubmit: (a: TableAnswer) => void }) {
  const start: Alive = { rows: m.rows.map((_, i) => i), cols: m.cols.map((_, j) => j) };
  const restore = (): Alive => {
    if (!saved?.removed) return start;
    return {
      rows: start.rows.filter((r) => !saved.removed!.includes(`r${r}`)),
      cols: start.cols.filter((c) => !saved.removed!.includes(`c${c}`)),
    };
  };
  const [alive, setAlive] = useState<Alive>(restore);
  const [removed, setRemoved] = useState<string[]>(saved?.removed ?? []);
  const [mistakes, setMistakes] = useState(saved?.mistakes ?? 0);
  const [msg, setMsg] = useState<{ kind: 'pass' | 'fail'; text: string } | null>(saved?.ok ? { kind: 'pass', text: '最後まで消し終えました。' } : null);
  const goal = iesds(m);
  const done = alive.rows.length === goal.rows.length && alive.cols.length === goal.cols.length;

  const tryRemove = (p: 0 | 1, idx: number) => {
    const dom = strictlyDominated(m, p, alive);
    const who = p === 0 ? m.rowPlayer : m.colPlayer;
    const label = p === 0 ? m.rows[idx] : m.cols[idx];
    if (!dom.includes(idx)) {
      setMistakes(mistakes + 1);
      setMsg({ kind: 'fail', text: `「${label}」はまだ消せません。残っている相手の手のどれかに対して、${who}にとって「${label}」より得にならない別の手がない場合があります。` });
      return;
    }
    const next: Alive = p === 0 ? { ...alive, rows: alive.rows.filter((r) => r !== idx) } : { ...alive, cols: alive.cols.filter((c) => c !== idx) };
    const nextRemoved = [...removed, `${p === 0 ? 'r' : 'c'}${idx}`];
    setAlive(next);
    setRemoved(nextRemoved);
    const fin = next.rows.length === goal.rows.length && next.cols.length === goal.cols.length;
    setMsg({ kind: 'pass', text: fin ? '最後まで消し終えました。' : `「${label}」を消しました。` });
    if (fin) onSubmit({ ok: true, removed: nextRemoved, mistakes });
  };
  const stuck = () => {
    if (done) return;
    setMistakes(mistakes + 1);
    setMsg({ kind: 'fail', text: 'まだ消せる手が残っています。消した手を除いて、もう一度それぞれの手を比べてみましょう。' });
  };
  const head = (p: 0 | 1) => (i: number) => {
    const isAlive = p === 0 ? alive.rows.includes(i) : alive.cols.includes(i);
    if (!isAlive || done) return null;
    return (
      <button type="button" className="pt-x" onClick={() => tryRemove(p, i)} aria-label={`${p === 0 ? m.rows[i] : m.cols[i]}を消す`}>
        消す
      </button>
    );
  };
  return (
    <div>
      <TableShell m={m} alive={alive} rowHead={head(0)} colHead={head(1)} cell={(r, c) => (
        <td key={c} className="pt-cell">
          <Pay v={m.cells[r][c][0]} p={0} /> <span className="pt-sep">,</span> <Pay v={m.cells[r][c][1]} p={1} />
        </td>
      )} />
      {!done && (
        <div className="actions">
          <button type="button" className="btn" onClick={stuck}>これ以上は消せない</button>
          {removed.length > 0 && (
            <button type="button" className="btn btn-quiet" onClick={() => { setAlive(start); setRemoved([]); setMsg(null); }}>
              最初からやり直す
            </button>
          )}
        </div>
      )}
      {msg && <p className={`feedback ${msg.kind === 'pass' ? 'feedback-pass' : 'feedback-fail'}`} role="status">{msg.text}</p>}
    </div>
  );
}
