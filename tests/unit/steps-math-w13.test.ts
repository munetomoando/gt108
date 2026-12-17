// 第13週（097〜104）の本文で述べている組み合わせ・費用の分け方・交渉の数値を、計算で確かめる
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { MatchingDecide, MatchSide, Step } from '../../src/content/types';
import { blockingPairs, deferredAcceptance, type Match } from '../../src/game/matching';
import { shapley } from '../../src/game/coalition';

const step = (id: string): Step => JSON.parse(readFileSync(`content/steps/${id}.json`, 'utf8'));
const md = (id: string, did: string) => step(id).decide.find((d) => d.id === did) as MatchingDecide;

const { left, right } = md('097', 'a');
const X: Match = { 青木: 'アプリ', 井上: '新店舗', 上田: '物流', 江口: '広報' };
const Y: Match = { 青木: 'アプリ', 井上: '新店舗', 上田: '広報', 江口: '物流' };
const firsts = (m: Match) => left.filter((l) => l.prefs[0] === m[l.name]).length;

function permutations<T>(xs: T[]): T[][] {
  if (xs.length <= 1) return [xs];
  return xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
}
const allMatches = (): Match[] => permutations(right.map((r) => r.name)).map((p) => Object.fromEntries(left.map((l, i) => [l.name, p[i]])));
const rankOf = (who: MatchSide, x: string) => who.prefs.indexOf(x) + 1;
/** 受け入れる側から申し込む受入保留方式の結果を、左の名前 → 右の名前で返す */
const proposeFromRight = (): Match => Object.fromEntries(Object.entries(deferredAcceptance(right, left)).map(([r, l]) => [l, r]));

describe('第13週の数値', () => {
  it('097〜101：4つのステップで同じ希望の表を使う', () => {
    for (const id of ['098', '099', '100']) {
      const d = step(id).decide.find((x) => x.type === 'matching') as MatchingDecide;
      expect(d.left).toEqual(left);
      expect(d.right).toEqual(right);
    }
    expect(md('098', 'a').given).toEqual(X);
  });
  it('097：第1希望がかなうのは最大3人で、Xはその一つ（もう一つも抜け駆けの組が残る）。Yは2人', () => {
    const counts = allMatches().map(firsts);
    expect(Math.max(...counts)).toBe(3);
    const best = allMatches().filter((m) => firsts(m) === 3);
    expect(best).toHaveLength(2);
    expect(best).toContainEqual(X);
    for (const m of best) expect(blockingPairs(m, left, right).length).toBeGreaterThan(0);
    expect(firsts(Y)).toBe(2);
  });
  it('098：Xのブロッキングペアは江口と物流だけ。Yにはない', () => {
    expect(blockingPairs(X, left, right)).toEqual([['江口', '物流']]);
    expect(blockingPairs(Y, left, right)).toEqual([]);
  });
  it('099：学生が申し込む受入保留方式の結果はY。1回目に断られるのは江口', () => {
    expect(deferredAcceptance(left, right)).toEqual(Y);
    const shin = right.find((r) => r.name === '新店舗')!;
    expect(rankOf(shin, '井上')).toBeLessThan(rankOf(shin, '江口'));
    // 1回目の申し込みで新店舗に集まるのは井上と江口
    expect(left.filter((l) => l.prefs[0] === '新店舗').map((l) => l.name)).toEqual(['井上', '江口']);
  });
  it('099：プロジェクトが申し込むと 青木–アプリ、井上–物流、上田–新店舗、江口–広報。学生は同じか悪く、リーダーは同じか良い', () => {
    const po = proposeFromRight();
    expect(po).toEqual({ 青木: 'アプリ', 井上: '物流', 上田: '新店舗', 江口: '広報' });
    expect(blockingPairs(po, left, right)).toEqual([]);
    for (const l of left) expect(rankOf(l, po[l.name])).toBeGreaterThanOrEqual(rankOf(l, Y[l.name]));
    const inv = (m: Match) => Object.fromEntries(Object.entries(m).map(([a, b]) => [b, a]));
    for (const r of right) expect(rankOf(r, inv(po)[r.name])).toBeLessThanOrEqual(rankOf(r, inv(Y)[r.name]));
    // 安定マッチングはこの2つだけ
    expect(allMatches().filter((m) => blockingPairs(m, left, right).length === 0)).toHaveLength(2);
  });
  it('100：江口は24通りどう書いても3位より良くならない。物流を広報より上なら物流、下なら広報', () => {
    const eguchi = left.find((l) => l.name === '江口')!;
    const perms = permutations(eguchi.prefs);
    expect(perms).toHaveLength(24);
    for (const p of perms) {
      const m = deferredAcceptance(left.map((l) => (l.name === '江口' ? { ...l, prefs: p } : l)), right);
      expect(m['江口']).toBe(p.indexOf('物流') < p.indexOf('広報') ? '物流' : '広報');
      expect(rankOf(eguchi, m['江口'])).toBeGreaterThanOrEqual(3);
    }
  });
  it('100：表に示した4つの書き方の結果', () => {
    const tryP = (p: string[]) => deferredAcceptance(left.map((l) => (l.name === '江口' ? { ...l, prefs: p } : l)), right)['江口'];
    expect(tryP(['新店舗', 'アプリ', '物流', '広報'])).toBe('物流');
    expect(tryP(['アプリ', '物流', '広報', '新店舗'])).toBe('物流');
    expect(tryP(['物流', '新店舗', 'アプリ', '広報'])).toBe('物流');
    expect(tryP(['広報', '物流', 'アプリ', '新店舗'])).toBe('広報');
  });
  it('100：どの学生も、希望を偽って得をしない', () => {
    const truth = deferredAcceptance(left, right);
    for (const me of left) {
      for (const p of permutations(me.prefs)) {
        const m = deferredAcceptance(left.map((l) => (l.name === me.name ? { ...l, prefs: p } : l)), right);
        expect(rankOf(me, m[me.name])).toBeGreaterThanOrEqual(rankOf(me, truth[me.name]));
      }
    }
  });
  it('100：広報のリーダーが上田を受け入れないと書くと、玉突きで江口（1位）を得る', () => {
    const r2 = right.map((r) => (r.name === '広報' ? { ...r, prefs: ['江口', '井上', '青木'] } : r));
    const m = deferredAcceptance(left, r2);
    expect(m).toEqual({ 青木: 'アプリ', 井上: '物流', 上田: '新店舗', 江口: '広報' });
  });

  // 物流センターの費用（億円）
  const C: Record<string, number> = { '': 0, A: 60, B: 50, C: 40, AB: 80, AC: 75, BC: 65, ABC: 100 };
  const cost = (s: string[]) => C[[...s].sort().join('')];
  const inCore = (x: Record<string, number>) => {
    const subsets = [['A'], ['B'], ['C'], ['A', 'B'], ['A', 'C'], ['B', 'C']];
    return Math.abs(x.A + x.B + x.C - 100) < 1e-9 && subsets.every((s) => s.reduce((a, p) => a + x[p], 0) <= cost(s) + 1e-9);
  };

  it('102：本文の費用の表は場面の数値と同じ', () => {
    for (const id of ['102', '103']) {
      const t = step(id).scene.text;
      for (const v of ['| A社だけ | 60 |', '| B社だけ | 50 |', '| C社だけ | 40 |', '| A社とB社 | 80 |', '| A社とC社 | 75 |', '| B社とC社 | 65 |', '| 3社すべて | 100 |']) expect(t).toContain(v);
    }
  });
  it('102：均等割りはB社とC社が抜ける。正解の45/33/22だけが抜けられない', () => {
    expect(inCore({ A: 100 / 3, B: 100 / 3, C: 100 / 3 })).toBe(false);
    expect((200 / 3)).toBeGreaterThan(65);
    expect(inCore({ A: 60, B: 25, C: 15 })).toBe(false);
    expect(inCore({ A: 30, B: 35, C: 35 })).toBe(false);
    expect(inCore({ A: 45, B: 33, C: 22 })).toBe(true);
  });
  it('102：抜けられない分け方は A 35〜55、B 25〜45、C 20〜40', () => {
    const range: Record<string, [number, number]> = { A: [Infinity, -Infinity], B: [Infinity, -Infinity], C: [Infinity, -Infinity] };
    for (let a = 0; a <= 100; a += 0.5) for (let b = 0; a + b <= 100; b += 0.5) {
      const x = { A: a, B: b, C: 100 - a - b };
      if (!inCore(x)) continue;
      for (const k of ['A', 'B', 'C']) range[k] = [Math.min(range[k][0], x[k as 'A']), Math.max(range[k][1], x[k as 'A'])];
    }
    expect(range).toEqual({ A: [35, 55], B: [25, 45], C: [20, 40] });
  });
  it('102：確認問題（甲8・乙6・共同10）で抜けないのは 5・5 だけ', () => {
    const ok = (k: number, o: number) => k <= 8 && o <= 6 && k + o === 10;
    expect([ok(3, 7), ok(9, 1), ok(5, 5)]).toEqual([false, false, true]);
  });
  it('103：シャープレイ値は A 42.5、B 32.5、C 25 で、抜けられない分け方の中にある', () => {
    const v = shapley(['A', 'B', 'C'], cost);
    expect(v).toEqual({ A: 42.5, B: 32.5, C: 25 });
    expect(inCore(v)).toBe(true);
    // 判断の答え：B→C→A の A は 100−65、C→A→B の B は 100−75
    expect(cost(['A', 'B', 'C']) - cost(['B', 'C'])).toBe(35);
    expect(cost(['A', 'B', 'C']) - cost(['A', 'C'])).toBe(25);
    const d = step('103').decide;
    expect((d[0] as { answer: number }).answer).toBe(35);
    expect((d[1] as { answer: number }).answer).toBe(25);
    expect((d[2] as { answer: number }).answer).toBe(42.5);
  });
  it('103：順番ごとの追加の費用の表', () => {
    const row = (order: string[]) => {
      const out: Record<string, number> = {};
      const cur: string[] = [];
      for (const p of order) { const before = cost(cur); cur.push(p); out[p] = cost(cur) - before; }
      return [out.A, out.B, out.C];
    };
    expect(row(['A', 'B', 'C'])).toEqual([60, 20, 20]);
    expect(row(['A', 'C', 'B'])).toEqual([60, 25, 15]);
    expect(row(['B', 'A', 'C'])).toEqual([30, 50, 20]);
    expect(row(['B', 'C', 'A'])).toEqual([35, 50, 15]);
    expect(row(['C', 'A', 'B'])).toEqual([35, 25, 40]);
    expect(row(['C', 'B', 'A'])).toEqual([35, 25, 40]);
  });
  it('103：確認問題（甲8・乙6・共同10）のシャープレイ値は甲6・乙4', () => {
    const c2: Record<string, number> = { '': 0, 甲: 8, 乙: 6, 乙甲: 10, 甲乙: 10 };
    expect(shapley(['甲', '乙'], (s) => c2[s.join('')])).toEqual({ 甲: 6, 乙: 4 });
  });
  it('104：決裂時の取り分に上乗せ分の半分を足すと 500/700、別の話の後は 650/550', () => {
    const split = (total: number, me: number, them: number) => [me + (total - me - them) / 2, them + (total - me - them) / 2];
    expect(split(1200, 300, 500)).toEqual([500, 700]);
    expect(split(1200, 600, 500)).toEqual([650, 550]);
  });
});
