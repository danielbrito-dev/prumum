import { forwardRef, type LabelHTMLAttributes } from 'react';
import { cn } from './cn';

export const Label = forwardRef<HTMLLabelElement, LabelHTMLAttributes<HTMLLabelElement>>(
  function Label({ className, ...props }, ref) {
    return (
      <label
        ref={ref}
        className={cn(
          'text-sm font-medium leading-tight text-[var(--color-text-primary)]',
          className,
        )}
        {...props}
      />
    );
  },
);
