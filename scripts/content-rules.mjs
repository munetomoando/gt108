// 内容の決まり（スキーマでは書けないもの）。validate-content.mjs と単体テストの両方から使う

/** ステップの中の文章をすべて集める（命名より前の段だけ／全部） */
function texts(step, upTo) {
  const before = [step.title, step.scene.text, JSON.stringify(step.scene.matrix ?? ''), JSON.stringify(step.decide), JSON.stringify(step.result), step.reveal];
  if (upTo === 'beforeName') return before.join('\n');
  return [...before, JSON.stringify(step.name), JSON.stringify(step.check), step.card ?? '', step.next ?? ''].join('\n');
}

export function contentProblems(steps, catalog) {
  const out = [];
  const titles = catalog.weeks.flatMap((w) => w.steps);
  const byId = new Map(titles.map((s) => [s.id, s]));
  const sorted = [...steps].sort((a, b) => a.id.localeCompare(b.id));

  for (const s of sorted) {
    const cat = byId.get(s.id);
    if (!cat) out.push(`${s.id}: weeks.json にない番号です`);
    else {
      if (cat.title !== s.title) out.push(`${s.id}: 題名が weeks.json（${cat.title}）と違います`);
      if (Boolean(cat.star) !== s.star) out.push(`${s.id}: ★の有無が weeks.json と違います`);
      const w = catalog.weeks.find((w) => w.steps.some((x) => x.id === s.id));
      if (w.id !== s.week) out.push(`${s.id}: 週が weeks.json（第${w.id}週）と違います`);
    }
    // 正解がちょうど1つ
    s.check.forEach((q, i) => {
      const n = q.options.filter((o) => o.correct).length;
      if (n !== 1) out.push(`${s.id}: 確認問題${i + 1} の正解が ${n} 個です`);
    });
    s.decide.filter((d) => d.type === 'quiz').forEach((d) => {
      const n = d.options.filter((o) => o.correct).length;
      if (n !== 1) out.push(`${s.id}: 判断 ${d.id} の正解が ${n} 個です`);
    });
    // 参照する判断があるか、確率の和が1か
    const sum1 = (p) => Math.abs(p.reduce((a, b) => a + b, 0) - 1) < 1e-9;
    const bot = s.result.bot;
    if (bot) {
      const bd = s.decide.find((d) => d.id === bot.decide);
      if (!bd || bd.type !== 'choice') out.push(`${s.id}: bot の decide ${bot.decide} は choice の判断でなければなりません`);
      else if (bd.options.length !== bot.matrix.rows.length) out.push(`${s.id}: bot の表の行の数が選択肢の数と違います`);
      if (!sum1(bot.theory) || !sum1(bot.human)) out.push(`${s.id}: bot の確率の和が1ではありません`);
      if (bot.theory.length !== bot.matrix.cols.length || bot.human.length !== bot.matrix.cols.length) out.push(`${s.id}: bot の確率の数が列の数と違います`);
    }
    for (const r of s.result.reference ?? []) {
      const rd = s.decide.find((d) => d.id === r.decide);
      if (!rd) out.push(`${s.id}: reference の decide ${r.decide} がありません`);
      else if (rd.type !== 'choice') out.push(`${s.id}: reference は choice の判断にだけ付けます（${r.decide} は ${rd.type}）`);
      else if (rd.options.length !== r.labels.length) out.push(`${s.id}: reference のラベルの数が選択肢の数と違います`);
      if (!sum1(r.human) || (r.theory && !sum1(r.theory))) out.push(`${s.id}: reference の割合の和が1ではありません`);
      if (r.human.length !== r.labels.length) out.push(`${s.id}: reference の割合の数がラベルの数と違います`);
      if (!r.fictional && !r.source) out.push(`${s.id}: 架空でない参考の分布には source が必要です`);
    }
    if (s.star && !s.result.reference?.length && !s.result.bot) out.push(`${s.id}: ★ステップには reference か bot が必要です`);
    // 表の形
    const mats = [s.scene.matrix, s.result.matrix, bot?.matrix, ...s.decide.map((d) => d.matrix)].filter(Boolean);
    for (const m of mats) {
      if (m.cells.length !== m.rows.length || m.cells.some((r) => r.length !== m.cols.length)) out.push(`${s.id}: 表「${m.rowPlayer}×${m.colPlayer}」の大きさが合いません`);
    }
  }

  // 用語の先出し：命名の語が、前のステップの全文・自ステップの命名より前の段・108件の題名に出ていないか
  for (const s of sorted) {
    if (!s.name) continue;
    const term = s.name.term;
    if (texts(s, 'beforeName').includes(term)) out.push(`${s.id}: 用語「${term}」が命名より前に出ています`);
    for (const p of sorted.filter((p) => p.id < s.id)) {
      if (texts(p, 'all').includes(term)) out.push(`${s.id}: 用語「${term}」がステップ${p.id}に先に出ています`);
    }
    for (const t of titles) if (t.title.includes(term)) out.push(`${s.id}: 用語「${term}」が題名（${t.id} ${t.title}）に出ています`);
  }
  return out;
}
