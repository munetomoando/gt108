// 第7週（049〜056）の本文で述べている木・表・交渉の数値を、計算で確かめる
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Matrix, Step, Tree } from '../../src/content/types';
import { bestResponses, pureNash } from '../../src/game/matrix';
import { solveTree } from '../../src/game/tree';

const step = (id: string): Step => JSON.parse(readFileSync(`content/steps/${id}.json`, 'utf8'));
const decide = <T>(id: string, did: string) => step(id).decide.find((d) => d.id === did) as unknown as T;

/** 交互提案：totals[i] は i 回目の総額。最後の回の提案者は全部を取る。1回目の提案者が相手に渡す額を返す */
function firstOffer(totals: number[]): number {
  let responderGets = 0; // 最後の回の受け手が受け取る額
  let proposerGets = totals[totals.length - 1];
  for (let i = totals.length - 2; i >= 0; i--) {
    // 次の回の提案者が、この回の受け手になる
    responderGets = proposerGets;
    proposerGets = totals[i] - responderGets;
  }
  return responderGets;
}

describe('第7週の数値', () => {
  it('049・051：後ろから解くと、参入して共存（4, 5）', () => {
    for (const id of ['049', '051']) {
      const t = step(id).scene.tree!;
      const s = solveTree(t);
      expect(s.choice['0']).toBe(1); // 参入されたら共存
      expect(s.choice['']).toBe(0); // 参入する
      expect(s.payoff).toEqual([4, 5]);
    }
    expect(solveTree(decide<{ tree: Tree }>('051', 'a').tree).payoff).toEqual([4, 5]);
  });
  it('050：表に直すと均衡は「参入・共存」と「参入しない・戦う」の2つ', () => {
    const m = decide<{ matrix: Matrix }>('050', 'a').matrix;
    expect(pureNash(m)).toEqual([[0, 1], [1, 0]]);
    expect(bestResponses(m, 1)[1]).toEqual([true, true]); // 参入されないとチェーンは同点
    expect(step('050').result.mark).toEqual([[0, 1], [1, 0]]);
  });
  it('051 確認：家電量販店の木は、出店して据え置き', () => {
    const t: Tree = { players: ['新しい店', '既存店'], root: { player: 0, actions: [
      { name: '出店', to: { player: 1, actions: [{ name: '値下げ', to: { payoff: [-2, 1] } }, { name: '据え置き', to: { payoff: [3, 4] } }] } },
      { name: '出店しない', to: { payoff: [0, 8] } }] } };
    expect(solveTree(t).payoff).toEqual([3, 4]);
  });
  it('052：保証を出すと参入されず10、出さなければ5。だから保証を出す', () => {
    const t = decide<{ tree: Tree }>('052', 'b').tree;
    const s = solveTree(t);
    expect(s.choice['']).toBe(0);
    expect(s.choice['0']).toBe(1); // 保証ありなら参入しない
    expect(s.choice['0.0']).toBe(0); // 保証ありで参入されたら戦う（2＞1）
    expect(s.choice['1']).toBe(0); // 保証なしなら参入する
    expect(s.choice['1.0']).toBe(1); // 保証なしで参入されたら共存
    expect(s.payoff).toEqual([0, 10]);
  });
  it('054：10000→6000→2000 なら1回目に4000円を渡す。減り方が変わる例も', () => {
    expect(firstOffer([10000, 6000, 2000])).toBe(4000);
    expect(firstOffer([10000, 3000, 1000])).toBe(2000);
    expect(firstOffer([10000, 8000, 2000])).toBe(6000);
    const r = step('054').result.reference![0];
    expect(r.theory![r.bins!.findIndex((b) => 4000 <= b)]).toBe(1);
  });
});
