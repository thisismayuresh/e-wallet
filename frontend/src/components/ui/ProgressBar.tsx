import clsx from 'clsx';

interface ProgressBarProps {
  value: number;
  tone?: 'brand' | 'warning' | 'danger';
  label?: string;
}

export function ProgressBar({
  value,
  tone = 'brand',
  label,
}: ProgressBarProps) {
  const cappedValue = Math.min(Math.max(value, 0), 100);

  return (
    <div
      className={clsx('progress', `progress--${tone}`)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(cappedValue)}
      aria-label={label ?? 'Progress'}
    >
      <span className="progress__fill" style={{ width: `${cappedValue}%` }} />
    </div>
  );
}
