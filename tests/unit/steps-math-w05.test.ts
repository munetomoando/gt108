// 第5週（033〜040）の本文で述べている数値を、計算で確かめる
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Matrix, Step } from '../../src/content/types';
import { dominantStrategy, pureNash } from '../../src/game/matrix';

const step = (id: string): Step => JSON.parse(readFileSync(`content/steps/${id}.json`, 'utf8'));
const tableOf = (id: string, did = 'a') => (step(id).decide.find((d) => d.id === did) as { matrix: Matrix }).matrix;
const answerOf = (id: string, did: string) => (step(id).decide.find((d) => d.id === did) as { answer: number }).answer;

// カキの養殖：値段 30 − 合計、費用 6
const profit = (q: number, other: number) => q * (30 - q - other - 6);
const qs = Array.from({ length: 25 }, (_, i) => i);
/** 相手の量に対する最善の量（0〜24 の整数。1つに決まることも確かめる） */
function best(other: number): number {
  const top = Math.max(...qs.map((q) => profit(q, other)));
  const arg = qs.filter((q) => profit(q, other) === top);
  expect(arg.length).toBe(1);
  return arg[0];
}

describe('第5週の数値', () => {
  it('033：例の利益60、3×3の表の数値と、均衡は8トンずつ（0〜24トン全体でも8が8への最善）', () => {
    expect(profit(10, 8)).toBe(60);
    const m = step('033').result.matrix!;
    const q = [6, 8, 12];
    q.forEach((a, i) => q.forEach((b, j) => expect(m.cells[i][j]).toEqual([profit(a, b), profit(b, a)])));
    expect(pureNash(m)).toEqual([[1, 1]]);
    expect(best(8)).toBe(8);
    expect(profit(6, 6)).toBe(72);
    expect(profit(8, 6)).toBe(80);
    expect(profit(8, 8)).toBe(64);
  });
  it('034：最善の量は 12 − 相手 ÷ 2、B=4 の表の数値', () => {
    for (const o of [0, 4, 8, 12, 16, 20, 24]) expect(best(o)).toBe(12 - o / 2);
    expect([8, 9, 10, 11, 12].map((q) => profit(q, 4))).toEqual([96, 99, 100, 99, 96]);
    expect(answerOf('034', 'a')).toBe(best(4));
    expect(answerOf('034', 'b')).toBe(best(12));
    expect(answerOf('034', 'c')).toBe(best(0));
    // 確認問題：相手8なら8（7・9は63）
    expect([profit(7, 8), profit(8, 8), profit(9, 8)]).toEqual([63, 64, 63]);
  });
  it('035：交点8、独占12トン・18万円・144万円、2社16トン・14万円・128万円、完全競争24トン、3社なら6トンずつ', () => {
    expect(best(8)).toBe(8);
    expect(answerOf('035', 'a')).toBe(8);
    const mono = qs.reduce((b, q) => (q * (24 - q) > b * (24 - b) ? q : b), 0);
    expect(mono).toBe(12);
    expect(answerOf('035', 'b')).toBe(mono);
    expect([30 - 12, 12 * (24 - 12)]).toEqual([18, 144]);
    expect([30 - 16, 2 * profit(8, 8)]).toEqual([14, 128]);
    expect(30 - 24).toBe(6);
    expect(answerOf('035', 'c')).toBe(24);
    // 3社：相手2社が6トンずつ（合計12）なら最善は6
    expect(best(12)).toBe(6);
    expect(30 - 18).toBe(12);
  });
  it('036：値下げの表と、6,020円より高ければ10円下げるほうが得', () => {
    const match = (p: number) => 50 * (p - 6000);
    const under = (p: number) => 100 * (p - 10 - 6000);
    expect([match(9000), under(9000)]).toEqual([150000, 299000]);
    expect([match(7000), under(7000)]).toEqual([50000, 99000]);
    expect([match(6100), under(6100)]).toEqual([5000, 9000]);
    expect([match(6010), under(6010)]).toEqual([500, 0]);
    for (let p = 6030; p <= 9000; p += 10) expect(under(p)).toBeGreaterThan(match(p));
    expect(under(6020)).toBe(match(6020));
  });
  it('037：手元の計算（16・10・22と12・4と14）、1万円で戻るのは0.4、2倍なら0.5', () => {
    const mine = (x: number, others: number[]) => 10 - x + ((x + others.reduce((a, b) => a + b, 0)) * 1.6) / 4;
    expect(mine(10, [10, 10, 10])).toBeCloseTo(16);
    expect(mine(0, [0, 0, 0])).toBeCloseTo(10);
    expect(mine(0, [10, 10, 10])).toBeCloseTo(22);
    expect(mine(10, [0, 10, 10])).toBeCloseTo(12);
    expect(mine(10, [0, 0, 0])).toBeCloseTo(4);
    expect(mine(0, [10, 0, 0])).toBeCloseTo(14);
    expect(mine(1, [0, 0, 0]) - mine(0, [0, 0, 0])).toBeCloseTo(-0.6);
    expect(2 / 4).toBe(0.5);
  });
  it('038：4頭が支配戦略で（16,16）、3頭ずつなら18ずつ、Xが増やすとYは3減る', () => {
    const m = tableOf('038');
    const H = [2, 3, 4];
    H.forEach((a, i) => H.forEach((b, j) => expect(m.cells[i][j]).toEqual([a * (12 - a - b), b * (12 - a - b)])));
    expect(dominantStrategy(m, 0)).toBe(2);
    expect(dominantStrategy(m, 1)).toBe(2);
    expect(pureNash(m)).toEqual([[2, 2]]);
    expect(m.cells[1][1]).toEqual([18, 18]);
    expect(m.cells[2][1]).toEqual([20, 15]);
  });
  it('039：罰金5で3頭が支配戦略になり（18,18）、補助は0.6を超えればよい', () => {
    const before = tableOf('038');
    const m = tableOf('039');
    m.cells.forEach((row, i) => row.forEach((c, j) => expect(c).toEqual([before.cells[i][j][0] - (i === 2 ? 5 : 0), before.cells[i][j][1] - (j === 2 ? 5 : 0)])));
    expect(dominantStrategy(m, 0)).toBe(1);
    expect(dominantStrategy(m, 1)).toBe(1);
    expect(pureNash(m)).toEqual([[1, 1]]);
    expect(step('039').result.matrix).toEqual(m);
    expect(1 - 1.6 / 4).toBeCloseTo(0.6);
  });
  it('040：ルールの前は均衡が2つ、ルールの後は帰るが支配戦略', () => {
    const m0 = tableOf('040');
    expect(pureNash(m0)).toEqual([[0, 0], [1, 1]]);
    expect(dominantStrategy(m0, 0)).toBeNull();
    const m1 = step('040').result.matrix!;
    expect(dominantStrategy(m1, 0)).toBe(0);
    expect(dominantStrategy(m1, 1)).toBe(0);
    expect(pureNash(m1)).toEqual([[0, 0]]);
    // 有給休暇の表も、2人とも休む・2人とも休まないの2つが均衡
    expect(pureNash(tableOf('040', 'c'))).toEqual([[0, 0], [1, 1]]);
  });
});
