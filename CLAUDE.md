# gt108 — 読み合いの108ステップ（ゲーム理論）
- 教材の方針は「ゲーム理論108ステップ Web教材 設計書.md」、第1段階の作りは docs/20261217gt108第1段階設計.html と docs/20261217gt108第1段階実装計画.html に従う
- 教材は content/steps/<3桁番号>.json。スキーマは schema/step.schema.json、目次は content/weeks.json
- 用語は「命名」の段より前に出さない。`npm run validate` が先出しを検査する
- 表の数値を本文で説明したら、tests/unit/steps-math.test.ts に検算を足す
- 参考の分布は「ゼミ全員の結果ではありません」と表示する。架空の値は fictional: true にする
- 画面のデザイン（色・書体・部品）は DESIGN.md に従う。da108（R108）と同じトークンを使う
- 個人情報（学生番号・氏名）は保存しない。リポジトリは公開する前提で書く
