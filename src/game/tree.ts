// ゲームの木の計算。節の位置は「根からたどった手の番号」を . でつないだ文字列で表す（根は ''）
import type { Tree, TreeNode } from '../content/types';

export const pathOf = (parent: string, i: number) => (parent === '' ? String(i) : `${parent}.${i}`);

/** 手番の節を、根から深さ優先の順に並べる */
export function decisionNodes(node: TreeNode, path = ''): { path: string; node: TreeNode }[] {
  if (!node.actions) return [];
  return [{ path, node }, ...node.actions.flatMap((a, i) => decisionNodes(a.to, pathOf(path, i)))];
}

export function nodeAt(root: TreeNode, path: string): TreeNode {
  if (path === '') return root;
  return path.split('.').map(Number).reduce((n, i) => n.actions![i].to, root);
}

/** 後ろ向き帰納法。各手番の節で選ばれる手の番号と、根から実際にたどる道の利得を返す。同点なら前の手を選ぶ */
export function solveTree(tree: Tree): { choice: Record<string, number>; payoff: number[]; path: string[] } {
  const choice: Record<string, number> = {};
  const value = (node: TreeNode, path: string): number[] => {
    if (!node.actions) return node.payoff ?? [];
    const vals = node.actions.map((a, i) => value(a.to, pathOf(path, i)));
    const p = node.player ?? 0;
    let best = 0;
    vals.forEach((v, i) => {
      if (v[p] > vals[best][p]) best = i;
    });
    choice[path] = best;
    return vals[best];
  };
  const payoff = value(tree.root, '');
  const path: string[] = [''];
  let cur = '';
  let n = tree.root;
  while (n.actions) {
    cur = pathOf(cur, choice[cur]);
    n = nodeAt(tree.root, cur);
    path.push(cur);
  }
  return { choice, payoff, path };
}

/** 同点のある手番の節（後ろ向き帰納法の答えが1つに決まらない）を探す。教材の木の検査用 */
export function tiedNodes(tree: Tree): string[] {
  const out: string[] = [];
  const value = (node: TreeNode, path: string): number[] => {
    if (!node.actions) return node.payoff ?? [];
    const vals = node.actions.map((a, i) => value(a.to, pathOf(path, i)));
    const p = node.player ?? 0;
    const top = Math.max(...vals.map((v) => v[p]));
    if (vals.filter((v) => v[p] === top).length > 1) out.push(path);
    return vals[vals.findIndex((v) => v[p] === top)];
  };
  value(tree.root, '');
  return out;
}
