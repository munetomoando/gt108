/** 入力欄の文字を数に直す。全角数字・全角マイナスも受け付ける。空や数でないものは null */
export function parseNum(s: string): number | null {
  const t = s
    .replace(/[０-９．]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[－−ー]/g, '-')
    .trim();
  if (t === '' || !/^-?\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}
