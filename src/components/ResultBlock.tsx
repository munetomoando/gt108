import { useEffect } from 'react';
import type { Step } from '../content/types';
import { sampleIndex } from '../game/matrix';
import { getTally, shares, useTally } from '../store/tally';
import DistChart, { type DistRow } from './DistChart';
import Markdown from './Markdown';
import { PayoffView } from './PayoffTable';
import { TreeView } from './GameTree';
import { PlotView, showMatch } from './Market';
import { solveTree } from '../game/tree';

/** 本文の {a} を、判断 a の答え（選んだ選択肢の文字・予想の%・数）に置き換える */
export function fillTemplate(text: string, step: Step, answers: Record<string, unknown>): string {
  return text.replace(/\{([a-z])\}/g, (all, id: string) => {
    const d = step.decide.find((x) => x.id === id);
    const v = answers[id];
    if (!d || v === undefined) return all;
    if (d.type === 'choice' && typeof v === 'number') return `「${d.options[v]}」`;
    if (d.type === 'predict' && typeof v === 'number') return `${v}%`;
    if (d.type === 'number') return String(typeof v === 'number' ? v : (v as { value: number }).value);
    if (d.type === 'quiz') return `「${d.options[(v as { value: number }).value].text}」`;
    if (d.type === 'repeat') { const t = (v as { total: number[] }).total; return `あなた ${t[0]}、相手 ${t[1]}`; }
    if (d.type === 'matching') {
      const m = v as { match?: Record<string, string>; pair?: string[]; result?: Record<string, string> };
      const x = m.match ?? m.result;
      if (x) return showMatch(x);
      if (m.pair) return `${m.pair[0]}と${m.pair[1]}`;
      return all;
    }
    if (d.type === 'bargain') {
      const b = v as { round: number | null; you: number; them: number };
      const u = d.unit ?? '';
      return b.round === null ? `最後まで合意できず、どちらも0${u}` : `${b.round + 1}回目に合意し、あなた ${b.you}${u}、${d.partner} ${b.them}${u}`;
    }
    if (d.type === 'chain') return String((v as { total: number }).total);
    if (d.type === 'auction') return String((v as { total: number }).total);
    if (d.type === 'tournament') { const r = (v as { ranking: { name: string }[] }).ranking; return `${r.findIndex((x) => x.name === 'あなた') + 1}位（${r.length}者中）`; }
    return all;
  });
}

/** 数がどの区間に入るか。bins は各区間の上限（最後の区間は上限なし） */
export const binOf = (x: number, bins: number[]) => {
  const i = bins.findIndex((b) => x <= b);
  return i < 0 ? bins.length - 1 : i;
};

type BotDraw = { theory: number; human: number };

export default function ResultBlock({ step, answers, onSave }: { step: Step; answers: Record<string, unknown>; onSave: (id: string, v: unknown) => void }) {
  const tally = useTally();
  const bot = step.result.bot;
  const draw = answers._bot as BotDraw | undefined;

  // bot の手は一度だけ引いて保存する（開き直すたびに結果が変わらないように）
  useEffect(() => {
    if (bot && !draw) onSave('_bot', { theory: sampleIndex(bot.theory), human: sampleIndex(bot.human) });
  }, [bot, draw, onSave]);

  return (
    <div>
      <Markdown source={fillTemplate(step.result.text, step, answers)} />
      {step.result.matrix && <PayoffView m={step.result.matrix} mark={step.result.mark} />}
      {step.result.tree && <TreeView tree={step.result.tree} choice={solveTree(step.result.tree).choice} path={solveTree(step.result.tree).path} />}
      {step.result.plot && <PlotView p={step.result.plot} />}
      {bot && draw && typeof answers[bot.decide] === 'number' && (
        <div className="bot-result">
          {(['human', 'theory'] as const).map((k) => {
            const me = answers[bot.decide] as number;
            const col = draw[k];
            const [a, b] = bot.matrix.cells[me][col];
            return (
              <div key={k} className="bot-card">
                <p className="bot-who">{k === 'human' ? '相手A：人間らしく選ぶ相手' : '相手B：表の数字だけで考え抜く相手'}</p>
                <p>
                  相手は「{bot.matrix.cols[col]}」を選びました。あなた（{bot.matrix.rows[me]}）は <strong>{a}</strong>、相手は <strong>{b}</strong>。
                </p>
              </div>
            );
          })}
        </div>
      )}
      {step.result.reference?.map((r) => {
        const d = step.decide.find((x) => x.id === r.decide);
        // 予想（predict）は、参考の分布のついた選択（choice）と並べて見せる
        const pred = step.decide.find((x): x is Extract<typeof x, { type: 'predict' }> => x.type === 'predict');
        const mineRaw = answers[r.decide];
        const counts = getTally(step.id, r.decide, tally);
        const seminar = shares(counts);
        const rows: DistRow[] = [];
        if (seminar) rows.push({ name: 'ゼミの集計', values: seminar, note: `教員の手入力・${counts!.reduce((x, y) => x + y, 0)}人` });
        rows.push({ name: '人間らしい分布', values: r.human, note: r.fictional ? '架空の値' : undefined });
        if (r.theory) rows.push({ name: '理論どおりに考えた場合', values: r.theory });
        const num = d?.type === 'number' && mineRaw !== undefined ? (typeof mineRaw === 'number' ? mineRaw : (mineRaw as { value: number }).value) : undefined;
        const mine = d?.type === 'choice' && typeof mineRaw === 'number' ? mineRaw : num !== undefined && r.bins ? binOf(num, r.bins) : undefined;
        return (
          <div key={r.decide} className="reference">
            {pred && typeof answers[pred.id] === 'number' && (
              <p className="note">あなたの予想：「{pred.options[0]}」を選ぶ人は {answers[pred.id] as number}%</p>
            )}
            <DistChart labels={r.labels} rows={rows} mine={mine} />
            {!seminar && <p className="muted ref-caveat">この分布は参考の値で、ゼミ全員の結果ではありません。</p>}
            {r.source && <p className="muted ref-caveat">出典：<Markdown source={r.source} inline /></p>}
          </div>
        );
      })}
    </div>
  );
}
