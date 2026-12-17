// 第10週（073〜080）の本文で述べた数値を、計算で確かめる
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Step } from '../../src/content/types';

const step = (id: string): Step => JSON.parse(readFileSync(`content/steps/${id}.json`, 'utf8'));
const answer = (id: string, did: string) => (step(id).decide.find((d) => d.id === did) as { answer: number }).answer;
const close = (a: number, b: number) => expect(a).toBeCloseTo(b, 9);

/** 資格を取るか：資格ありの年収 − 負担 が、資格なしの年収を上回るか */
const takes = (cost: number, withQ = 500, without = 350) => withQ - cost > without;

describe('第10週のステップの数値', () => {
  it('073：能力の高い人だけが取る（450＞350、300＜350）', () => {
    expect(takes(50)).toBe(true);
    expect(takes(200)).toBe(false);
    const ref = step('073').result.reference!;
    expect(ref[0].theory).toEqual([1, 0]);
    expect(ref[1].theory).toEqual([0, 1]);
  });
  it('074：負担が同じ100なら両方取り、平均は425。80/120でも両方取る。分かれ目は150', () => {
    expect(takes(100)).toBe(true);
    close(500 * 0.5 + 350 * 0.5, answer('074', 'c'));
    expect(takes(80) && takes(120)).toBe(true);
    expect(takes(150)).toBe(false);
    expect(takes(149)).toBe(true);
  });
  it('075：返品の費用の期待値は 0.6 と 4.8 で、得をするのは高品質だけ', () => {
    close(12 * 0.05, answer('075', 'b'));
    close(12 * 0.4, answer('075', 'c'));
    close(4 - 12 * 0.05, 3.4);
    close(4 - 12 * 0.4, -0.8);
  });
  it('077：メニューごとの利益は 450, 400, 550, 300（4.5万円と早割が最大）、変更できる運賃の上限は4.5', () => {
    const wtp = { biz: [5, 2.5], tour: [2.5, 2] }; // [変更できる, 早割]
    const buy = (w: number[], prices: (number | null)[]) => {
      const s = prices.map((p, i) => (p === null ? -Infinity : w[i] - p));
      const best = s[0] >= s[1] ? 0 : 1; // 同じなら変更できる方
      return s[best] >= 0 ? best : -1;
    };
    const profit = (prices: (number | null)[]) =>
      [wtp.biz, wtp.tour].reduce((sum, w) => {
        const k = buy(w, prices);
        return sum + (k < 0 ? 0 : 100 * (prices[k]! - 0.5));
      }, 0);
    const menus: (number | null)[][] = [[5, null], [2.5, null], [4.5, 2], [5, 2]];
    menus.map(profit).forEach((p, i) => close(p, [450, 400, 550, 300][i]));
    expect(Math.max(...menus.map(profit))).toBe(profit([4.5, 2]));
    const cap = answer('077', 'b');
    expect(buy(wtp.biz, [cap, 2])).toBe(0);
    expect(buy(wtp.biz, [cap + 0.01, 2])).toBe(1);
  });
  it('078：得意な人はB（40＞25）、苦手な人はA（25＞20）。22万＋5%なら両方B', () => {
    const b = (base: number, rate: number, sales: number) => base + sales * rate;
    close(b(10, 0.1, 300), answer('078', 'c'));
    expect(b(10, 0.1, 300)).toBeGreaterThan(25);
    expect(b(10, 0.1, 100)).toBeLessThan(25);
    close(300 - 40, 260);
    close(100 - 25, 75);
    close(b(22, 0.05, 300), 37);
    close(b(22, 0.05, 100), 27);
  });
  it('079：推薦状がある人が優秀な確率は 30% と 80%', () => {
    close((6 / 20) * 100, answer('079', 'a'));
    close((4 / 5) * 100, answer('079', 'b'));
  });
});
