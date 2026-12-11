import type { SelectHTMLAttributes } from 'react';
import { useId } from 'react';
import clsx from 'clsx';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options: SelectOption[];
}

export function Select({
  label,
  hint,
  error,
  options,
  id,
  className,
  ...selectProps
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const messageId = `${selectId}-message`;
  const hasMessage = Boolean(error || hint);

  return (
    <div className={clsx('field', className)}>
      {label && (
        <label className="field__label" htmlFor={selectId}>
          {label}
        </label>
      )}
      <div
        className={clsx('select-shell', {
          'select-shell--error': Boolean(error),
        })}
      >
        <select
          {...selectProps}
          id={selectId}
          aria-invalid={Boolean(error)}
          aria-describedby={hasMessage ? messageId : undefined}
          className="select-shell__select"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" className="select-shell__icon" />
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
