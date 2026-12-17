// 第12週（089〜096）の本文で述べた数値を計算で確かめる
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { AuctionDecide, Step } from '../../src/content/types';
import { botBid, randInt, seeded } from '../../src/game/auction';

const step = (id: string): Step => JSON.parse(readFileSync(`content/steps/${id}.json`, 'utf8'));
const decideOf = (id: string, did: string) => step(id).decide.find((d) => d.id === did)!;

describe('第12週のステップの数値', () => {
  it('089〜092：部品の設定と bot の入札が本文と合う', () => {
    const f = ['089', '090', '091', '092'].map((id) => decideOf(id, 'a') as AuctionDecide);
    expect(f.map((d) => d.format)).toEqual(['first', 'second', 'english', 'common']);
    for (const d of f.slice(0, 3)) expect([d.bidders, d.rounds, d.valueMin, d.valueMax]).toEqual([4, 5, 0, 100]);
    expect(botBid('first', 80, 4)).toBe(60); // 評価額の4分の3
    expect(botBid('second', 70, 4)).toBe(70);
    expect(botBid('english', 70, 4)).toBe(70);
    expect(botBid('common', 70, 4, 20)).toBe(60); // 見積もりから10万円下げる
    expect(f[3].noise).toBe(20);
  });

  it('089：bot が4分の3を書くとき、評価額80万円の表と、一番得な入札は60万円', () => {
    const win = (b: number) => Math.min(1, b / 75) ** 3;
    const ev = (b: number) => win(b) * (80 - b);
    expect(ev(80)).toBe(0);
    expect(win(70)).toBeCloseTo(0.813, 3);
    expect(ev(70)).toBeCloseTo(8.1, 1);
    expect(win(60)).toBeCloseTo(0.512, 3);
    expect(ev(60)).toBeCloseTo(10.24, 2);
    expect(win(50)).toBeCloseTo(0.296, 3);
    expect(ev(50)).toBeCloseTo(8.9, 1);
    expect(win(40)).toBeCloseTo(0.152, 3);
    expect(ev(40)).toBeCloseTo(6.1, 1);
    let arg = 0;
    for (let b = 0; b <= 100; b++) if (ev(b) > ev(arg)) arg = b;
    expect(arg).toBe(60);
    // 確認：2社なら相手は半分を書き、評価額60万円の最善は30万円
    const ev2 = (b: number) => Math.min(1, b / 50) * (60 - b);
    let arg2 = 0;
    for (let b = 0; b <= 100; b++) if (ev2(b) > ev2(arg2)) arg2 = b;
    expect(arg2).toBe(30);
  });

  it('090：評価額どおりの入札は、他社の最高がいくらでも最善（弱支配）', () => {
    const profit = (bid: number, v: number, other: number) => (bid > other ? v - other : 0);
    const v = 70;
    expect([55, 65, 75].map((o) => profit(70, v, o))).toEqual([15, 5, 0]);
    expect([55, 65, 75].map((o) => profit(80, v, o))).toEqual([15, 5, -5]);
    expect([55, 65, 75].map((o) => profit(60, v, o))).toEqual([15, 0, 0]);
    for (let val = 0; val <= 100; val += 5)
      for (let o = 0; o <= 100; o++)
        for (let b = 0; b <= 100; b++) expect(profit(val, val, o) + 1e-9 >= profit(b, val, o)).toBe(true);
    // 確認：評価額50、40と書き、他社45 → 買えない。50と書けば5得
    expect(profit(40, 50, 45)).toBe(0);
    expect(profit(50, 50, 45)).toBe(5);
  });

  it('091：4社・0〜100万円で、売り手の収入の平均はどのルールでも60万円', () => {
    // 一様分布の順序統計量：n人の最高の平均 n/(n+1)、2番目の平均 (n-1)/(n+1)
    const n = 4;
    const top = (100 * n) / (n + 1);
    const second = (100 * (n - 1)) / (n + 1);
    expect(top).toBeCloseTo(80, 9);
    expect(second).toBeCloseTo(60, 9);
    expect((top * (n - 1)) / n).toBeCloseTo(60, 9);
    // 乱数で確かめる：第一価格（全員4分の3）と第二価格（全員評価額どおり）
    const rand = seeded(91);
    let r1 = 0, r2 = 0;
    const N = 200000;
    for (let i = 0; i < N; i++) {
      const v = Array.from({ length: n }, () => randInt(0, 100, rand)).sort((a, b) => b - a);
      r1 += (v[0] * 3) / 4;
      r2 += v[1];
    }
    expect(Math.abs(r1 / N - 60)).toBeLessThan(0.5);
    expect(Math.abs(r2 / N - 60)).toBeLessThan(0.5);
  });

  it('092：一番高い見積もりは平均12万円ほど高く、下げる額ごとの結果が表と合う', () => {
    // 4つの誤差（−20〜20の整数）の最大の平均
    let e = 0;
    for (let m = -20; m <= 20; m++) e += m * ((m + 21) ** 4 - (m + 20) ** 4);
    e /= 41 ** 4;
    expect(Math.abs(e - 12)).toBeLessThan(0.5);
    expect(e - 10).toBeGreaterThan(1.5); // bot が勝つと平均2万円ほどの損
    expect(e - 10).toBeLessThan(2.5);
    const rand = seeded(92);
    const sim = (shade: number) => {
      let wins = 0, profit = 0;
      const N = 200000;
      for (let i = 0; i < N; i++) {
        const t = randInt(30, 90, rand);
        const est = Array.from({ length: 4 }, () => t + randInt(-20, 20, rand));
        const me = est[0] - shade;
        const bots = est.slice(1).map((x) => botBid('common', x, 4, 20));
        if (bots.every((b) => me > b)) { wins++; profit += t - me; }
      }
      return { p: wins / N, perWin: profit / wins };
    };
    const s0 = sim(0), s10 = sim(10), s20 = sim(20);
    expect(Math.abs(s0.p - 0.48)).toBeLessThan(0.02);
    expect(Math.abs(s0.perWin - -9)).toBeLessThan(0.6);
    expect(Math.abs(s10.p - 0.24)).toBeLessThan(0.02);
    expect(Math.abs(s10.perWin - -2)).toBeLessThan(0.6);
    expect(Math.abs(s20.p - 0.08)).toBeLessThan(0.01);
    expect(Math.abs(s20.perWin - 6)).toBeLessThan(0.8);
  });

  it('093：続ける得は250万円、分かれ目は9分の1、混合の落ち着き先', () => {
    const stay = (q: number) => -200 + q * 1800;
    expect(stay(0.25)).toBe(250);
    expect((decideOf('093', 'a') as { answer: number }).answer).toBe(250);
    const q = 200 / 1800;
    expect(stay(q)).toBeCloseTo(0, 9);
    expect(Math.abs(q * 100 - (decideOf('093', 'c') as { answer: number }).answer)).toBeLessThan(0.1);
    const both = (1 - q) ** 2;
    expect(both).toBeCloseTo(64 / 81, 9);
    expect(Math.abs(both - 0.79)).toBeLessThan(0.005);
    const months = 1 / (1 - both);
    expect(months).toBeGreaterThan(4.5);
    expect(months).toBeLessThan(5);
    // 確認：残り10億円で8億円 → やめる。12億円なら完成させる
    expect(8 - 10).toBeLessThan(0);
    expect(12 - 10).toBeGreaterThan(0);
  });

  // 15人の希望（094・095）
  const groups: { n: number; pref: string[] }[] = [
    { n: 6, pref: ['A', 'B', 'C'] },
    { n: 5, pref: ['C', 'B', 'A'] },
    { n: 4, pref: ['B', 'C', 'A'] },
  ];
  const tally = (votes: Record<string, number>) => Object.entries(votes).sort((a, b) => b[1] - a[1]);

  it('094：製造部の入れ先ごとの票と結果', () => {
    const result = (to: string) => {
      const v: Record<string, number> = { A: 6, B: 0, C: 5 };
      v[to] += 4;
      return { v, win: tally(v)[0][0] };
    };
    expect(result('A')).toEqual({ v: { A: 10, B: 0, C: 5 }, win: 'A' });
    expect(result('B')).toEqual({ v: { A: 6, B: 4, C: 5 }, win: 'A' });
    expect(result('C')).toEqual({ v: { A: 6, B: 0, C: 9 }, win: 'C' });
  });

  it('095：多数決はA、ボルダはB（19点）、決選投票はC、総当たりはBが全勝', () => {
    const plural: Record<string, number> = { A: 0, B: 0, C: 0 };
    const borda: Record<string, number> = { A: 0, B: 0, C: 0 };
    for (const g of groups) {
      plural[g.pref[0]] += g.n;
      g.pref.forEach((x, i) => (borda[x] += g.n * (2 - i)));
    }
    expect(plural).toEqual({ A: 6, B: 0 + 4, C: 5 });
    expect(tally(plural)[0][0]).toBe('A');
    expect(borda).toEqual({ A: 12, B: 19, C: 14 });
    expect((decideOf('095', 'b') as { answer: number }).answer).toBe(19);
    const pair = (x: string, y: string) => groups.reduce((s, g) => s + (g.pref.indexOf(x) < g.pref.indexOf(y) ? g.n : 0), 0);
    const [first, second] = tally(plural).map((e) => e[0]);
    expect([first, second]).toEqual(['A', 'C']);
    expect([pair('A', 'C'), pair('C', 'A')]).toEqual([6, 9]);
    expect([pair('B', 'A'), pair('A', 'B')]).toEqual([9, 6]);
    expect([pair('B', 'C'), pair('C', 'B')]).toEqual([10, 5]);
    // 確認問題：X 8、Y 12、Z 7
    const g2 = [{ n: 4, pref: ['X', 'Y', 'Z'] }, { n: 3, pref: ['Y', 'Z', 'X'] }, { n: 2, pref: ['Z', 'Y', 'X'] }];
    const b2: Record<string, number> = { X: 0, Y: 0, Z: 0 };
    for (const g of g2) g.pref.forEach((x, i) => (b2[x] += g.n * (2 - i)));
    expect(b2).toEqual({ X: 8, Y: 12, Z: 7 });
  });

  it('096：鉄則カードがある', () => {
    expect(step('096').card).toBeTruthy();
  });
});
