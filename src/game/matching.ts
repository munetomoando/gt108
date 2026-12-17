// マッチング：受入保留方式（左が申し込む）とブロッキングペア。1対1の組だけを扱う
import type { MatchSide } from '../content/types';

export type Match = Record<string, string>; // 左の名前 → 右の名前

/** 受入保留方式。左の人が希望の順に申し込み、右の人は今までの申し込みの中で一番好きな人だけを仮に受け入れる */
export function deferredAcceptance(left: MatchSide[], right: MatchSide[]): Match {
  const rank = (r: MatchSide, l: string) => {
    const i = r.prefs.indexOf(l);
    return i < 0 ? Infinity : i;
  };
  const next: Record<string, number> = Object.fromEntries(left.map((l) => [l.name, 0]));
  const held: Record<string, string | undefined> = {};
  const free = left.map((l) => l.name);
  while (free.length) {
    const ln = free.shift()!;
    const l = left.find((x) => x.name === ln)!;
    const rn = l.prefs[next[ln]++];
    if (rn === undefined) continue;
    const r = right.find((x) => x.name === rn)!;
    if (rank(r, ln) === Infinity) {
      free.push(ln);
      continue;
    }
    const cur = held[rn];
    if (cur === undefined) held[rn] = ln;
    else if (rank(r, ln) < rank(r, cur)) {
      held[rn] = ln;
      free.push(cur);
    } else free.push(ln);
  }
  const out: Match = {};
  for (const [rn, ln] of Object.entries(held)) if (ln) out[ln] = rn;
  return Object.fromEntries(left.filter((l) => out[l.name]).map((l) => [l.name, out[l.name]]));
}

/** 組 m の中で、互いに今の相手より好きな [左, 右] の組（ブロッキングペア）を並べる */
export function blockingPairs(m: Match, left: MatchSide[], right: MatchSide[]): [string, string][] {
  const partnerOf = (rn: string) => Object.keys(m).find((ln) => m[ln] === rn);
  const prefers = (prefs: string[], a: string, cur: string | undefined) => cur === undefined ? prefs.includes(a) : prefs.indexOf(a) >= 0 && prefs.indexOf(a) < prefs.indexOf(cur);
  const out: [string, string][] = [];
  for (const l of left) {
    for (const r of right) {
      if (m[l.name] === r.name) continue;
      if (prefers(l.prefs, r.name, m[l.name]) && prefers(r.prefs, l.name, partnerOf(r.name))) out.push([l.name, r.name]);
    }
  }
  return out;
}
