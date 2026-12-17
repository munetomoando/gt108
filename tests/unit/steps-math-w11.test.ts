// 第11週（081〜088）の本文で述べた数値を計算で確かめる
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Step } from '../../src/content/types';

const step = (id: string): Step => JSON.parse(readFileSync(`content/steps/${id}.json`, 'utf8'));
const answerOf = (id: string, did: string) => (step(id).decide.find((d) => d.id === did) as { answer: number }).answer;
const close = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);

describe('第11週のステップの数値', () => {
  it('081：丁寧に働くと店は4500円得、本人は1500円損', () => {
    expect(6000 - 1500).toBe(4500);
  });

  it('082：3案の得と、引き受けるか・努力するか・会社の利益', () => {
    const pH = 0.8, pL = 0.3, big = 100, small = 20, cost = 10, outside = 25;
    const rev = (p: number) => p * big + (1 - p) * small;
    close(rev(pH), 84);
    close(rev(pL), 44);
    // 固定給30
    const fixed = { e: 30 - cost, s: 30 };
    expect(fixed.s > fixed.e).toBe(true);
    expect(fixed.s >= outside).toBe(true);
    close(rev(pL) - 30, 14);
    // 歩合30%
    const comm = { e: 0.3 * rev(pH) - cost, s: 0.3 * rev(pL) };
    close(comm.e, 15.2);
    close(comm.s, 13.2);
    expect(comm.e > comm.s && comm.e < outside).toBe(true);
    close(comm.e, answerOf('082', 'a'));
    // ボーナス：固定20＋大口25
    const bonus = { e: 20 + pH * 25 - cost, s: 20 + pL * 25 };
    close(bonus.e, 30);
    close(bonus.s, 27.5);
    close(bonus.e, answerOf('082', 'b'));
    close(bonus.s, answerOf('082', 'c'));
    expect(bonus.e > bonus.s && bonus.e >= outside).toBe(true);
    close(rev(pH) - (20 + pH * 25), 44);
    // 歩合5割：引き受けるが会社は42
    close(0.5 * rev(pH) - cost, 32);
    close(rev(pH) - 0.5 * rev(pH), 42);
    // 確認：最低のボーナスは20
    close(cost / (pH - pL), 20);
  });

  it('083：2つの案の店長の得と会社の利益', () => {
    const sales = { e: [100, 40], s: [70, 10] };
    const cost = 6, outside = 30;
    const plan = (fix: number, r: number, k: 'e' | 's') => {
      const pay = sales[k].map((x) => fix + r * x);
      const avg = (pay[0] + pay[1]) / 2;
      const risk = ((pay[0] - pay[1]) / 10) * 2;
      return { pay, avg, risk, value: avg - risk - (k === 'e' ? cost : 0) };
    };
    const p1e = plan(22, 0.25, 'e'), p1s = plan(22, 0.25, 's');
    const p2e = plan(8, 0.5, 'e'), p2s = plan(8, 0.5, 's');
    expect(p1e.pay).toEqual([47, 32]);
    expect(p2e.pay).toEqual([58, 28]);
    close(p1e.avg, 39.5); close(p1e.risk, 3); close(p1e.value, 30.5); close(p1s.value, 29);
    close(p2e.avg, 43); close(p2e.risk, 6); close(p2e.value, 31); close(p2s.value, 22);
    close(p2e.avg, answerOf('083', 'b'));
    close(p2e.risk, answerOf('083', 'c'));
    for (const [e, s] of [[p1e, p1s], [p2e, p2s]]) {
      expect(e.value > s.value).toBe(true);
      expect(e.value >= outside).toBe(true);
    }
    close(70 - p1e.avg, 30.5);
    close(70 - p2e.avg, 27);
    // 努力の得（売上の差30 × 歩合）が負担6を上回る最小の歩合は2割
    close(cost / 30, 0.2);
  });

  it('084：相手によらず25時間が最善、賞金12万円なら15時間', () => {
    const best = (prize: number, other: number) => {
      let arg = -1, top = -Infinity;
      for (let e = 0; e <= 40; e++) {
        const v = prize * (0.5 + (e - other) / 80) - (e * e * 50) / 10000;
        if (v > top + 1e-9) { top = v; arg = e; }
      }
      return arg;
    };
    for (let other = 0; other <= 40; other++) {
      expect(best(20, other)).toBe(25);
      expect(best(12, other)).toBe(15);
    }
    expect(50 * (2 * 25 - 1)).toBe(2450);
    expect(50 * (2 * 26 - 1)).toBe(2550);
    expect(50 * (2 * 20 - 1)).toBe(1950);
    expect(25 * 25 * 50).toBe(31250);
    expect(100000 - 31250).toBe(68750);
    expect([10, 20, 30, 40].map((h) => h * h * 50)).toEqual([5000, 20000, 45000, 80000]);
  });

  it('085：均等割りの表と、5人チームの確認問題', () => {
    expect(6 / 3).toBe(2);
    expect(answerOf('085', 'b')).toBe(2);
    const gain = (k: number, me: boolean) => (6 * k) / 3 - (me ? 3 : 0);
    expect([gain(3, true), gain(2, true), gain(1, true)]).toEqual([3, 1, -1]);
    expect([gain(2, false), gain(1, false), gain(0, false)]).toEqual([4, 2, 0]);
    expect(10 / 5).toBe(2);
    expect((5 * 10) / 5 - 3).toBe(7);
  });

  it('086：手抜きを防ぐ月給は30万円、見つかる確率5分の1なら27.5万円', () => {
    const minWage = (p: number) => 25 + 6 / (p * 12);
    close(minWage(0.1), 30);
    close(minWage(0.2), 27.5);
    close(minWage(0.1), answerOf('086', 'b'));
    expect(30 - 25 < 10).toBe(true);
  });

  it('087：8時間の使い方ごとの件数と上乗せ', () => {
    expect(8 * 12).toBe(96);
    expect(8 * 4).toBe(answerOf('087', 'b'));
    expect(8 * 6).toBe(answerOf('087', 'c'));
    expect(96 * 200).toBe(19200);
    expect(48 * 200).toBe(9600);
    expect(12 * 200 > 6 * 200).toBe(true);
  });

  it('088：鉄則カードがある', () => {
    expect(step('088').card).toBeTruthy();
  });
});
