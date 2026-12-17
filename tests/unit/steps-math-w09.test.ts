// 第9週（065〜072）の本文で述べた数値を、計算で確かめる
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Matrix, Step } from '../../src/content/types';
import { bestResponses, dominantStrategy, pureNash } from '../../src/game/matrix';

const step = (id: string): Step => JSON.parse(readFileSync(`content/steps/${id}.json`, 'utf8'));
const answer = (id: string, did: string) => (step(id).decide.find((d) => d.id === did) as { answer: number }).answer;
const ev = (pairs: [number, number][]) => pairs.reduce((s, [p, x]) => s + p * x, 0);
const close = (a: number, b: number) => expect(a).toBeCloseTo(b, 9);

describe('第9週のステップの数値', () => {
  it('065：期待値はどちらも5000円、期待効用は定額7＞成功報酬5。確認問題は6＞4.5', () => {
    close(ev([[0.5, 10000], [0.5, 0]]), 5000);
    const u: Record<number, number> = { 0: 0, 5000: 7, 10000: 10 };
    expect(u[5000]).toBeGreaterThan(ev([[0.5, u[10000]], [0.5, u[0]]]));
    close(ev([[0.5, 10], [0.5, 0]]), 5);
    close(ev([[0.5, 9], [0.5, 0]]), 4.5);
  });
  it('066：修理費の期待値5万円、手元資金の期待値55万円、期待効用は入らない9.4＜入る9.5', () => {
    close(ev([[0.1, 50]]), answer('066', 'a'));
    close(ev([[0.9, 60], [0.1, 10]]), 55);
    const noIns = ev([[0.9, 10], [0.1, 4]]);
    close(noIns, 9.4);
    expect(9.5).toBeGreaterThan(noIns);
  });
  it('067：100人で16人・24人、好印象のうち優秀は40%。確認問題は50%', () => {
    const goodLiked = 100 * 0.2 * 0.8;
    const badLiked = 100 * 0.8 * 0.3;
    close(goodLiked, answer('067', 'b'));
    close(badLiked, answer('067', 'c'));
    close((100 * goodLiked) / (goodLiked + badLiked), answer('067', 'd'));
    close(100 * 0.2 * 0.2, 4);
    close(100 * 0.8 * 0.7, 56);
    const defectFail = 100 * 0.1 * 0.9;
    const goodFail = 100 * 0.9 * 0.1;
    close(defectFail / (defectFail + goodFail), 0.5);
  });
  it('068：強気は対抗・弱気は共存、出店の期待値1.2、分かれ目50%、60%なら-0.6', () => {
    const strong = { fight: [-3, 4], acc: [3, 2] };
    const weak = { fight: [-3, 1], acc: [3, 5] };
    expect(strong.fight[1]).toBeGreaterThan(strong.acc[1]);
    expect(weak.acc[1]).toBeGreaterThan(weak.fight[1]);
    const enter = (p: number) => ev([[p, strong.fight[0]], [1 - p, weak.acc[0]]]);
    close(enter(0.3), answer('068', 'b'));
    close(enter(answer('068', 'd') / 100), 0);
    close(enter(0.6), -0.6);
  });
  it('069：各タイプの支配戦略、Bの期待値（2と3）、まとめた表の均衡、確認問題（4＞3.5）', () => {
    const cols = ['大型店', '小型店'];
    const low: Matrix = { rowPlayer: 'A', colPlayer: 'B', rows: ['値下げ', '据え置き'], cols, cells: [[[4, -2], [6, 2]], [[2, 6], [4, 4]]] };
    const high: Matrix = { rowPlayer: 'A', colPlayer: 'B', rows: ['値下げ', '据え置き'], cols, cells: [[[0, -2], [2, 2]], [[2, 6], [6, 4]]] };
    expect(dominantStrategy(low, 0)).toBe(0);
    expect(dominantStrategy(high, 0)).toBe(1);
    const bPay = (q: number, c: number) => q * low.cells[0][c][1] + (1 - q) * high.cells[1][c][1];
    close(bPay(0.5, 0), answer('069', 'c'));
    close(bPay(0.5, 1), answer('069', 'd'));
    const m = step('069').result.matrix!;
    const plans = [[0, 0], [0, 1], [1, 0], [1, 1]];
    plans.forEach(([l, h], r) => cols.forEach((_, c) => {
      close(m.cells[r][c][0], (low.cells[l][c][0] + high.cells[h][c][0]) / 2);
      close(m.cells[r][c][1], (low.cells[l][c][1] + high.cells[h][c][1]) / 2);
    }));
    expect(pureNash(m)).toEqual([[1, 1]]);
    expect(step('069').result.mark).toEqual([[1, 1]]);
    expect(bestResponses(low, 1)[0]).toEqual([false, true]);
    expect(bestResponses(high, 1)[1]).toEqual([true, false]);
    close(bPay(0.25, 0), 4);
    close(bPay(0.25, 1), 3.5);
  });
  it('070：提示額ごとの買い手の期待利益は -20, -15, 5, 0 で、50万円が最善', () => {
    const cars = [{ seller: 100, buyer: 120 }, { seller: 40, buyer: 60 }];
    const profit = (price: number) => cars.reduce((s, c) => s + 0.5 * (price >= c.seller ? c.buyer - price : 0), 0);
    const got = [110, 90, 50].map(profit).concat(0);
    got.forEach((g, i) => close(g, [-20, -15, 5, 0][i]));
    const ref = step('070').result.reference![0];
    expect(ref.theory![got.indexOf(Math.max(...got))]).toBe(1);
  });
  it('071：6000円で平均8000円、8000円で乱暴だけ、1万円で収支0', () => {
    const types = [{ p: 0.1, wtp: 2500 }, { p: 0.3, wtp: 6500 }, { p: 0.5, wtp: 10500 }];
    types.forEach((t) => close(t.wtp, t.p * 20000 + 500));
    close(((types[0].p + types[1].p + types[2].p) / 3) * 20000, 6000);
    const avgCost = (prem: number) => {
      const j = types.filter((t) => t.wtp >= prem);
      return (j.reduce((s, t) => s + t.p, 0) / j.length) * 20000;
    };
    close(avgCost(6000), answer('071', 'b'));
    expect(types.filter((t) => t.wtp >= 8000).length).toBe(1);
    close(avgCost(8000), 10000);
    close(avgCost(10000) - 10000, 0);
  });
  it('072：やり方1は150万円（許容幅0）、やり方2は100万円で、会社の得は0と50', () => {
    expect((step('072').decide.find((d) => d.id === 'b') as { tol: number }).tol).toBe(0);
    close(150, answer('072', 'b'));
    close(100, answer('072', 'c'));
    expect(150 - answer('072', 'c')).toBe(50);
  });
});
