/** 交互提案交渉。totals[k] は k 回目（0から数える）に分ける総額。最後の回で断られたら両方0 */

/** 各回の提案する側の取り分（後ろから解いた答え）。受ける側は、次の回に自分が提案して取れる額を求める */
export function bargainShares(totals: number[]): number[] {
  const v = new Array<number>(totals.length);
  for (let k = totals.length - 1; k >= 0; k--) v[k] = totals[k] - (k + 1 < totals.length ? v[k + 1] : 0);
  return v;
}

/** k 回目に受ける側が求める最低額 */
export const minAccept = (totals: number[], k: number) => (k + 1 < totals.length ? bargainShares(totals)[k + 1] : 0);

/** 相手（bot）は、断って待ったときに手に入る額以上なら受け入れる */
export const botAccepts = (totals: number[], k: number, offer: number) => offer >= minAccept(totals, k);

/** 相手（bot）が提案する回は、あなたが受け入れる最低額だけを渡す */
export const botOffer = (totals: number[], k: number) => minAccept(totals, k);
