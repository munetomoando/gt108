import { useState } from 'react';
import type { Tree, TreeNode } from '../content/types';
import { decisionNodes, pathOf, solveTree } from '../game/tree';

const LEAF_W = 108;
const LEVEL_H = 120;
const PAD = 40;

type Laid = { path: string; node: TreeNode; x: number; y: number; parent?: string; action?: string; index?: number };

/** 葉を左から順に並べ、手番の節は子の真ん中に置く */
function layout(root: TreeNode): Laid[] {
  const out: Laid[] = [];
  let leaf = 0;
  const walk = (node: TreeNode, path: string, depth: number, parent?: string, action?: string, index?: number): number => {
    let x: number;
    if (!node.actions) x = PAD + LEAF_W / 2 + leaf++ * LEAF_W;
    else {
      const xs = node.actions.map((a, i) => walk(a.to, pathOf(path, i), depth + 1, path, a.name, i));
      x = (xs[0] + xs[xs.length - 1]) / 2;
    }
    out.push({ path, node, x, y: PAD + depth * LEVEL_H, parent, action, index });
    return x;
  };
  walk(root, '', 0);
  return out;
}

const COLORS = ['var(--accent)', 'var(--coral-ink)', 'var(--pass)'];

/**
 * ゲームの木。choice（節の位置 → 選んだ手の番号）の枝を太く描く。
 * onPick を渡すと、手番の節の枝の名前を押して選べる。wrong の節は黄色の枠で示す
 */
export function TreeView({ tree, choice = {}, onPick, wrong = [], path }: {
  tree: Tree;
  choice?: Record<string, number>;
  onPick?: (path: string, i: number) => void;
  wrong?: string[];
  /** 太く塗る道（根から終点までの節の位置） */
  path?: string[];
}) {
  const nodes = layout(tree.root);
  const byPath = new Map(nodes.map((n) => [n.path, n]));
  const width = Math.max(...nodes.map((n) => n.x)) + LEAF_W / 2 + PAD;
  const height = Math.max(...nodes.map((n) => n.y)) + 64;
  const infoGroups = new Map<string, Laid[]>();
  nodes.forEach((n) => n.node.info && infoGroups.set(n.node.info, [...(infoGroups.get(n.node.info) ?? []), n]));

  return (
    <div className="tree-box">
      <p className="pt-caption">
        終点の数字は（{tree.players.map((p, i) => (
          <span key={i} style={{ color: COLORS[i] }} className="tree-pl">{i > 0 ? ', ' : ''}{p}</span>
        ))}）の順
        {infoGroups.size > 0 && '。点線で結んだ節は、手番の人がどちらの節にいるか分かりません'}
      </p>
      <div className="pt-wrap tree-wrap">
      {/* 画面が狭いときは7割まで縮め、それより狭ければ横にスクロールする */}
      <svg className="tree-svg" viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', maxWidth: width, minWidth: Math.round(width * 0.7) }} role="img" aria-label="枝分かれの図">
        {nodes.filter((n) => n.parent !== undefined).map((n) => {
          const p = byPath.get(n.parent!)!;
          const on = choice[n.parent!] === n.index;
          const inPath = path?.includes(n.path) && path?.includes(n.parent!);
          return (
            <line key={`e${n.path}`} x1={p.x} y1={p.y} x2={n.x} y2={n.y}
              className={`tree-edge ${on || inPath ? 'is-on' : ''}`} />
          );
        })}
        {[...infoGroups.values()].filter((g) => g.length > 1).map((g) => (
          <line key={`i${g[0].path}`} x1={g[0].x} y1={g[0].y} x2={g[g.length - 1].x} y2={g[g.length - 1].y} className="tree-info" />
        ))}
        {nodes.filter((n) => n.parent !== undefined).map((n) => {
          const p = byPath.get(n.parent!)!;
          const mx = (p.x + n.x) / 2;
          const my = (p.y + n.y) / 2;
          const on = choice[n.parent!] === n.index;
          const label = n.action ?? '';
          const w = Math.max(56, label.length * 14 + 16);
          const pick = onPick ? () => onPick(n.parent!, n.index!) : undefined;
          return (
            <g key={`a${n.path}`} className={`tree-act ${on ? 'is-on' : ''} ${onPick ? 'is-btn' : ''}`}
              transform={`translate(${mx - w / 2}, ${my - 13})`}
              role={onPick ? 'button' : undefined}
              tabIndex={onPick ? 0 : undefined}
              aria-pressed={onPick ? on : undefined}
              aria-label={onPick ? `${tree.players[p.node.player ?? 0]}は「${label}」を選ぶ` : undefined}
              onClick={pick}
              onKeyDown={pick ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), pick()) : undefined}>
              <rect width={w} height={26} rx={13} />
              <text x={w / 2} y={18} textAnchor="middle">{label}</text>
            </g>
          );
        })}
        {nodes.map((n) =>
          n.node.actions ? (
            <g key={`n${n.path}`} className={`tree-node ${wrong.includes(n.path) ? 'is-ng' : ''}`}>
              <circle cx={n.x} cy={n.y} r={9} style={{ fill: COLORS[n.node.player ?? 0] }} />
              {/* 根は上に、それ以外は入ってくる枝の反対側（横）に名前を置き、枝のラベルと重ならないようにする */}
              {n.parent === undefined ? (
                <text x={n.x} y={n.y - 16} textAnchor="middle" className="tree-who">{tree.players[n.node.player ?? 0]}</text>
              ) : (
                <text x={n.x + (n.x >= byPath.get(n.parent)!.x ? 16 : -16)} y={n.y + 5}
                  textAnchor={n.x >= byPath.get(n.parent)!.x ? 'start' : 'end'} className="tree-who">{tree.players[n.node.player ?? 0]}</text>
              )}
            </g>
          ) : (
            <text key={`l${n.path}`} x={n.x} y={n.y + 22} textAnchor="middle" className="tree-pay">
              {(n.node.payoff ?? []).map((v, i) => (
                <tspan key={i} style={{ fill: COLORS[i] }}>{i > 0 ? ', ' : ''}{v}</tspan>
              ))}
            </text>
          ),
        )}
      </svg>
      </div>
    </div>
  );
}

export type TreeAnswer = { ok: boolean; choice: Record<string, number> };

/** 後ろから解いて、各手番の節で選ばれる手に印をつける */
export function TreeSolve({ tree, saved, onSubmit }: { tree: Tree; saved?: TreeAnswer; onSubmit: (a: TreeAnswer) => void }) {
  const [choice, setChoice] = useState<Record<string, number>>(saved?.choice ?? {});
  const [checked, setChecked] = useState(Boolean(saved));
  const truth = solveTree(tree).choice;
  const all = decisionNodes(tree.root).map((d) => d.path);
  const wrong = checked ? all.filter((p) => choice[p] !== truth[p]) : [];
  const filled = all.every((p) => choice[p] !== undefined);
  return (
    <div>
      <TreeView tree={tree} choice={choice} wrong={wrong} onPick={(p, i) => { setChoice((prev) => ({ ...prev, [p]: i })); setChecked(false); }} />
      <p className="muted pt-help">手番の人ごとに、選ぶと思う枝の名前を押してください（{all.length}か所）。選んだ枝が太くなります。</p>
      <div className="actions">
        <button type="button" className="btn btn-primary" disabled={!filled}
          onClick={() => { setChecked(true); onSubmit({ ok: all.every((p) => choice[p] === truth[p]), choice }); }}>
          答え合わせ
        </button>
      </div>
      {checked && (
        <p className={`feedback ${wrong.length === 0 ? 'feedback-pass' : 'feedback-fail'}`} role="status">
          {wrong.length === 0
            ? <strong>すべての節で正しく選べています。</strong>
            : <><strong>{wrong.length}か所が違います。</strong>黄色の枠の節を、その先で起きることから考え直しましょう（このまま先へ進むこともできます）。</>}
        </p>
      )}
    </div>
  );
}
