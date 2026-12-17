import { describe, expect, it } from 'vitest';
import type { Matrix, Tree } from '../../src/content/types';
import { decisionNodes, solveTree, pathOf } from '../../src/game/tree';
import { botMove, ruleMove, runTournament, playRound } from '../../src/game/bots';
import { blockingPairs, deferredAcceptance } from '../../src/game/matching';
import { botBid, seeded } from '../../src/game/auction';
import { shapley } from '../../src/game/coalition';

// 参入ゲーム：参入者（0）が入るか、入ったらチェーン（1）が戦うか共存するか
const entry: Tree = {
  players: ['地元企業', 'チェーン'],
  root: {
    player: 0,
    actions: [
      { name: '参入しない', to: { payoff: [0, 5] } },
      { name: '参入する', to: { player: 1, actions: [
        { name: '戦う', to: { payoff: [-1, 1] } },
        { name: '共存する', to: { payoff: [2, 3] } },
      ] } },
    ],
  },
};

const PD: Matrix = { rowPlayer: '自店', colPlayer: '隣', rows: ['据え置き', '値下げ'], cols: ['据え置き', '値下げ'], cells: [[[5, 5], [2, 7]], [[7, 2], [3, 3]]] };

describe('tree', () => {
  it('後ろ向き帰納法：共存し、参入する', () => {
    const s = solveTree(entry);
    expect(s.choice['']).toBe(1);
    expect(s.choice['1']).toBe(0 + 1);
    expect(s.payoff).toEqual([2, 3]);
  });
  it('手番の節を列挙する', () => {
    expect(decisionNodes(entry.root).map((d) => d.path)).toEqual(['', '1']);
    expect(pathOf('', 1)).toBe('1');
    expect(pathOf('1', 0)).toBe('1.0');
  });
});

describe('bots', () => {
  it('しっぺ返しは相手の前回の手をまねる', () => {
    expect(botMove('tft', [], PD)).toBe(0);
    expect(botMove('tft', [[1, 0]], PD)).toBe(1);
    expect(botMove('tft', [[1, 0], [0, 1]], PD)).toBe(0);
  });
  it('恨み型は一度裏切られたら裏切り続ける', () => {
    expect(botMove('grim', [[0, 0], [1, 0], [0, 1]], PD)).toBe(1);
    expect(botMove('grim', [[0, 0]], PD)).toBe(0);
  });
  it('学習する相手は、こちらの多い手に強い手を選ぶ', () => {
    // 巡回（行）と万引き（列）：同じ時間帯なら捕まる
    const patrol: Matrix = { rowPlayer: '店', colPlayer: '相手', rows: ['昼', '夜'], cols: ['昼', '夜'], cells: [[[1, -1], [-1, 1]], [[-1, 1], [1, -1]]] };
    expect(botMove('learn', [[0, 0], [0, 1], [0, 0]], patrol, () => 0.5)).toBe(1);
  });
  it('行動計画 [最初, 相手が0の後, 相手が1の後]', () => {
    expect(ruleMove([0, 0, 1], [])).toBe(0);
    expect(ruleMove([0, 0, 1], [[0, 1]])).toBe(1);
  });
  it('雑音なしの1回の対戦', () => {
    const r = playRound(PD, 0, 1, 0, () => 0.9);
    expect(r).toEqual({ me: 0, bot: 1, pay: [2, 7] });
  });
  it('総当たり戦：しっぺ返しは協力的な相手と協力を続ける', () => {
    const res = runTournament([0, 0, 1], ['allc', 'alld', 'tft'], PD, 10, 0, seeded(1));
    const you = res.find((r) => r.name === 'あなた')!;
    expect(you.total).toBe(50 + (2 + 3 * 9) + 50);
    expect(res[0].total).toBeGreaterThanOrEqual(res[res.length - 1].total);
  });
});

describe('matching', () => {
  const left = [
    { name: 'A', prefs: ['x', 'y', 'z'] },
    { name: 'B', prefs: ['x', 'z', 'y'] },
    { name: 'C', prefs: ['y', 'x', 'z'] },
  ];
  const right = [
    { name: 'x', prefs: ['B', 'A', 'C'] },
    { name: 'y', prefs: ['A', 'C', 'B'] },
    { name: 'z', prefs: ['A', 'B', 'C'] },
  ];
  it('受入保留方式（左が申し込む）', () => {
    expect(deferredAcceptance(left, right)).toEqual({ A: 'y', B: 'x', C: 'z' });
  });
  it('安定な組にはブロッキングペアがない', () => {
    expect(blockingPairs({ A: 'y', B: 'x', C: 'z' }, left, right)).toEqual([]);
    expect(blockingPairs({ A: 'z', B: 'x', C: 'y' }, left, right)).toEqual([['A', 'y']]);
  });
});

describe('auction', () => {
  it('第一価格は (n-1)/n、第二価格は評価額どおり', () => {
    expect(botBid('first', 80, 4)).toBe(60);
    expect(botBid('second', 80, 4)).toBe(80);
  });
  it('同じ種なら同じ乱数', () => {
    const a = seeded(7);
    const b = seeded(7);
    expect([a(), a()]).toEqual([b(), b()]);
  });
});

describe('coalition', () => {
  it('シャープレイ値：3社の費用分担', () => {
    const v = (s: string[]) => ({ '': 0, A: 6, B: 6, C: 6, AB: 9, AC: 9, BC: 9, ABC: 12 } as Record<string, number>)[[...s].sort().join('')];
    expect(shapley(['A', 'B', 'C'], v)).toEqual({ A: 4, B: 4, C: 4 });
  });
});
