import { useState } from 'react';
import type { AuctionDecide, MatchingDecide, Plot } from '../content/types';
import { botBid, randInt } from '../game/auction';
import { blockingPairs, deferredAcceptance, type Match } from '../game/matching';
import { parseNum } from '../game/parse';

/* =========================================================
   オークション
   ========================================================= */
export type AuctionRound = { value: number; estimate?: number; bid: number; others: number[]; win: boolean; price: number; profit: number };
export type AuctionAnswer = { rounds: AuctionRound[]; total: number };

const FORMAT_RULE: Record<AuctionDecide['format'], string> = {
  first: '一番高い額を書いた人が、自分の書いた額を払って買います。',
  second: '一番高い額を書いた人が買い、払うのは2番目に高い額です。',
  english: '値段が少しずつ上がっていきます。最後まで降りなかった人が、その時点の値段で買います。',
  common: '品物の本当の価値は全員にとって同じですが、誰にも分かりません。各自は、誤差のある見積もりだけを知っています。一番高い額を書いた人が、その額を払って買います。',
};

function newRound(d: AuctionDecide) {
  const others = d.bidders - 1;
  if (d.format === 'common') {
    const truth = randInt(d.valueMin, d.valueMax, Math.random);
    const n = d.noise ?? 0;
    const est = () => truth + randInt(-n, n, Math.random);
    return { value: truth, estimate: est(), otherEst: Array.from({ length: others }, est) };
  }
  return { value: randInt(d.valueMin, d.valueMax, Math.random), otherEst: Array.from({ length: others }, () => randInt(d.valueMin, d.valueMax, Math.random)) };
}

export function AuctionPlay({ d, saved, onSave }: { d: AuctionDecide; saved?: AuctionAnswer; onSave: (a: AuctionAnswer) => void }) {
  const [rounds, setRounds] = useState<AuctionRound[]>(saved?.rounds ?? []);
  const [cur, setCur] = useState(() => newRound(d));
  const [bid, setBid] = useState('');
  const [price, setPrice] = useState(d.valueMin); // 競り上げの今の値段
  const u = d.unit ?? '万円';
  const done = rounds.length >= d.rounds;
  const step = Math.max(1, Math.round((d.valueMax - d.valueMin) / 20));

  const settle = (myBid: number) => {
    const others = cur.otherEst.map((v) => botBid(d.format, v, d.bidders, d.noise));
    const all = [myBid, ...others];
    const top = Math.max(...all);
    // 同額なら bot を優先（自分が勝ったと思い込まないように）
    const win = myBid === top && others.every((o) => o < top);
    const sorted = [...all].sort((a, b) => b - a);
    // 競り上げは、最後の相手が降りた時点の値段（画面のボタンに出した額）を払う
    const pay = d.format === 'english' ? myBid : d.format === 'second' ? sorted[1] : top;
    const profit = win ? cur.value - pay : 0;
    const r: AuctionRound = { value: cur.value, estimate: cur.estimate, bid: myBid, others, win, price: pay, profit };
    const next = [...rounds, r];
    setRounds(next);
    setBid('');
    setPrice(d.valueMin);
    setCur(newRound(d));
    if (next.length >= d.rounds) onSave({ rounds: next, total: next.reduce((s, x) => s + x.profit, 0) });
  };
  const n = parseNum(bid);
  const bots = cur.otherEst.map((v) => botBid(d.format, v, d.bidders, d.noise));
  // 競り上げ：自分以外が全員降りたら、その値段で落札
  const englishLeft = bots.filter((b) => b >= price).length;

  return (
    <div className="play">
      <p className="play-meta">{FORMAT_RULE[d.format]}参加者は {d.bidders} 人（あなたと bot {d.bidders - 1} 人）。全 {d.rounds} 回。</p>
      {!done && (
        <div className="auction-now">
          <p className="note">
            {rounds.length + 1}回目：{d.format === 'common'
              ? <>あなたの見積もりは <strong>{cur.estimate}{u}</strong>（本当の価値との差は ±{d.noise}{u} 以内）</>
              : <>この品物のあなたにとっての価値（評価額）は <strong>{cur.value}{u}</strong></>}
          </p>
          {d.format === 'english' ? (
            englishLeft === 0 ? (
              <div className="actions"><button type="button" className="btn btn-primary" onClick={() => settle(price)}>他の全員が降りました。{price}{u}で買う</button></div>
            ) : (
              <div>
                <p>今の値段：<strong>{price}{u}</strong>（まだ降りていない bot：{englishLeft}人）</p>
                <div className="actions">
                  <button type="button" className="btn btn-primary" onClick={() => setPrice(price + step)}>続ける（{price + step}{u}へ）</button>
                  <button type="button" className="btn" onClick={() => settle(price - step < d.valueMin ? d.valueMin - 1 : price - step)}>ここで降りる</button>
                </div>
              </div>
            )
          ) : (
            <div className="num-input">
              <div className="num-row">
                <input inputMode="numeric" value={bid} aria-label="入札額" onChange={(e) => setBid(e.target.value)} />
                <span>{u}</span>
              </div>
              <div className="actions">
                <button type="button" className="btn btn-primary" disabled={n === null || n < 0} onClick={() => n !== null && settle(n)}>この額で入札する</button>
              </div>
            </div>
          )}
        </div>
      )}
      {rounds.length > 0 && (
        <div className="pt-wrap">
          <table className="payoff play-table">
            <thead>
              <tr><th>回</th><th>{d.format === 'common' ? '見積もり／本当の価値' : '評価額'}</th><th>あなたの入札</th><th>bot の入札</th><th>結果</th><th>利益</th></tr>
            </thead>
            <tbody>
              {rounds.map((r, i) => (
                <tr key={i}>
                  <th>{i + 1}</th>
                  <td>{d.format === 'common' ? `${r.estimate}／${r.value}` : r.value}</td>
                  <td>{d.format === 'english' ? `${r.bid}まで残った` : r.bid}</td>
                  <td>{r.others.join('、')}</td>
                  <td>{r.win ? `落札（${r.price}${u}を払う）` : '落札できず'}</td>
                  <td className={r.profit < 0 ? 'play-d' : ''}>{r.profit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {done && <p className="feedback feedback-pass" role="status"><strong>入札は終わりです。</strong>利益の合計は {rounds.reduce((s, x) => s + x.profit, 0)}{u}です。</p>}
    </div>
  );
}

/* =========================================================
   マッチング
   ========================================================= */
export type MatchingAnswer = { ok?: boolean; match?: Match; pair?: [string, string]; prefs?: string[]; result?: Match };

function PrefTable({ d }: { d: MatchingDecide }) {
  return (
    <div className="match-prefs">
      {[d.left, d.right].map((side, k) => (
        <div key={k} className="pt-wrap">
          <table className="payoff">
            <thead><tr><th>{k === 0 ? '申し込む側' : '受け入れる側'}</th><th>希望の順（左ほど上位）</th></tr></thead>
            <tbody>{side.map((s) => <tr key={s.name}><th>{s.name}</th><td className="match-pref">{s.prefs.join(' ＞ ')}</td></tr>)}</tbody>
          </table>
        </div>
      ))}
    </div>
  );
}

function MatchPicker({ d, value, onChange, disabled }: { d: MatchingDecide; value: Match; onChange: (m: Match) => void; disabled?: boolean }) {
  return (
    <div className="match-picker">
      {d.left.map((l) => (
        <label key={l.name} className="tally-field">
          <span>{l.name}の相手</span>
          <select value={value[l.name] ?? ''} disabled={disabled} onChange={(e) => onChange({ ...value, [l.name]: e.target.value })}>
            <option value="">選ぶ</option>
            {d.right.map((r) => <option key={r.name} value={r.name}>{r.name}</option>)}
          </select>
        </label>
      ))}
    </div>
  );
}

const sameMatch = (a: Match, b: Match) => Object.keys(b).length === Object.keys(a).length && Object.keys(b).every((k) => a[k] === b[k]);
const showMatch = (m: Match) => Object.entries(m).map(([l, r]) => `${l}–${r}`).join('、');

export function MatchingPlay({ d, saved, onSave }: { d: MatchingDecide; saved?: MatchingAnswer; onSave: (a: MatchingAnswer) => void }) {
  const [m, setM] = useState<Match>(saved?.match ?? {});
  const [pair, setPair] = useState<[string, string]>(saved?.pair ?? ['', '']);
  const [prefs, setPrefs] = useState<string[]>(saved?.prefs ?? d.left.find((l) => l.name === d.you)?.prefs ?? []);
  const [checked, setChecked] = useState(Boolean(saved));
  const used = Object.values(m).filter(Boolean);
  const oneToOne = used.length === new Set(used).size;
  const full = d.left.every((l) => m[l.name]);

  if (d.mode === 'assign') {
    const bp = full && oneToOne ? blockingPairs(m, d.left, d.right) : [];
    return (
      <div className="play">
        <PrefTable d={d} />
        <MatchPicker d={d} value={m} onChange={(x) => { setM(x); setChecked(false); }} />
        {!oneToOne && <p className="note note-error">同じ相手を2人に割り当てています。</p>}
        <div className="actions">
          <button type="button" className="btn btn-primary" disabled={!full || !oneToOne} onClick={() => { setChecked(true); onSave({ match: m }); }}>この組み合わせで決める</button>
        </div>
        {checked && full && oneToOne && (
          <p className="note" role="status">
            あなたの組み合わせ：{showMatch(m)}。{bp.length === 0 ? '互いに今の相手より好きな組は、ありません。' : `互いに今の相手より好きな組が ${bp.length} 組あります（${bp.map((p) => p.join('と')).join('、')}）。`}
          </p>
        )}
      </div>
    );
  }
  if (d.mode === 'blocking') {
    const given = d.given ?? {};
    const truth = blockingPairs(given, d.left, d.right);
    const ok = truth.some(([a, b]) => a === pair[0] && b === pair[1]);
    return (
      <div className="play">
        <PrefTable d={d} />
        <p className="note">今の組み合わせ：{showMatch(given)}</p>
        <div className="match-picker">
          <label className="tally-field"><span>申し込む側</span>
            <select value={pair[0]} onChange={(e) => { setPair([e.target.value, pair[1]]); setChecked(false); }}>
              <option value="">選ぶ</option>{d.left.map((l) => <option key={l.name}>{l.name}</option>)}
            </select></label>
          <label className="tally-field"><span>受け入れる側</span>
            <select value={pair[1]} onChange={(e) => { setPair([pair[0], e.target.value]); setChecked(false); }}>
              <option value="">選ぶ</option>{d.right.map((r) => <option key={r.name}>{r.name}</option>)}
            </select></label>
        </div>
        <div className="actions">
          <button type="button" className="btn btn-primary" disabled={!pair[0] || !pair[1]} onClick={() => { setChecked(true); onSave({ pair, ok }); }}>答え合わせ</button>
        </div>
        {checked && (
          <p className={`feedback ${ok ? 'feedback-pass' : 'feedback-fail'}`} role="status">
            {ok ? <strong>そのとおりです。この2人は、互いに今の相手より相手を好んでいます。</strong>
              : <><strong>違います。</strong>2人とも、今の相手よりこの相手の方を上位にしているかを、希望の表で確かめましょう（このまま先へ進むこともできます）。</>}
          </p>
        )}
      </div>
    );
  }
  if (d.mode === 'da') {
    const truth = deferredAcceptance(d.left, d.right);
    const ok = sameMatch(m, truth);
    return (
      <div className="play">
        <PrefTable d={d} />
        <MatchPicker d={d} value={m} onChange={(x) => { setM(x); setChecked(false); }} />
        <div className="actions">
          <button type="button" className="btn btn-primary" disabled={!full || !oneToOne} onClick={() => { setChecked(true); onSave({ match: m, ok }); }}>答え合わせ</button>
        </div>
        {checked && (
          <p className={`feedback ${ok ? 'feedback-pass' : 'feedback-fail'}`} role="status">
            {ok ? <strong>正しい結果です。</strong> : <><strong>違います。</strong>申し込みと仮の受け入れを、1回ずつ紙に書いて回してみましょう（このまま先へ進むこともできます）。</>}
          </p>
        )}
      </div>
    );
  }
  // misreport：「あなた」の希望の順を入れ替えて、結果を比べる
  const you = d.you ?? d.left[0].name;
  const truthful = deferredAcceptance(d.left, d.right);
  const reported = deferredAcceptance(d.left.map((l) => (l.name === you ? { ...l, prefs } : l)), d.right);
  const trueRank = (r?: string) => (r ? d.left.find((l) => l.name === you)!.prefs.indexOf(r) + 1 : null);
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= prefs.length) return;
    const p = [...prefs];
    [p[i], p[j]] = [p[j], p[i]];
    setPrefs(p);
    setChecked(false);
  };
  return (
    <div className="play">
      <PrefTable d={d} />
      <p className="note">あなたは「{you}」です。本当の希望は {d.left.find((l) => l.name === you)!.prefs.join(' ＞ ')} ですが、申し込みに書く順は変えられます。</p>
      <ol className="match-order">
        {prefs.map((p, i) => (
          <li key={p}>
            <span>{i + 1}位：{p}</span>
            <button type="button" className="btn btn-quiet" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`${p}を上へ`}>↑</button>
            <button type="button" className="btn btn-quiet" onClick={() => move(i, 1)} disabled={i === prefs.length - 1} aria-label={`${p}を下へ`}>↓</button>
          </li>
        ))}
      </ol>
      <div className="actions">
        <button type="button" className="btn btn-primary" onClick={() => { setChecked(true); onSave({ prefs, result: reported }); }}>この順で申し込む</button>
      </div>
      {checked && (
        <p className="note" role="status">
          正直に書いたとき、あなたの相手は {truthful[you] ?? 'なし'}（本当の希望で{trueRank(truthful[you]) ?? '—'}位）。
          この順で書いたとき、あなたの相手は {reported[you] ?? 'なし'}（本当の希望で{trueRank(reported[you]) ?? '—'}位）。
        </p>
      )}
    </div>
  );
}

/* =========================================================
   折れ線のグラフ（反応曲線など）
   ========================================================= */
const LINE_COLORS = ['var(--accent)', 'var(--coral)', 'var(--pass-fill)', 'var(--yellow)'];

export function PlotView({ p }: { p: Plot }) {
  const W = 420;
  const H = 320;
  const L = 52;
  const B = 44;
  const sx = (x: number) => L + (x / p.xMax) * (W - L - 16);
  const sy = (y: number) => H - B - (y / p.yMax) * (H - B - 16);
  const ticks = (max: number) => {
    const s = max <= 10 ? 1 : max <= 20 ? 2 : max <= 50 ? 5 : max <= 100 ? 10 : Math.ceil(max / 10);
    return Array.from({ length: Math.floor(max / s) + 1 }, (_, i) => i * s);
  };
  return (
    <div className="pt-wrap">
      <svg className="plot-svg" viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: W }} role="img" aria-label={`${p.xLabel}と${p.yLabel}のグラフ`}>
        {ticks(p.xMax).map((t) => <g key={`x${t}`}><line x1={sx(t)} y1={sy(0)} x2={sx(t)} y2={sy(p.yMax)} className="plot-grid" /><text x={sx(t)} y={H - B + 16} textAnchor="middle" className="plot-tick">{t}</text></g>)}
        {ticks(p.yMax).map((t) => <g key={`y${t}`}><line x1={sx(0)} y1={sy(t)} x2={sx(p.xMax)} y2={sy(t)} className="plot-grid" /><text x={L - 8} y={sy(t) + 4} textAnchor="end" className="plot-tick">{t}</text></g>)}
        <line x1={sx(0)} y1={sy(0)} x2={sx(p.xMax)} y2={sy(0)} className="plot-axis" />
        <line x1={sx(0)} y1={sy(0)} x2={sx(0)} y2={sy(p.yMax)} className="plot-axis" />
        <text x={(L + W) / 2} y={H - 6} textAnchor="middle" className="plot-label">{p.xLabel}</text>
        <text x={14} y={(H - B) / 2} textAnchor="middle" className="plot-label" transform={`rotate(-90 14 ${(H - B) / 2})`}>{p.yLabel}</text>
        {p.lines.map((ln, i) => (
          <polyline key={i} points={ln.points.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')} fill="none" stroke={LINE_COLORS[i % 4]} strokeWidth={4} strokeLinejoin="round" />
        ))}
        {p.points?.map((pt, i) => (
          <g key={i}>
            <circle cx={sx(pt.x)} cy={sy(pt.y)} r={7} className="plot-pt" />
            <text x={sx(pt.x) + 10} y={sy(pt.y) - 10} className="plot-ptlabel">{pt.label}</text>
          </g>
        ))}
      </svg>
      <ul className="plot-legend">
        {p.lines.map((ln, i) => <li key={i}><span className="plot-key" style={{ background: LINE_COLORS[i % 4] }} />{ln.label}</li>)}
      </ul>
    </div>
  );
}
