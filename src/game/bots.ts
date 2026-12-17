// 繰り返しの対戦の bot。手の番号は 0 が協力（据え置きなど）、1 が裏切り（値下げなど）
import type { BotName, Matrix } from '../content/types';

/** 履歴は [自分の手, bot の手] の並び */
export type History = [number, number][];

export const BOT_LABEL: Record<BotName, string> = {
  allc: 'いつも協力',
  alld: 'いつも裏切り',
  tft: 'しっぺ返し',
  grim: '恨み型',
  random: 'ランダム',
  gtft: '寛容なしっぺ返し',
  learn: 'あなたの偏りを学習する相手',
};
export const BOT_DESC: Record<BotName, string> = {
  allc: '何があっても協力する',
  alld: '何があっても裏切る',
  tft: '最初は協力し、あとは相手の前回の手をまねる',
  grim: '最初は協力し、一度でも裏切られたら、その後はずっと裏切る',
  random: '毎回、半々の確率でどちらかを選ぶ',
  gtft: 'しっぺ返しと同じだが、裏切られても3回に1回は許して協力する',
  learn: 'あなたがこれまでに選んだ手の割合を見て、それに一番強い手を選ぶ',
};

/** bot（列の人）の次の手。learn は、相手（行の人）の手の割合に対して、列の人の平均の利益が一番大きい手を選ぶ */
export function botMove(name: BotName, h: History, m: Matrix, rand: () => number = Math.random): number {
  const last = h[h.length - 1];
  switch (name) {
    case 'allc':
      return 0;
    case 'alld':
      return 1;
    case 'tft':
      return last ? last[0] : 0;
    case 'grim':
      return h.some(([me]) => me === 1) ? 1 : 0;
    case 'random':
      return rand() < 0.5 ? 0 : 1;
    case 'gtft':
      if (!last || last[0] === 0) return 0;
      return rand() < 1 / 3 ? 0 : 1;
    case 'learn': {
      if (h.length === 0) return rand() < 0.5 ? 0 : 1;
      const freq = m.rows.map((_, r) => h.filter(([me]) => me === r).length / h.length);
      const ev = m.cols.map((_, c) => freq.reduce((s, f, r) => s + f * m.cells[r][c][1], 0));
      const top = Math.max(...ev);
      const best = ev.map((v, c) => (Math.abs(v - top) < 1e-9 ? c : -1)).filter((c) => c >= 0);
      return best[Math.floor(rand() * best.length)];
    }
  }
}

/** 行動計画 rule = [最初の手, 相手が前回0のときの手, 相手が前回1のときの手]。h は [自分, 相手] の並び */
export function ruleMove(rule: [number, number, number] | number[], h: History): number {
  const last = h[h.length - 1];
  return last ? rule[last[1] === 0 ? 1 : 2] : rule[0];
}

/** 1回の対戦。noise の確率で、それぞれの手が逆になる */
export function playRound(m: Matrix, me: number, bot: number, noise: number, rand: () => number) {
  const flip = (a: number) => (noise > 0 && rand() < noise ? 1 - a : a);
  const a = flip(me);
  const b = flip(bot);
  return { me: a, bot: b, pay: m.cells[a][b] as [number, number] };
}

type Player = { name: string; move: (h: History) => number };

/** 2人を rounds 回対戦させ、それぞれの合計を返す。h は各自から見た [自分, 相手] */
function duel(m: Matrix, a: Player, b: Player, rounds: number, noise: number, rand: () => number): [number, number] {
  const ha: History = [];
  const hb: History = [];
  let ta = 0;
  let tb = 0;
  for (let i = 0; i < rounds; i++) {
    const r = playRound(m, a.move(ha), b.move(hb), noise, rand);
    ha.push([r.me, r.bot]);
    hb.push([r.bot, r.me]);
    ta += r.pay[0];
    tb += m.cells[r.bot][r.me][0];
  }
  return [ta, tb];
}

/** あなたの行動計画と bot たちの総当たり戦。自分自身とは対戦しない。合計の多い順に並べて返す */
export function runTournament(rule: number[], opponents: BotName[], m: Matrix, rounds: number, noise: number, rand: () => number) {
  const asPlayer = (n: BotName): Player => ({ name: BOT_LABEL[n], move: (h) => botMove(n, h.map(([x, y]) => [y, x]), m, rand) });
  const players: Player[] = [{ name: 'あなた', move: (h) => ruleMove(rule, h) }, ...opponents.map(asPlayer)];
  const totals = players.map(() => 0);
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const [a, b] = duel(m, players[i], players[j], rounds, noise, rand);
      totals[i] += a;
      totals[j] += b;
    }
  }
  return players.map((p, i) => ({ name: p.name, total: totals[i] })).sort((x, y) => y.total - x.total);
}
