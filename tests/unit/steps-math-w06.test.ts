// 第6週（041〜048）の本文で述べている数値と木の答えを、計算で確かめる
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ChainDecide, Matrix, Step, Tree } from '../../src/content/types';
import { pureNash } from '../../src/game/matrix';
import { nodeAt, solveTree, tiedNodes } from '../../src/game/tree';

const step = (id: string): Step => JSON.parse(readFileSync(`content/steps/${id}.json`, 'utf8'));
const treeOf = (id: string, did: string) => (step(id).decide.find((d) => d.id === did) as { tree: Tree }).tree;
const answerOf = (id: string, did: string) => (step(id).decide.find((d) => d.id === did) as { answer: number }).answer;
/** 実際にたどる道の枝の名前 */
const pathNames = (t: Tree) => {
  const { path } = solveTree(t);
  return path.slice(1).map((p) => {
    const parent = p.includes('.') ? p.slice(0, p.lastIndexOf('.')) : '';
    return nodeAt(t.root, parent).actions![Number(p.split('.').pop())].name;
  });
};

/** チェーンストアの bot に対する平均の合計。fightIf(戦ったことがあるか, 町の番号) が true なら戦う */
function chainValue(d: ChainDecide, fightIf: (fought: boolean, t: number) => boolean): number {
  const V = (t: number, fought: boolean): number => {
    if (t === d.towns) return 0;
    const p = fought ? d.enterProb.afterFight : d.enterProb.base;
    const enter = fightIf(fought, t) ? d.mine[1] + V(t + 1, true) : d.mine[2] + V(t + 1, fought);
    return p * enter + (1 - p) * (d.mine[0] + V(t + 1, fought));
  };
  return V(0, false);
}

describe('第6週の数値', () => {
  it('041：いつも共存は平均13、最初の参入で一度だけ戦うと約16.6', () => {
    const d = step('041').decide[0] as ChainDecide;
    expect(chainValue(d, () => false)).toBeCloseTo(13);
    expect(chainValue(d, (f) => !f)).toBeCloseTo(16.63, 1);
  });
  it('042・043：出店して戦うと地元企業は−2、後ろから解くと出店して共存（2, 2）', () => {
    expect(answerOf('042', 'b')).toBe(-2);
    const t = treeOf('043', 'a');
    expect(step('042').scene.tree).toEqual(t);
    expect(tiedNodes(t)).toEqual([]);
    expect(pathNames(t)).toEqual(['出店する', '共存する']);
    expect(solveTree(t).payoff).toEqual([2, 2]);
  });
  it('044：2つの町はどちらも出店・共存で（4, 2, 2）。5つの町なら合計10', () => {
    const t = treeOf('044', 'b');
    expect(tiedNodes(t)).toEqual([]);
    expect(pathNames(t)).toEqual(['出店する', '共存する', '出店する', '共存する']);
    expect(solveTree(t).payoff).toEqual([4, 2, 2]);
    const d = step('041').decide[0] as ChainDecide;
    expect(5 * d.mine[2]).toBe(10);
  });
  it('045：後ろから解くと1,000円の提示を受け入れる', () => {
    const t = step('045').result.tree!;
    expect(pathNames(t)).toEqual(['1,000円', '受け入れる']);
    expect(solveTree(t).payoff).toEqual([9000, 1000]);
  });
  it('046：最初のE社が引き上げて（4, 1）。合計は5から80まで2倍ずつ', () => {
    const t = treeOf('046', 'b');
    expect(tiedNodes(t)).toEqual([]);
    expect(pathNames(t)).toEqual(['引き上げ']);
    expect(solveTree(t).payoff).toEqual([4, 1]);
    const sums = ['0', '1.0', '1.1.0', '1.1.1.0', '1.1.1.1'].map((p) => nodeAt(t.root, p).payoff!.reduce((a, b) => a + b, 0));
    expect(sums).toEqual([5, 10, 20, 40, 80]);
  });
  it('047：先に決めるA水産は12トンで72万円、B水産6トンで36万円。後から変えられるなら9トン', () => {
    const profit = (q: number, o: number) => q * (24 - q - o);
    const follow = (a: number) => 12 - a / 2;
    const evens = Array.from({ length: 13 }, (_, i) => 2 * i);
    const lead = evens.reduce((b, a) => (profit(a, follow(a)) > profit(b, follow(b)) ? a : b), 0);
    expect(lead).toBe(12);
    expect(answerOf('047', 'b')).toBe(12);
    expect(answerOf('047', 'a')).toBe(profit(12, 6));
    expect(profit(12, 6)).toBe(72);
    expect(profit(6, 12)).toBe(36);
    expect([8, 10, 14, 16].map((a) => profit(a, follow(a)))).toEqual([64, 70, 70, 64]);
    // B水産が6トンなら、A水産の最善は 12 − 3 ＝ 9
    const qs = Array.from({ length: 25 }, (_, i) => i);
    expect(qs.reduce((b, q) => (profit(q, 6) > profit(b, 6) ? q : b), 0)).toBe(9);
  });
  it('048：Bの2つの点は同じ情報集合で、どちらでも値下げ。答えはステップ11の表と同じ（3, 3）', () => {
    const t = step('048').scene.tree!;
    expect(t.root.actions!.map((a) => a.to.info)).toEqual(['b', 'b']);
    const { choice, payoff } = solveTree(t);
    expect(choice['0']).toBe(choice['1']);
    expect(payoff).toEqual([3, 3]);
    const m = step('011').scene.matrix as Matrix;
    expect(pureNash(m)).toEqual([[1, 1]]);
    expect(m.cells[1][1]).toEqual(payoff);
  });
});
