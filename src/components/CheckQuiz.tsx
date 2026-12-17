import type { Step } from '../content/types';
import { QuizInput } from './DecideItem';
import Markdown from './Markdown';

/** 確認問題。全問正解でステップ完了 */
export default function CheckQuiz({ step, saved, onResult }: { step: Step; saved: Record<string, { ok: boolean }>; onResult: (i: number, ok: boolean) => void }) {
  return (
    <div>
      {step.check.map((q, i) => (
        <div key={i} className={`exercise ${saved[String(i)]?.ok ? 'is-passed' : ''}`}>
          <div className="exercise-head">
            <h3>確認 {i + 1}</h3>
            {saved[String(i)]?.ok && <span className="done-mark">✓ 正解済み</span>}
          </div>
          <div className="check-q"><Markdown source={q.question} /></div>
          <QuizInput options={q.options} saved={undefined} onSave={(v) => onResult(i, v.ok)} />
        </div>
      ))}
    </div>
  );
}
