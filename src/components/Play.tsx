import { useMemo, useState } from 'react';
import type { BotName, ChainDecide, Matrix, RepeatDecide, TournamentDecide } from '../content/types';
import { BOT_DESC, BOT_LABEL, botMove, playRound, runTournament, type History } from '../game/bots';
import { seeded } from '../game/auction';

/* =========================================================
   繰り返しの対戦
   ========================================================= */
export type RepeatAnswer = { history: History; total: [number, number]; opponent: BotName; ended: boolean; guess?: BotName; ok?: boolean };

export function RepeatPlay({ d, saved, onSave }: { d: RepeatDecide; saved?: RepeatAnswer; onSave: (a: RepeatAnswer) => void }) {
  const pool = Array.isArray(d.opponent) ? d.opponent : [d.opponent];
  const [opponent] = useState<BotName>(() => saved?.opponent ?? pool[Math.floor(Math.random() * pool.length)]);
  const [h, setH] = useState<History>(saved?.history ?? []);
  const [ended, setEnded] = useState(saved?.ended ?? false);
  const [guess, setGuess] = useState<BotName | null>(saved?.guess ?? null);
  const m = d.matrix;
  const total = h.reduce<[number, number]>((t, [a, b]) => [t[0] + m.cells[a][b][0], t[1] + m.cells[a][b][1]], [0, 0]);
  const hidden = Array.isArray(d.opponent);

  const play = (me: number) => {
    // bot は、自分から見た履歴 [bot, あなた] ではなく、[あなた, bot] の並びで考える（botMove の約束）
    const r = playRound(m, me, botMove(opponent, h, m), d.noise ?? 0, Math.random);
    const next: History = [...h, [r.me, r.bot]];
    const stop = next.length >= d.rounds || (d.continueProb !== undefined && Math.random() >= d.continueProb);
    setH(next);
    if (stop) {
      setEnded(true);
      const t = next.reduce<[number, number]>((s, [a, b]) => [s[0] + m.cells[a][b][0], s[1] + m.cells[a][b][1]], [0, 0]);
      if (!d.guess) onSave({ history: next, total: t, opponent, ended: true });
    }
  };

  return (
    <div className="play">
      {!hidden && <p className="note">相手：{BOT_LABEL[opponent]}（{BOT_DESC[opponent]}）</p>}
      <p className="play-meta">
        {d.continueProb !== undefined
          ? `毎回、次の回がある確率は ${Math.round(d.continueProb * 100)}% です。`
          : `全 ${d.rounds} 回`}
        {d.noise ? `　手がときどき逆になります（${Math.round(d.noise * 100)}%）。` : ''}
      </p>
      <PlayTable m={m} h={h} />
      {!ended ? (
        <div className="actions">
          {m.rows.map((r, i) => (
            <button key={i} type="button" className="btn btn-primary" onClick={() => play(i)}>{h.length + 1}回目：{r}</button>
          ))}
        </div>
      ) : (
        <p className="feedback feedback-pass" role="status">
          <strong>対戦は {h.length} 回で終わりました。</strong>合計：あなた {total[0]}、相手 {total[1]}
          {hidden && d.guess && saved?.guess !== undefined && <>。相手は「{BOT_LABEL[opponent]}」でした</>}
          {hidden && !d.guess && <>。相手は「{BOT_LABEL[opponent]}」でした</>}
        </p>
      )}
      {ended && d.guess && (
        <div className="play-guess">
          <p className="decide-sub">相手の性格はどれだと思いますか。</p>
          <div className="choice">
            {pool.map((b) => (
              <label key={b} className={`choice-item ${guess === b ? 'is-selected' : ''}`}>
                <input type="radio" checked={guess === b} disabled={saved?.guess !== undefined} onChange={() => setGuess(b)} />
                <span><strong>{BOT_LABEL[b]}</strong>：{BOT_DESC[b]}</span>
              </label>
            ))}
          </div>
          {saved?.guess === undefined ? (
            <div className="actions">
              <button type="button" className="btn btn-primary" disabled={!guess}
                onClick={() => guess && onSave({ history: h, total, opponent, ended: true, guess, ok: guess === opponent })}>
                答え合わせ
              </button>
            </div>
          ) : (
            <p className={`feedback ${saved.ok ? 'feedback-pass' : 'feedback-fail'}`} role="status">
              <strong>{saved.ok ? '当たりです。' : '違います。'}</strong>相手は「{BOT_LABEL[opponent]}」でした。履歴の表で、相手の手があなたの前の回の手とどう関係しているかを見直してみましょう。
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function PlayTable({ m, h }: { m: Matrix; h: History }) {
  if (h.length === 0) return <p className="muted">まだ対戦していません。</p>;
  return (
    <div className="pt-wrap">
      <table className="payoff play-table">
        <thead>
          <tr><th>回</th><th>あなた（{m.rowPlayer}）</th><th>相手（{m.colPlayer}）</th><th>あなた</th><th>相手</th></tr>
        </thead>
        <tbody>
          {h.map(([a, b], i) => (
            <tr key={i}>
              <th>{i + 1}</th>
              <td className={a === 1 ? 'play-d' : ''}>{m.rows[a]}</td>
              <td className={b === 1 ? 'play-d' : ''}>{m.cols[b]}</td>
              <td><span className="pt-p0">{m.cells[a][b][0]}</span></td>
              <td><span className="pt-p1">{m.cells[a][b][1]}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* =========================================================
   総当たり戦
   ========================================================= */
export type TournamentAnswer = { rule: number[]; ranking: { name: string; total: number }[] };

export function TournamentPlay({ d, saved, onSave }: { d: TournamentDecide; saved?: TournamentAnswer; onSave: (a: TournamentAnswer) => void }) {
  const [rule, setRule] = useState<(number | null)[]>(saved?.rule ?? [null, null, null]);
  const m = d.matrix;
  const qs = ['最初の回', `相手が前の回に「${m.cols[0]}」だったとき`, `相手が前の回に「${m.cols[1]}」だったとき`];
  const ready = rule.every((x) => x !== null);
  const run = () => {
    const ranking = runTournament(rule as number[], d.opponents, m, d.rounds, d.noise ?? 0, seeded(rule.join('').length * 7 + Number(rule.join('')) + 1));
    onSave({ rule: rule as number[], ranking });
  };
  return (
    <div className="play">
      <p className="play-meta">
        あなたの行動計画を、{d.opponents.map((o) => BOT_LABEL[o]).join('・')}との総当たり戦（各 {d.rounds} 回）に出します。
        {d.noise ? `手がときどき逆になります（${Math.round(d.noise * 100)}%）。` : ''}
      </p>
      {qs.map((q, i) => (
        <fieldset key={i} className="wo-scene" disabled={Boolean(saved)}>
          <legend>{q}</legend>
          <div className="actions">
            {m.rows.map((r, j) => (
              <label key={j} className={`choice-item play-opt ${rule[i] === j ? 'is-selected' : ''}`}>
                <input type="radio" checked={rule[i] === j} onChange={() => setRule(rule.map((x, k) => (k === i ? j : x)))} />
                {r}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      {!saved ? (
        <div className="actions">
          <button type="button" className="btn btn-primary" disabled={!ready} onClick={run}>総当たり戦に出す</button>
        </div>
      ) : (
        <div className="pt-wrap">
          <table className="payoff play-table">
            <thead><tr><th>順位</th><th>行動計画</th><th>合計</th></tr></thead>
            <tbody>
              {saved.ranking.map((r, i) => (
                <tr key={r.name} className={r.name === 'あなた' ? 'is-you' : ''}>
                  <th>{i + 1}</th><td>{r.name}</td><td>{r.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   順に参入してくる相手（チェーンストア）
   ========================================================= */
export type ChainAnswer = { towns: ('none' | 'fight' | 'accommodate')[]; total: number; theirs: number };

export function ChainPlay({ d, saved, onSave }: { d: ChainDecide; saved?: ChainAnswer; onSave: (a: ChainAnswer) => void }) {
  const [towns, setTowns] = useState<ChainAnswer['towns']>(saved?.towns ?? []);
  const [pending, setPending] = useState<boolean | null>(null); // 今の町で参入されたか
  const fought = towns.includes('fight');
  const done = towns.length >= d.towns;
  const idx = (t: ChainAnswer['towns'][number]) => (t === 'none' ? 0 : t === 'fight' ? 1 : 2);
  const sum = (ts: ChainAnswer['towns']) => ts.reduce((s, t) => s + d.mine[idx(t)], 0);
  const sumT = (ts: ChainAnswer['towns']) => ts.reduce((s, t) => s + d.theirs[idx(t)], 0);
  const enterProb = fought ? d.enterProb.afterFight : d.enterProb.base;

  const arrive = () => setPending(Math.random() < enterProb);
  const finish = (t: ChainAnswer['towns'][number]) => {
    const next = [...towns, t];
    setTowns(next);
    setPending(null);
    if (next.length >= d.towns) onSave({ towns: next, total: sum(next), theirs: sumT(next) });
  };
  const label = useMemo(() => ({ none: '参入しなかった', fight: '参入し、値下げで戦った', accommodate: '参入し、共存した' }), []);
  return (
    <div className="play">
      <p className="play-meta">町は全部で {d.towns} つ。あなたの利益は、参入されない {d.mine[0]}、戦う {d.mine[1]}、共存 {d.mine[2]}。</p>
      {towns.length > 0 && (
        <ol className="chain-list">
          {towns.map((t, i) => <li key={i}>{i + 1}つめの町：地元企業は{label[t]}（あなた {d.mine[idx(t)]}）</li>)}
        </ol>
      )}
      {!done && pending === null && (
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={arrive}>{towns.length + 1}つめの町の様子を見る</button>
        </div>
      )}
      {!done && pending === false && (
        <div>
          <p className="note">{towns.length + 1}つめの町の地元企業は、参入しませんでした。</p>
          <div className="actions"><button type="button" className="btn btn-primary" onClick={() => finish('none')}>次へ</button></div>
        </div>
      )}
      {!done && pending === true && (
        <div>
          <p className="note">{towns.length + 1}つめの町に、地元企業が参入してきました。どうしますか。</p>
          <div className="actions">
            <button type="button" className="btn btn-primary" onClick={() => finish('fight')}>値下げで戦う</button>
            <button type="button" className="btn btn-primary" onClick={() => finish('accommodate')}>共存する</button>
          </div>
        </div>
      )}
      {done && <p className="feedback feedback-pass" role="status"><strong>{d.towns}つの町が終わりました。</strong>あなたの合計は {sum(towns)} です。</p>}
    </div>
  );
}
