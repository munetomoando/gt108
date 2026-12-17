// ステップ JSON の型。形は docs/20261217gt108第1段階実装計画.html の「2. 教材の型と読み込み」のとおり
export type Payoff = [number, number]; // [行の人, 列の人]

export type Matrix = {
  rowPlayer: string;
  colPlayer: string;
  rows: string[];
  cols: string[];
  cells: Payoff[][];
};

export type Option = { text: string; correct?: boolean; why: string };

type Base = { id: string; prompt: string };
export type ChoiceDecide = Base & { type: 'choice'; options: string[] };
export type PredictDecide = Base & { type: 'predict'; options: [string, string] };
export type NumberDecide = Base & { type: 'number'; unit?: string; min: number; max: number; answer?: number; tol?: number };
export type QuizDecide = Base & { type: 'quiz'; options: Option[] };
/** blanks: [行, 列, 0=行の人|1=列の人] の空欄 */
export type TableDecide = Base & { type: 'table'; matrix: Matrix; mode: 'fill' | 'best' | 'eliminate'; blanks?: [number, number, 0 | 1][] };
export type TextDecide = Base & { type: 'text'; placeholder?: string };
export type WriteOutDecide = Base & { type: 'writeout'; scenes: string[] };
export type Decide = ChoiceDecide | PredictDecide | NumberDecide | QuizDecide | TableDecide | TextDecide | WriteOutDecide;

/** bot が列の人として、theory または human の確率で列の手を選ぶ。decide は自分の行の手を選んだ判断の id */
export type Bot = { decide: string; matrix: Matrix; theory: number[]; human: number[] };

/** 参考の分布。choice は選択肢ごとの割合、predict は [options[0], options[1]] の割合 */
export type Reference = { decide: string; labels: string[]; theory: number[] | null; human: number[]; fictional: boolean; source?: string };

export type Step = {
  id: string;
  week: number;
  title: string;
  star: boolean;
  scene: { text: string; matrix?: Matrix };
  decide: Decide[];
  result: { text: string; matrix?: Matrix; mark?: [number, number][]; bot?: Bot; reference?: Reference[] };
  reveal: string;
  name: { term: string; en: string; definition: string; example: string } | null;
  check: { question: string; options: Option[] }[];
  card: string | null;
  next?: string;
};

export type CatalogStep = { id: string; title: string; star?: boolean };
export type Week = { id: number; title: string; card: string; steps: CatalogStep[] };
export type Part = { id: number; name: string; title: string; weeks: number[] };
export type Catalog = { parts: Part[]; weeks: Week[] };
