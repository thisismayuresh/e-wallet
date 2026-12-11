import clsx from 'clsx';

interface SkeletonProps {
  className?: string;
  height?: number | string;
  width?: number | string;
}

export function Skeleton({ className, height, width }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={clsx('skeleton', className)}
      style={{ height, width }}
    />
  );
}
