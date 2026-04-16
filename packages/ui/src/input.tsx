import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from './cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      className={cn(
        'flex h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)]',
        'bg-[var(--color-bg-surface)] px-4 py-3 text-[15px] text-[var(--color-text-primary)]',
        'placeholder:text-[var(--color-text-tertiary)]',
        'focus-visible:border-[var(--color-border-focus)] focus-visible:outline-none',
        'disabled:bg-[var(--color-bg-disabled)] disabled:text-[var(--color-text-tertiary)]',
        'transition-colors duration-[var(--duration-fast)]',
        className,
      )}
      {...props}
    />
  );
});
