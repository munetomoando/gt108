// 協力ゲーム：シャープレイ値（参加の順番すべてについて、各人の貢献の平均）

function permutations<T>(xs: T[]): T[][] {
  if (xs.length <= 1) return [xs];
  return xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
}

/** v(提携) は提携の価値（費用なら費用）。各人の値を返す */
export function shapley(players: string[], v: (s: string[]) => number): Record<string, number> {
  const perms = permutations(players);
  const out: Record<string, number> = Object.fromEntries(players.map((p) => [p, 0]));
  for (const order of perms) {
    const cur: string[] = [];
    for (const p of order) {
      const before = v(cur);
      cur.push(p);
      out[p] += (v(cur) - before) / perms.length;
    }
  }
  for (const p of players) out[p] = Math.round(out[p] * 1e9) / 1e9;
  return out;
}
