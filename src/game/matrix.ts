// 利得表の計算。画面部品と内容の検算テストの両方から使う純粋関数
import type { Matrix } from '../content/types';

export type Alive = { rows: number[]; cols: number[] };

const all = (m: Matrix): Alive => ({ rows: m.rows.map((_, i) => i), cols: m.cols.map((_, j) => j) });

/** player の利得。player 0 は行の人、1 は列の人 */
const pay = (m: Matrix, r: number, c: number, player: 0 | 1) => m.cells[r][c][player];

/** 各欄で、その人の手が相手の手に対する最善手かどうか */
export function bestResponses(m: Matrix, player: 0 | 1): boolean[][] {
  return m.rows.map((_, r) =>
    m.cols.map((_, c) => {
      if (player === 0) return m.rows.every((_, r2) => pay(m, r, c, 0) >= pay(m, r2, c, 0));
      return m.cols.every((_, c2) => pay(m, r, c, 1) >= pay(m, r, c2, 1));
    }),
  );
}

/** a が b を強く支配するか（残っている相手の手すべてで厳密に大きい） */
function dominates(m: Matrix, player: 0 | 1, a: number, b: number, alive: Alive): boolean {
  const others = player === 0 ? alive.cols : alive.rows;
  return others.every((o) => (player === 0 ? pay(m, a, o, 0) > pay(m, b, o, 0) : pay(m, o, a, 1) > pay(m, o, b, 1)));
}

/** 残っている手のうち、別の残っている手に強く支配される手の番号 */
export function strictlyDominated(m: Matrix, player: 0 | 1, alive: Alive): number[] {
  const own = player === 0 ? alive.rows : alive.cols;
  return own.filter((b) => own.some((a) => a !== b && dominates(m, player, a, b, alive)));
}

/** 他のすべての手を強く支配する手。なければ null */
export function dominantStrategy(m: Matrix, player: 0 | 1): number | null {
  const al = all(m);
  const own = player === 0 ? al.rows : al.cols;
  return own.find((a) => own.every((b) => b === a || dominates(m, player, a, b, al))) ?? null;
}

/** 強く支配される手の逐次消去で残る手 */
export function iesds(m: Matrix): Alive {
  let alive = all(m);
  for (;;) {
    const dr = strictlyDominated(m, 0, alive);
    const dc = strictlyDominated(m, 1, alive);
    if (dr.length === 0 && dc.length === 0) return alive;
    alive = { rows: alive.rows.filter((r) => !dr.includes(r)), cols: alive.cols.filter((c) => !dc.includes(c)) };
  }
}

/** 純粋戦略のナッシュ均衡（両者とも最善手になっている欄） */
export function pureNash(m: Matrix): [number, number][] {
  const b0 = bestResponses(m, 0);
  const b1 = bestResponses(m, 1);
  const out: [number, number][] = [];
  m.rows.forEach((_, r) => m.cols.forEach((_, c) => b0[r][c] && b1[r][c] && out.push([r, c])));
  return out;
}

/** 確率の配列から番号を1つ選ぶ。確率0の番号は選ばない */
export function sampleIndex(probs: number[], rand: () => number = Math.random): number {
  const u = rand();
  let acc = 0;
  let last = 0;
  for (let i = 0; i < probs.length; i++) {
    if (probs[i] <= 0) continue;
    last = i;
    acc += probs[i];
    if (u < acc) return i;
  }
  return last;
}
