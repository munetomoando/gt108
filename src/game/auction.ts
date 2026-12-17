// オークションの bot と、再現できる乱数

/** 種から決まる乱数（mulberry32）。同じ種なら同じ列になる */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const randInt = (min: number, max: number, rand: () => number) => min + Math.floor(rand() * (max - min + 1));

/**
 * bot の入札額。first は評価額が一様分布のときの均衡入札 (n-1)/n × 評価額、second・english は評価額どおり。
 * common は見積もりから誤差の幅の半分だけ下げる（勝者の呪いを一部だけ見込む素朴な入札）
 */
export function botBid(format: 'first' | 'second' | 'english' | 'common', value: number, n: number, noise = 0): number {
  if (format === 'first') return Math.round((value * (n - 1)) / n);
  if (format === 'common') return Math.round(value - noise / 2);
  return value;
}
