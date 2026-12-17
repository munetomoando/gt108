// 本文で述べている表の性質（支配・均衡・逐次消去の結果）を、計算で確かめる
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Matrix, Step } from '../../src/content/types';
import { bestResponses, dominantStrategy, iesds, pureNash, strictlyDominated, type Alive } from '../../src/game/matrix';

const step = (id: string): Step => JSON.parse(readFileSync(`content/steps/${id}.json`, 'utf8'));
const tableOf = (id: string, did = 'a') => (step(id).decide.find((d) => d.id === did) as { matrix: Matrix }).matrix;

/** 消える順番（各回に消える行の名前） */
function order(m: Matrix): string[][] {
  let al: Alive = { rows: m.rows.map((_, i) => i), cols: m.cols.map((_, j) => j) };
  const out: string[][] = [];
  for (;;) {
    const dr = strictlyDominated(m, 0, al);
    const dc = strictlyDominated(m, 1, al);
    if (!dr.length && !dc.length) return out;
    out.push([...dr.map((i) => `行${m.rows[i]}`), ...dc.map((j) => `列${m.cols[j]}`)]);
    al = { rows: al.rows.filter((r) => !dr.includes(r)), cols: al.cols.filter((c) => !dc.includes(c)) };
  }
}

describe('ステップの数値', () => {
  it('001・011：両店とも値下げが支配戦略', () => {
    for (const id of ['001', '011']) {
      const m = step(id).scene.matrix!;
      expect(dominantStrategy(m, 0)).toBe(1);
      expect(dominantStrategy(m, 1)).toBe(1);
    }
  });
  it('004：2つの均衡があり、どちらも3ずつ', () => {
    const m = step('004').scene.matrix!;
    expect(pureNash(m)).toEqual([[0, 0], [1, 1]]);
  });
  it('005：向かいの店は据え置きが支配戦略', () => {
    expect(dominantStrategy(step('005').scene.matrix!, 1)).toBe(1);
  });
  it('009：評判を気にすると、自店が据え置くときの隣の最善は据え置き', () => {
    const m = tableOf('009');
    expect(bestResponses(m, 1)[0]).toEqual([true, false]);
  });
  it('010：C店だけ行うと 50, 25', () => {
    expect(tableOf('010').cells[1][0]).toEqual([50, 25]);
  });
  it('012：均衡は2社とも3月で、2社とも6月より損', () => {
    const m = tableOf('012');
    expect(pureNash(m)).toEqual([[1, 1]]);
    expect(m.cells[0][0][0]).toBeGreaterThan(m.cells[1][1][0]);
  });
  it('014：E低→F低→E高→F高 の順に消え、中・中が残る', () => {
    const m = tableOf('014');
    expect(order(m)).toEqual([['行低'], ['列低'], ['行高'], ['列高']]);
    expect(iesds(m)).toEqual({ rows: [1], cols: [1] });
  });
  it('015：5・6→1→4→2 の順に消え、3で利益15千円', () => {
    const m = tableOf('015');
    expect(order(m).map((r) => r.filter((x) => x.startsWith('行')))).toEqual([['行5', '行6'], ['行1'], ['行4'], ['行2']]);
    expect(iesds(m)).toEqual({ rows: [2], cols: [2] });
    expect(m.cells[2][2][0]).toBe(15);
    const d = step('015').decide.find((x) => x.id === 'b') as { answer: number };
    expect(d.answer).toBe(15);
  });
});
