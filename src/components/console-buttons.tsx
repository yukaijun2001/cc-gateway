import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef, MouseEventHandler, ReactNode } from 'react';

export interface ConsoleButtonProps extends Omit<ComponentPropsWithoutRef<'button'>, 'className'> {
  variant?: string;
  size?: string;
  className?: string | null;
}
export const ConsoleButton = forwardRef<HTMLButtonElement, ConsoleButtonProps>(function ConsoleButton({ variant = 'default', size = 'md', className = '', ...props }, ref) {
  const base = 'inline-flex items-center justify-center gap-1.5 font-medium whitespace-nowrap border shadow-[var(--shadow-elev)] transition-[background-color,border-color,box-shadow] focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_color-mix(in_oklch,var(--foreground)_12%,transparent)] disabled:opacity-50 disabled:cursor-not-allowed';
  const dimensions = size === 'sm' ? 'h-[30px] px-2.5 text-[12px] rounded-[9px]' : 'h-9 px-3.5 text-[13px] rounded-[10px]';
  const variants: Record<string, string> = {
    default: 'bg-[var(--card)] border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--secondary)] hover:border-[var(--ring)]',
    primary: 'bg-[var(--primary)] border-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90',
    ghost: 'bg-transparent border-transparent text-[var(--muted-foreground)] shadow-none hover:bg-[var(--secondary)] hover:text-[var(--foreground)]',
    danger: 'bg-[var(--card)] border-[color-mix(in_oklch,var(--destructive)_40%,var(--border))] text-[var(--destructive)] hover:bg-[color-mix(in_oklch,var(--destructive)_8%,var(--card))]',
  };
  return <button ref={ref} data-icon-contrast={variant === 'primary' ? 'inverse' : undefined} className={`${base} ${dimensions} ${variants[variant] ?? variants.default} ${className ?? ''}`} {...props} />;
});

export interface ChoiceInputProps extends Omit<ComponentPropsWithoutRef<'input'>, 'className' | 'onClick'> {
  label?: ReactNode;
  className?: string | null;
  onClick?: MouseEventHandler<HTMLLabelElement>;
}
export const ConsoleCheckbox = forwardRef<HTMLInputElement, ChoiceInputProps>(function ConsoleCheckbox({ label, className = '', onClick, ...props }, ref) {
  return <label className={`cg-check ${className ?? ''}`} onClick={onClick}>
    <span className="relative">
      <input ref={ref} type="checkbox" className="peer sr-only" {...props} />
      <span className="cg-check-box peer-checked:bg-[var(--ink)] peer-checked:border-[var(--ink)]" />
      <span className="absolute top-[2px] left-[4px] w-[4px] h-[7px] border-[1.5px] border-t-0 border-l-0 border-[var(--bg)] rotate-[40deg] hidden peer-checked:block" />
    </span>
    {label}
  </label>;
});
export const ConsoleRadio = forwardRef<HTMLInputElement, ChoiceInputProps>(function ConsoleRadio({ label, className = '', onClick, ...props }, ref) {
  return <label className={`cg-check ${className ?? ''}`} onClick={onClick}>
    <span className="relative">
      <input ref={ref} type="radio" className="peer sr-only" {...props} />
      <span className="block w-[16px] h-[16px] border border-[var(--input)] rounded-full bg-[var(--card)] peer-checked:border-[var(--ink)] transition-all" />
      <span className="absolute top-[4px] left-[4px] w-[6px] h-[6px] bg-[var(--ink)] rounded-full hidden peer-checked:block" />
    </span>
    {label}
  </label>;
});
export interface ToggleInputProps extends Omit<ComponentPropsWithoutRef<'input'>, 'className'> { label?: ReactNode; className?: string | null }
export const ConsoleToggle = forwardRef<HTMLInputElement, ToggleInputProps>(function ConsoleToggle({ label, className = '', ...props }, ref) {
  return <label className={`cg-check ${className ?? ''}`}>
    <span className="relative inline-block">
      <input ref={ref} type="checkbox" className="peer sr-only" {...props} />
      <span className="cg-switch peer-checked:bg-[var(--ink)]" />
      <span className="cg-switch-knob peer-checked:translate-x-[14px]" />
    </span>
    {label}
  </label>;
});
