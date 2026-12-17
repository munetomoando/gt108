// 第8週（057〜064）の本文で述べている対戦・総当たり戦・確率の数値を、計算で確かめる
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { BotName, Matrix, Step } from '../../src/content/types';
import { botMove, playRound, ruleMove, runTournament, type History } from '../../src/game/bots';
import { seeded } from '../../src/game/auction';

const step = (id: string): Step => JSON.parse(readFileSync(`content/steps/${id}.json`, 'utf8'));
const M = step('001').scene.matrix!;
const OPP: BotName[] = ['allc', 'alld', 'tft', 'grim', 'gtft'];

/** 自分の手の並び mine で bot と対戦し、[自分の合計, bot の手の並び] を返す */
function vsBot(bot: BotName, mine: number[]): [number, number[]] {
  const h: History = [];
  let t = 0;
  for (const me of mine) {
    const r = playRound(M, me, botMove(bot, h, M), 0, Math.random);
    h.push([r.me, r.bot]);
    t += r.pay[0];
  }
  return [t, h.map(([, b]) => b)];
}
/** 画面と同じ種で総当たり戦をしたときの、あなたの [合計, 順位] */
function rank(rule: number[], noise: number): [number, number] {
  const r = runTournament(rule, OPP, M, 10, noise, seeded(rule.join('').length * 7 + Number(rule.join('')) + 1));
  const i = r.findIndex((x) => x.name === 'あなた');
  return [r[i].total, i + 1];
}

describe('第8週の数値', () => {
  it('057：表はステップ1と同じで、10週の合計の表どおり', () => {
    for (const id of ['057', '058', '059', '060', '061', '062']) expect(step(id).scene.matrix).toEqual(M);
    const keep = Array(10).fill(0);
    const cut = Array(10).fill(1);
    const expected: Record<string, [number, number]> = { allc: [50, 70], alld: [20, 30], tft: [50, 34], grim: [50, 34] };
    for (const [b, [k, c]] of Object.entries(expected)) {
      expect(vsBot(b as BotName, keep)[0]).toBe(k);
      expect(vsBot(b as BotName, cut)[0]).toBe(c);
    }
  });
  it('058：2週目だけ値下げすると、4週目までに4人の並びがすべて違う', () => {
    const probe = [0, 1, 0, 0, 0];
    const seqs = (['allc', 'alld', 'tft', 'grim'] as BotName[]).map((b) => vsBot(b, probe)[1]);
    expect(seqs).toEqual([[0, 0, 0, 0, 0], [1, 1, 1, 1, 1], [0, 0, 1, 0, 0], [0, 0, 1, 1, 1]]);
    expect(new Set(seqs.map((s) => s.slice(0, 4).join(''))).size).toBe(4);
    // 確認問題の履歴は恨み型
    expect(vsBot('grim', [0, 0, 1, 0, 0])[1]).toEqual([0, 0, 0, 1, 1]);
    expect(vsBot('tft', [0, 0, 1, 0, 0])[1]).not.toEqual([0, 0, 0, 1, 1]);
  });
  it('059：しっぺ返しの計画は1位（229）、いつも値下げは5位（202）、いつも据え置きは5位（220）', () => {
    for (const id of ['059', '062']) expect((step(id).decide[0] as { opponents: BotName[] }).opponents).toEqual(OPP);
    expect(rank([0, 0, 1], 0)).toEqual([229, 1]);
    expect(rank([1, 1, 1], 0)).toEqual([202, 5]);
    expect(rank([0, 0, 0], 0)).toEqual([220, 5]);
    // いつも値下げは、協力しない相手（しっぺ返し・恨み型）とは 7 ＋ 3 × 9 ＝ 34
    expect(vsBot('tft', Array(10).fill(1))[0]).toBe(34);
  });
  it('059：しっぺ返しの計画は、どの相手との10週でも相手より多く稼がない', () => {
    const rand = seeded(42);
    for (const b of OPP) for (let k = 0; k < 50; k++) {
      const h: History = [];
      let me = 0, them = 0;
      for (let i = 0; i < 10; i++) {
        const r = playRound(M, ruleMove([0, 0, 1], h), botMove(b, h, M, rand), 0, rand);
        h.push([r.me, r.bot]);
        me += r.pay[0];
        them += r.pay[1];
      }
      expect(me).toBeLessThanOrEqual(them);
    }
  });
  it('060：10週目は値下げが支配戦略', () => {
    expect(M.cells[1][0][0]).toBeGreaterThan(M.cells[0][0][0]);
    expect(M.cells[1][1][0]).toBeGreaterThan(M.cells[0][1][0]);
  });
  it('061：80%なら据え置き25・値下げ19、境目は50%', () => {
    const keep = (p: number) => 5 + (5 * p) / (1 - p);
    const dev = (p: number) => 7 + (3 * p) / (1 - p);
    expect(keep(0.8)).toBeCloseTo(25);
    expect(dev(0.8)).toBeCloseTo(19);
    expect(keep(0.5)).toBeCloseTo(dev(0.5));
    expect(keep(0.49)).toBeLessThan(dev(0.49));
    const d = step('061').decide;
    expect(d.find((x) => x.id === 'b')).toMatchObject({ answer: 25 });
    expect(d.find((x) => x.id === 'c')).toMatchObject({ answer: 50 });
    // 確認問題：誘惑が9なら 2/3
    const dev9 = (p: number) => 9 + (3 * p) / (1 - p);
    expect(keep(2 / 3)).toBeCloseTo(dev9(2 / 3));
  });
  it('062：手が逆になると、しっぺ返しの計画は4位。平均の10週の合計は 寛容≒48・しっぺ返し≒46・恨み型≒41', () => {
    expect(rank([0, 0, 1], 0.1)[1]).toBe(4);
    const rand = seeded(9);
    const pair = (b: BotName) => {
      let s = 0;
      const N = 20000;
      for (let k = 0; k < N; k++) {
        const h: History = [];
        for (let i = 0; i < 10; i++) {
          const a = botMove(b, h.map(([x, y]) => [y, x]), M, rand);
          const c = botMove(b, h, M, rand);
          const r = playRound(M, a, c, 0.1, rand);
          h.push([r.me, r.bot]);
          s += r.pay[0];
        }
      }
      return s / N;
    };
    expect(Math.abs(pair('gtft') - 48)).toBeLessThan(0.7);
    expect(Math.abs(pair('tft') - 46)).toBeLessThan(0.7);
    expect(Math.abs(pair('grim') - 41)).toBeLessThan(0.7);
  });
  it('064：300 ≦ 100 × p ÷（1 − p）となる境目は75%', () => {
    const loss = (p: number) => (100 * p) / (1 - p);
    expect(loss(0.75)).toBeCloseTo(300);
    expect(loss(0.74)).toBeLessThan(300);
    expect(step('064').decide.find((x) => x.id === 'b')).toMatchObject({ answer: 75 });
  });
});
