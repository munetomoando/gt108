// 第3週（017〜024）の本文で述べている表の性質を、計算で確かめる
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Matrix, Step } from '../../src/content/types';
import { bestResponses, pureNash, strictlyDominated } from '../../src/game/matrix';

const step = (id: string): Step => JSON.parse(readFileSync(`content/steps/${id}.json`, 'utf8'));
const tableOf = (id: string, did = 'a') => (step(id).decide.find((d) => d.id === did) as { matrix: Matrix }).matrix;
const mk = (cells: [number, number][][]): Matrix => ({ rowPlayer: '行', colPlayer: '列', rows: cells.map((_, i) => String(i)), cols: cells[0].map((_, j) => String(j)), cells });
const all = (m: Matrix) => ({ rows: m.rows.map((_, i) => i), cols: m.cols.map((_, j) => j) });
/** 誰も損をせずに誰かが得をする移り先がない欄 */
const pareto = (m: Matrix) => {
  const cs = m.cells.flatMap((row, r) => row.map((p, c) => ({ r, c, p })));
  return cs.filter((x) => !cs.some((y) => y.p[0] >= x.p[0] && y.p[1] >= x.p[1] && (y.p[0] > x.p[0] || y.p[1] > x.p[1]))).map((x) => [x.r, x.c]);
};
/** 海岸通りの客の数（5区画・各100人、近い店へ、同じ距離なら半分ずつ） */
const cafe = (i: number, j: number): [number, number] => {
  let a = 0, b = 0;
  for (let k = 1; k <= 5; k++) {
    const di = Math.abs(k - i), dj = Math.abs(k - j);
    if (di < dj) a += 100; else if (di > dj) b += 100; else { a += 50; b += 50; }
  }
  return [a, b];
};
const walk = (i: number, j: number) => [1, 2, 3, 4, 5].reduce((s, k) => s + Math.min(Math.abs(k - i), Math.abs(k - j)), 0);

describe('第3週のステップの数値', () => {
  it('017：均衡は方式がそろった2つ。確認問題の表は2社とも据え置きだけ', () => {
    expect(pureNash(step('017').scene.matrix!)).toEqual([[0, 0], [1, 1]]);
    expect(step('017').result.mark).toEqual([[0, 0], [1, 1]]);
    expect(pureNash(mk([[[4, 4], [1, 5]], [[5, 1], [2, 2]]]))).toEqual([[1, 1]]);
  });
  it('018：5つの表の、両方の印がそろう欄', () => {
    expect(pureNash(tableOf('018', 'a'))).toEqual([[1, 1]]);
    expect(pureNash(tableOf('018', 'b'))).toEqual([[0, 1]]);
    expect(tableOf('018', 'b').cells[0][1]).toEqual([5, 3]);
    expect(pureNash(tableOf('018', 'c'))).toEqual([[0, 0], [1, 1]]);
    expect(pureNash(tableOf('018', 'd'))).toEqual([[1, 1]]);
    const e = tableOf('018', 'e');
    expect(pureNash(e)).toEqual([[1, 2]]);
    expect(e.cells[1][2]).toEqual([4, 9]);
    // 文房具メーカーの表には、消せる価格帯がない
    expect(strictlyDominated(e, 0, all(e))).toEqual([]);
    expect(strictlyDominated(e, 1, all(e))).toEqual([]);
    // 最善の手に同点がない（各列・各行で印は1つ）
    const b0 = bestResponses(e, 0), b1 = bestResponses(e, 1);
    e.cols.forEach((_, c) => expect(b0.filter((row) => row[c]).length).toBe(1));
    b1.forEach((row) => expect(row.filter(Boolean).length).toBe(1));
    expect(step('018').result.mark).toEqual([[1, 2]]);
    // 確認問題の表：J社が上、K社が中だけ
    expect(pureNash(mk([[[3, 1], [2, 4], [6, 2]], [[5, 0], [1, 2], [4, 1]]]))).toEqual([[0, 1]]);
  });
  it('019：表は客の数のとおりで、均衡は2軒とも区画3。歩く距離は6と3', () => {
    const m = step('019').result.matrix!;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) expect(m.cells[i][j]).toEqual(cafe(i + 1, j + 1));
    expect(pureNash(m)).toEqual([[2, 2]]);
    expect(m.cells[2][2]).toEqual([250, 250]);
    expect(m.cells[1][2][0]).toBe(200); // 区画3の相手に、区画2で200人
    expect(m.cells[2][1][0]).toBe(300); // 相手が区画2なら、区画3で区画3〜5の300人
    expect(m.cells[1][3]).toEqual([250, 250]);
    expect(walk(3, 3)).toBe(6);
    expect(walk(2, 4)).toBe(3);
    expect(step('019').result.bot!.matrix).toEqual(m);
    // 7区画の確認問題：2軒とも区画4だけが均衡
    const c7 = (i: number, j: number): [number, number] => {
      let a = 0, b = 0;
      for (let k = 1; k <= 7; k++) { const di = Math.abs(k - i), dj = Math.abs(k - j); if (di < dj) a += 100; else if (di > dj) b += 100; else { a += 50; b += 50; } }
      return [a, b];
    };
    const m7 = mk([1, 2, 3, 4, 5, 6, 7].map((i) => [1, 2, 3, 4, 5, 6, 7].map((j) => c7(i, j))));
    expect(pureNash(m7)).toEqual([[3, 3]]);
  });
  it('020：均衡は2つ。相手が来る見込みが50%で共同開発と単独が同じ', () => {
    const m = step('020').scene.matrix!;
    expect(pureNash(m)).toEqual([[0, 0], [1, 1]]);
    const p = 0.5;
    expect(p * m.cells[0][0][0] + (1 - p) * m.cells[0][1][0]).toBe(m.cells[1][0][0]);
    expect(m.cells[1][0][0]).toBe(m.cells[1][1][0]); // 単独はいつも4
    // 確認問題の表（鹿狩りの形）
    expect(pureNash(mk([[[9, 9], [0, 5]], [[5, 0], [5, 5]]]))).toEqual([[0, 0], [1, 1]]);
  });
  it('021：均衡は片方だけ出店する2つ', () => {
    const m = tableOf('021', 'b');
    expect(pureNash(m)).toEqual([[0, 1], [1, 0]]);
    expect(step('021').result.mark).toEqual([[0, 1], [1, 0]]);
  });
  it('022：均衡は方式がそろう2つで、得をする側が入れ替わる', () => {
    const m = tableOf('022');
    expect(pureNash(m)).toEqual([[0, 0], [1, 1]]);
    expect(m.cells[0][0]).toEqual([5, 3]);
    expect(m.cells[1][1]).toEqual([3, 5]);
    // 甲社が甲社の方式に決めたら、乙社は合わせる方が得（3 > 0）
    expect(bestResponses(m, 1)[0]).toEqual([true, false]);
  });
  it('023：純粋戦略の均衡がなく、最善の手が循環する', () => {
    const m = tableOf('023');
    expect(pureNash(m)).toEqual([]);
    expect(m.cells[1][0][0]).toBeGreaterThan(m.cells[0][0][0]); // 土土 → A日
    expect(m.cells[1][1][1]).toBeGreaterThan(m.cells[1][0][1]); // A日 → B日
    expect(m.cells[0][1][0]).toBeGreaterThan(m.cells[1][1][0]); // 日日 → A土
    expect(m.cells[0][0][1]).toBeGreaterThan(m.cells[0][1][1]); // A土 → B土
    expect(pureNash(mk([[[2, 0], [0, 3]], [[0, 3], [2, 0]]]))).toEqual([]);
  });
  it('024：均衡は2社とも3月で、パレート効率なのは残りの3欄', () => {
    const m = step('024').scene.matrix!;
    expect(pureNash(m)).toEqual([[1, 1]]);
    expect(pareto(m)).toEqual([[0, 0], [0, 1], [1, 0]]);
    expect(step('024').result.mark).toEqual([[0, 0], [0, 1], [1, 0]]);
    // 確認問題：均衡は2つ、パレート効率なのは2社とも協力だけ
    const q = mk([[[9, 9], [0, 5]], [[5, 0], [5, 5]]]);
    expect(pureNash(q)).toEqual([[0, 0], [1, 1]]);
    expect(pareto(q)).toEqual([[0, 0]]);
  });
});
