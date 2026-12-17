// 教員が手で数えた★ステップの人数を、教員の端末の localStorage（キー gt108.tally.v1）に保存する
import { useSyncExternalStore } from 'react';

export const TALLY_KEY = 'gt108.tally.v1';
export type Tally = Record<string, Record<string, number[]>>;

function read(): Tally {
  try {
    const raw = localStorage.getItem(TALLY_KEY);
    const t = raw ? JSON.parse(raw) : {};
    return t && typeof t === 'object' ? t : {};
  } catch {
    return {};
  }
}

let current: Tally = typeof localStorage === 'undefined' ? {} : read();
const listeners = new Set<() => void>();

function commit(next: Tally) {
  current = next;
  try {
    localStorage.setItem(TALLY_KEY, JSON.stringify(next));
  } catch {
    /* 保存できない環境では画面上だけ保持 */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const snapshot = () => current;
export function useTally(): Tally {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** 人数を0以上の整数に直して保存する */
export function setTally(stepId: string, decideId: string, counts: number[]) {
  const clean = counts.map((n) => (Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0));
  commit({ ...current, [stepId]: { ...(current[stepId] ?? {}), [decideId]: clean } });
}

export function getTally(stepId: string, decideId: string, t: Tally = current): number[] | null {
  return t[stepId]?.[decideId] ?? null;
}

export function clearTally(stepId: string) {
  const next = { ...current };
  delete next[stepId];
  commit(next);
}

/** 人数を割合にする。合計が0なら null（未入力と同じ扱い） */
export function shares(counts: number[] | null): number[] | null {
  if (!counts) return null;
  const sum = counts.reduce((a, b) => a + b, 0);
  return sum > 0 ? counts.map((n) => n / sum) : null;
}

/** テスト用 */
export function _resetTallyForTest() {
  current = {};
}
