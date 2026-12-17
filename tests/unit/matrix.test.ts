import { describe, expect, it } from 'vitest';
import { bestResponses, dominantStrategy, iesds, pureNash, sampleIndex, strictlyDominated } from '../../src/game/matrix';
import type { Matrix } from '../../src/content/types';

// ステップ11の記入例：据え置き5/5、片方だけ値下げ7/2、両方値下げ3/3
const conv: Matrix = {
  rowPlayer: 'A', colPlayer: 'B', rows: ['据え置き', '値下げ'], cols: ['据え置き', '値下げ'],
  cells: [[[5, 5], [2, 7]], [[7, 2], [3, 3]]],
};

const qs = [1, 2, 3, 4, 5, 6];
const cournot: Matrix = {
  rowPlayer: 'A', colPlayer: 'B', rows: qs.map(String), cols: qs.map(String),
  cells: qs.map((a) => qs.map((b) => [a * (17 - 2 * a - 2 * b), b * (17 - 2 * a - 2 * b)] as [number, number])),
};

describe('matrix', () => {
  it('値下げが支配戦略', () => {
    expect(dominantStrategy(conv, 0)).toBe(1);
    expect(dominantStrategy(conv, 1)).toBe(1);
  });
  it('均衡は両方値下げ', () => {
    expect(pureNash(conv)).toEqual([[1, 1]]);
  });
  it('最善手の印', () => {
    expect(bestResponses(conv, 0)).toEqual([[false, false], [true, true]]);
    expect(bestResponses(conv, 1)).toEqual([[false, true], [false, true]]);
  });
  it('支配戦略がなければ null', () => {
    const coord: Matrix = { ...conv, cells: [[[3, 3], [0, 0]], [[0, 0], [2, 2]]] };
    expect(dominantStrategy(coord, 0)).toBeNull();
    expect(pureNash(coord)).toEqual([[0, 0], [1, 1]]);
  });
  it('6×6 の生産量は逐次消去で3に残る', () => {
    expect(iesds(cournot)).toEqual({ rows: [2], cols: [2] });
  });
  it('最初に消せるのは多すぎる量', () => {
    const d = strictlyDominated(cournot, 0, { rows: [0, 1, 2, 3, 4, 5], cols: [0, 1, 2, 3, 4, 5] });
    expect(d).toEqual([4, 5]);
  });
  it('sampleIndex は確率どおりに選ぶ', () => {
    expect(sampleIndex([0.2, 0.8], () => 0.1)).toBe(0);
    expect(sampleIndex([0.2, 0.8], () => 0.5)).toBe(1);
    expect(sampleIndex([0, 1], () => 0)).toBe(1);
  });
});
