import { Link } from 'react-router-dom';
import type { Week } from '../content/types';
import { availableIds } from '../content/loader';
import type { Progress } from '../store/progress';

/** 1つの週の8ステップを、完了状況つきで並べる。★ステップは角を丸めた四角 */
export default function WeekMap({ week, progress, current }: { week: Week; progress: Progress; current?: string }) {
  return (
    <ol className="part-map" aria-label={`第${week.id}週のステップ`}>
      {week.steps.map((s, i) => {
        const done = progress.steps[s.id]?.done;
        const ready = availableIds.has(s.id);
        const cls = ['pm-step', done && 'is-done', !ready && 'is-pending', s.id === current && 'is-current', s.star && 'is-capstone'].filter(Boolean).join(' ');
        const label = `${Number(s.id)}. ${s.title}${s.star ? '（★ゼミで対戦）' : ''}${done ? '（完了）' : ready ? '' : '（準備中）'}`;
        return (
          <li key={s.id} className={cls}>
            {ready ? (
              <Link to={`/step/${s.id}`} title={label} aria-label={label} aria-current={s.id === current ? 'step' : undefined}>{i + 1}</Link>
            ) : (
              <span title={label} aria-label={label}>{i + 1}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
