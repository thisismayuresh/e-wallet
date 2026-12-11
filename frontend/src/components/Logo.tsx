import clsx from 'clsx';

interface LogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
}

export function Logo({ variant = 'dark', compact = false }: LogoProps) {
  return (
    <span
      className={clsx('logo', `logo--${variant}`, {
        'logo--compact': compact,
      })}
    >
      <span className="logo__mark" aria-hidden="true">
        <svg viewBox="0 0 36 36" role="presentation">
          <path
            d="M9 24.5V11.5C9 10.7 9.7 10 10.5 10H18C22.4 10 25 12.6 25 16.2C25 19.9 22.3 22.4 17.9 22.4H14V24.5C14 25.3 13.3 26 12.5 26C11.7 26 11 25.3 11 24.5Z"
            fill="currentColor"
            opacity="0.95"
          />
          <circle
            cx="25.5"
            cy="10.5"
            r="3.5"
            fill="currentColor"
            opacity="0.45"
          />
        </svg>
      </span>
      {!compact && <span className="logo__wordmark">e-wallet</span>}
    </span>
  );
}
