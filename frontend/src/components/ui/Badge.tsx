import type { ReactNode } from 'react';
import clsx from 'clsx';

type BadgeTone =
  | 'success'
  | 'warning'
  | 'danger'
  | 'neutral'
  | 'info'
  | 'brand';

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  withDot?: boolean;
}

export function Badge({
  children,
  tone = 'neutral',
  withDot = false,
}: BadgeProps) {
  return (
    <span className={clsx('badge', `badge--${tone}`)}>
      {withDot && <span aria-hidden="true" className="badge__dot" />}
      {children}
    </span>
  );
}
