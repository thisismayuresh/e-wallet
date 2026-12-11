import type { HTMLAttributes, ReactNode } from 'react';
import clsx from 'clsx';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padding?: 'compact' | 'default' | 'none';
}

export function Card({
  children,
  padding = 'default',
  className,
  ...divProps
}: CardProps) {
  return (
    <div
      {...divProps}
      className={clsx('card', `card--padding-${padding}`, className)}
    >
      {children}
    </div>
  );
}
