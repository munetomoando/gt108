// 第4週（025〜032）の本文で述べている確率と期待値を、計算で確かめる
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Matrix, Step } from '../../src/content/types';
import { botMove, type History } from '../../src/game/bots';
import { pureNash } from '../../src/game/matrix';

const step = (id: string): Step => JSON.parse(readFileSync(`content/steps/${id}.json`, 'utf8'));
const num = (id: string, did: string) => step(id).decide.find((d) => d.id === did) as { answer: number; tol: number };
/** 行の人が上の行を選ぶ確率 p のときの、列の人の各列の期待値 */
const colEV = (m: Matrix, p: number) => [0, 1].map((c) => p * m.cells[0][c][1] + (1 - p) * m.cells[1][c][1]);
/** 列の人が左の列を選ぶ確率 q のときの、行の人の各行の期待値 */
const rowEV = (m: Matrix, q: number) => [0, 1].map((r) => q * m.cells[r][0][0] + (1 - q) * m.cells[r][1][0]);
/** 列の人を迷わせる、行の人の上の行の確率 */
const pRow = (m: Matrix) => {
  const [a, b, c, d] = [m.cells[0][0][1], m.cells[1][0][1], m.cells[0][1][1], m.cells[1][1][1]];
  return (d - b) / (a - b - c + d);
};
/** 行の人を迷わせる、列の人の左の列の確率 */
const qCol = (m: Matrix) => {
  const [a, b, c, d] = [m.cells[0][0][0], m.cells[0][1][0], m.cells[1][0][0], m.cells[1][1][0]];
  return (d - b) / (a - b - c + d);
};
const near = (x: number, ans: { answer: number; tol: number }) => expect(Math.abs(x - ans.answer)).toBeLessThanOrEqual(ans.tol);
const mk = (cells: [number, number][][]): Matrix => ({ rowPlayer: '行', colPlayer: '列', rows: ['0', '1'], cols: ['0', '1'], cells });

describe('第4週のステップの数値', () => {
  it('025：ゼロ和で、純粋戦略の均衡がない。半々に巡回すると学習する相手は夜に来る', () => {
    const m = (step('025').decide[0] as { matrix: Matrix }).matrix;
    m.cells.flat().forEach(([a, b]) => expect(a + b).toBe(0));
    expect(pureNash(m)).toEqual([]);
    const half: History = Array.from({ length: 10 }, (_, i) => [i % 2, 0] as [number, number]);
    expect(botMove('learn', half, m)).toBe(1);
    // 夜ばかりなら昼に、昼ばかりなら夜に来る
    expect(botMove('learn', [[1, 0], [1, 0], [1, 0]], m)).toBe(0);
    expect(botMove('learn', [[0, 0], [0, 0], [0, 0]], m)).toBe(1);
    // 10日で半々のとき、相手の合計：夜なら −5 ＋ 15、昼なら −5 ＋ 5
    expect(colEV(m, 0.5).map((x) => x * 10)).toEqual([0, 10]);
  });
  it('026：50%のとき相手は昼0・夜1。迷うのは昼3分の1、期待値は3分の1', () => {
    const m = step('026').scene.matrix!;
    const [d, n] = colEV(m, 0.5);
    near(d, num('026', 'a'));
    near(n, num('026', 'b'));
    expect(pRow(m)).toBeCloseTo(1 / 3, 10);
    near(pRow(m) * 100, num('026', 'c'));
    colEV(m, 1 / 3).forEach((x) => expect(x).toBeCloseTo(1 / 3, 10));
    // 確認問題：20%なら昼0.6、夜−0.2
    const [d2, n2] = colEV(m, 0.2);
    expect(d2).toBeCloseTo(0.6, 10);
    expect(n2).toBeCloseTo(-0.2, 10);
  });
  it('027：相手は昼3分の2、店の期待値は −3分の1。確認問題は40%', () => {
    const m = step('027').scene.matrix!;
    expect(qCol(m)).toBeCloseTo(2 / 3, 10);
    near(qCol(m) * 100, num('027', 'a'));
    rowEV(m, 2 / 3).forEach((x) => expect(x).toBeCloseTo(-1 / 3, 10));
    near(-1 / 3, num('027', 'b'));
    const q = mk([[[2, -2], [-1, 1]], [[-1, 1], [1, -1]]]);
    expect(qCol(q)).toBeCloseTo(0.4, 10);
    rowEV(q, 0.4).forEach((x) => expect(x).toBeCloseTo(0.2, 10));
    expect(rowEV(q, 0.5)).toEqual([0.5, 0]);
    const r6 = rowEV(q, 0.6);
    expect(r6[0]).toBeCloseTo(0.8, 10);
    expect(r6[1]).toBeCloseTo(-0.2, 10);
  });
  it('028：キーパーの左は12分の5、キッカーの左は60分の23、決まる確率は約80%', () => {
    const m = step('028').scene.matrix!;
    expect(qCol(m)).toBeCloseTo(5 / 12, 10);
    expect(pRow(m)).toBeCloseTo(23 / 60, 10);
    near(qCol(m) * 100, num('028', 'b'));
    near(pRow(m) * 100, num('028', 'c'));
    rowEV(m, 5 / 12).forEach((x) => expect(Math.round(x)).toBe(80));
  });
  it('029：違反の確率は罰金によらず6分の1。検査の確率は罰金8で2分の1、16で4分の1', () => {
    const m8 = step('029').scene.matrix!;
    const m16 = step('029').result.matrix!;
    expect(pureNash(m8)).toEqual([]);
    expect(qCol(m8)).toBeCloseTo(1 / 6, 10);
    expect(qCol(m16)).toBeCloseTo(1 / 6, 10);
    near(qCol(m8) * 100, num('029', 'b'));
    expect(pRow(m8)).toBeCloseTo(1 / 2, 10);
    expect(pRow(m16)).toBeCloseTo(1 / 4, 10);
    near(pRow(m8) * 100, num('029', 'c'));
    near(pRow(m16) * 100, num('029', 'd'));
    // 確認問題：検査の費用を下げると違反の確率が下がる（費用 k のとき k ÷ 12）
    const withCost = (k: number) => mk([[[6 - k, 0], [-k, 0]], [[-6, 0], [0, 0]]]);
    expect(qCol(withCost(2))).toBeCloseTo(1 / 6, 10);
    expect(qCol(withCost(1))).toBeLessThan(1 / 6);
  });
  it('030：1件あたりの追徴の期待値は、業種A 80万円、業種B 100万円', () => {
    near(0.4 * 200, num('030', 'a'));
    near(0.2 * 500, num('030', 'b'));
  });
  it('031：店の損が7になっても店の確率は3分の1のまま、相手の昼は5分の4', () => {
    const m = step('031').scene.matrix!;
    expect(pRow(m)).toBeCloseTo(1 / 3, 10);
    expect(qCol(m)).toBeCloseTo(4 / 5, 10);
    near(pRow(m) * 100, num('031', 'b'));
    near(qCol(m) * 100, num('031', 'c'));
    // 相手の数字は025と同じ
    const base = (step('025').decide[0] as { matrix: Matrix }).matrix;
    expect(m.cells.map((r) => r.map((x) => x[1]))).toEqual(base.cells.map((r) => r.map((x) => x[1])));
    // 確認問題：見逃しの損が −10 になると、違反の確率は6分の1から8分の1へ。検査の確率は2分の1のまま
    const m29 = step('029').scene.matrix!;
    const m10 = mk([[[4, -4], [-2, 0]], [[-10, 4], [0, 0]]]);
    expect(qCol(m10)).toBeCloseTo(1 / 8, 10);
    expect(pRow(m10)).toBeCloseTo(pRow(m29), 10);
  });
});
