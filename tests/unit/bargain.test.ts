import { describe, expect, it } from 'vitest';
import { bargainShares, botAccepts, botOffer } from '../../src/game/bargain';

describe('交互提案交渉', () => {
  it('10000→6000→2000：提案する側の取り分は 6000・4000・2000', () => {
    expect(bargainShares([10000, 6000, 2000])).toEqual([6000, 4000, 2000]);
  });
  it('受ける側が求める最低額は、次の回に提案して取れる額（最後の回は0）', () => {
    const t = [10000, 6000, 2000];
    expect(botAccepts(t, 0, 4000)).toBe(true);
    expect(botAccepts(t, 0, 3900)).toBe(false);
    expect(botAccepts(t, 2, 0)).toBe(true);
  });
  it('相手が提案する回は、あなたが次の回に取れる額だけを渡す', () => {
    expect(botOffer([10000, 6000, 2000], 1)).toBe(2000);
    expect(botOffer([10000, 8000, 2000], 1)).toBe(2000);
    expect(bargainShares([10000, 8000, 2000])[0]).toBe(4000);
  });
});
