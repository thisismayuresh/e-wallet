import type { InputHTMLAttributes, ReactNode } from 'react';
import { useId } from 'react';
import clsx from 'clsx';

interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  label?: string;
  hint?: string;
  error?: string;
  prefix?: ReactNode;
  suffix?: ReactNode;
}

export function Input({
  label,
  hint,
  error,
  prefix,
  suffix,
  id,
  className,
  ...inputProps
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  const hasMessage = Boolean(error || hint);

  return (
    <div className={clsx('field', className)}>
      {label && (
        <label className="field__label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <div
        className={clsx('input-shell', {
          'input-shell--error': Boolean(error),
          'input-shell--with-prefix': Boolean(prefix),
          'input-shell--with-suffix': Boolean(suffix),
        })}
      >
        {prefix && <span className="input-shell__affix">{prefix}</span>}
        <input
          {...inputProps}
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={hasMessage ? messageId : undefined}
          className="input-shell__input"
        />
        {suffix && <span className="input-shell__affix">{suffix}</span>}
      </div>
      {error ? (
        <p className="field__message field__message--error" id={messageId}>
          {error}
        </p>
      ) : hint ? (
        <p className="field__message" id={messageId}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
