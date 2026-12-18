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
/** ゲームの木の節。player があれば手番の節（actions を持つ）、payoff があれば終点。info が同じ節は同じ情報集合（点線で結ぶ） */
export type TreeNode = { player?: number; info?: string; actions?: { name: string; to: TreeNode }[]; payoff?: number[] };
export type Tree = { players: string[]; root: TreeNode };
/** 各手番の節で選ばれる手に印をつける。答えは後ろ向き帰納法で計算する（同点のない木に限る） */
export type TreeDecide = Base & { type: 'tree'; tree: Tree };

/** 列の人（相手）の bot の性格。0 番目の手が協力（据え置きなど）、1 番目の手が裏切り（値下げなど） */
export type BotName = 'allc' | 'alld' | 'tft' | 'grim' | 'random' | 'gtft' | 'learn';
/** 同じ相手と何回も対戦する。opponent が配列なら、その中から1つが隠れて選ばれる */
export type RepeatDecide = Base & {
  type: 'repeat';
  matrix: Matrix;
  rounds: number;
  opponent: BotName | BotName[];
  /** 1回ごとに次の回がある確率（0〜1）。指定すると回数を伏せ、rounds は上限になる */
  continueProb?: number;
  /** 手が逆になる確率（0〜1）。自分にも相手にも起きる */
  noise?: number;
  /** 対戦の後に、相手の性格を当てさせる */
  guess?: boolean;
};
/** 自分で作った行動計画（最初の手・相手が前回0のとき・1のとき）を、bot たちとの総当たり戦に出す */
export type TournamentDecide = Base & { type: 'tournament'; matrix: Matrix; rounds: number; opponents: BotName[]; noise?: number };
/** 順に参入してくる相手に、戦うか共存するかを決める（チェーンストア）。参入の確率は、それまでに戦ったかどうかで変わる */
export type ChainDecide = Base & {
  type: 'chain';
  towns: number;
  /** [参入されない, 参入されて戦う, 参入されて共存] の自分の利益 */
  mine: [number, number, number];
  /** 同じ順の参入者の利益 */
  theirs: [number, number, number];
  enterProb: { base: number; afterFight: number };
};
/** 交互提案交渉。あなたが1回目（と3回目…）に提案し、相手（bot）が2回目（と4回目…）に提案する。totals は各回に分ける総額 */
export type BargainDecide = Base & { type: 'bargain'; totals: number[]; partner: string; unit?: string };
/** オークション。first は最高額の人がその額、second は2番目の額を払う。english は競り上げ。common は価値が皆に共通で、各自は見積もりだけを知る */
export type AuctionDecide = Base & {
  type: 'auction';
  format: 'first' | 'second' | 'english' | 'common';
  bidders: number;
  rounds: number;
  valueMin: number;
  valueMax: number;
  /** common のとき、見積もりの誤差の幅（±） */
  noise?: number;
  unit?: string;
};
export type MatchSide = { name: string; prefs: string[] };
/** マッチング。assign は手で組を作る、blocking は組の中から抜け駆けしたい組を探す、da は受入保留方式の結果を入れる、misreport は「あなた」の希望を書き換えて結果を比べる */
export type MatchingDecide = Base & {
  type: 'matching';
  left: MatchSide[];
  right: MatchSide[];
  mode: 'assign' | 'blocking' | 'da' | 'misreport';
  /** blocking で見せる組（左の名前 → 右の名前） */
  given?: Record<string, string>;
  /** misreport で希望を書き換える左の人の名前 */
  you?: string;
  /** 希望の表の見出し [左の側, 右の側]。省くと「申し込む側」「受け入れる側」 */
  sides?: [string, string];
};
export type Decide =
  | ChoiceDecide | PredictDecide | NumberDecide | QuizDecide | TableDecide | TextDecide | WriteOutDecide
  | TreeDecide | RepeatDecide | TournamentDecide | ChainDecide | BargainDecide | AuctionDecide | MatchingDecide;

/** 折れ線のグラフ（反応曲線など）。points は印をつける点 */
export type Plot = {
  xLabel: string;
  yLabel: string;
  xMax: number;
  yMax: number;
  lines: { label: string; points: [number, number][] }[];
  points?: { label: string; x: number; y: number }[];
};

/** bot が列の人として、theory または human の確率で列の手を選ぶ。decide は自分の行の手を選んだ判断の id */
export type Bot = { decide: string; matrix: Matrix; theory: number[]; human: number[] };

/** 参考の分布。choice は選択肢ごとの割合。number のときは bins（各区間の上限）で区切った区間ごとの割合 */
export type Reference = { decide: string; labels: string[]; bins?: number[]; theory: number[] | null; human: number[]; fictional: boolean; source?: string };

export type Step = {
  id: string;
  week: number;
  title: string;
  star: boolean;
  scene: { text: string; matrix?: Matrix; tree?: Tree; plot?: Plot };
  decide: Decide[];
  result: { text: string; matrix?: Matrix; mark?: [number, number][]; tree?: Tree; plot?: Plot; bot?: Bot; reference?: Reference[] };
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
