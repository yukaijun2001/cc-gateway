import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef, MouseEventHandler, ReactNode } from 'react';

export interface ConsoleButtonProps extends Omit<ComponentPropsWithoutRef<'button'>, 'className'> {
  variant?: string;
  size?: string;
  className?: string | null;
}
export const ConsoleButton = forwardRef<HTMLButtonElement, ConsoleButtonProps>(function ConsoleButton({ variant = 'default', size = 'md', className = '', ...props }, ref) {
  const base = 'inline-flex items-center gap-1.5 font-mono font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed border';
  const dimensions = size === 'sm' ? 'text-[11px] px-2 py-1' : 'text-[12px] px-3 py-1.5';
  const variants: Record<string, string> = {
    default: 'bg-[var(--surface)] border-[var(--rule)] text-[var(--ink)] hover:bg-[var(--rule-2)]',
    primary: 'bg-[var(--ink)] border-[var(--ink)] text-[var(--bg)] hover:opacity-90',
    ghost: 'bg-transparent border-transparent text-[var(--ink-2)] hover:bg-[var(--rule-2)]',
    danger: 'bg-[var(--surface)] border-[var(--err)] text-[var(--err)] hover:bg-[var(--err-weak)]',
  };
  return <button ref={ref} data-icon-contrast={variant === 'primary' ? 'inverse' : undefined} className={`${base} ${dimensions} ${variants[variant]} ${className}`} {...props} />;
});

export interface ChoiceInputProps extends Omit<ComponentPropsWithoutRef<'input'>, 'className' | 'onClick'> {
  label?: ReactNode;
  className?: string | null;
  onClick?: MouseEventHandler<HTMLLabelElement>;
}
export const ConsoleCheckbox = forwardRef<HTMLInputElement, ChoiceInputProps>(function ConsoleCheckbox({ label, className = '', onClick, ...props }, ref) {
  return <label className={`inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--ink-2)] cursor-pointer select-none ${className}`} onClick={onClick}>
    <span className="relative">
      <input ref={ref} type="checkbox" className="peer sr-only" {...props} />
      <span className="block w-[14px] h-[14px] border rounded-[2px] border-[var(--rule)] bg-[var(--surface)] peer-checked:bg-[var(--ink)] peer-checked:border-[var(--ink)] transition-all" />
      <span className="absolute top-[2px] left-[4px] w-[4px] h-[7px] border-[1.5px] border-t-0 border-l-0 border-[var(--bg)] rotate-[40deg] hidden peer-checked:block" />
    </span>
    {label}
  </label>;
});
export const ConsoleRadio = forwardRef<HTMLInputElement, ChoiceInputProps>(function ConsoleRadio({ label, className = '', onClick, ...props }, ref) {
  return <label className={`inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--ink-2)] cursor-pointer select-none ${className}`} onClick={onClick}>
    <span className="relative">
      <input ref={ref} type="radio" className="peer sr-only" {...props} />
      <span className="block w-[14px] h-[14px] border border-[var(--rule)] rounded-full bg-[var(--surface)] peer-checked:border-[var(--ink)] transition-all" />
      <span className="absolute top-[4px] left-[4px] w-[6px] h-[6px] bg-[var(--ink)] rounded-full hidden peer-checked:block" />
    </span>
    {label}
  </label>;
});
export interface ToggleInputProps extends Omit<ComponentPropsWithoutRef<'input'>, 'className'> { label?: ReactNode; className?: string | null }
export const ConsoleToggle = forwardRef<HTMLInputElement, ToggleInputProps>(function ConsoleToggle({ label, className = '', ...props }, ref) {
  return <label className={`inline-flex items-center gap-2 text-[11px] font-mono text-[var(--ink-2)] cursor-pointer ${className}`}>
    <span className="relative inline-block">
      <input ref={ref} type="checkbox" className="peer sr-only" {...props} />
      <span className="block w-7 h-4 rounded-full bg-[var(--rule)] peer-checked:bg-[var(--ink)] transition-colors" />
      <span className="absolute top-[1px] left-[1px] w-[14px] h-[14px] rounded-full bg-[var(--bg)] shadow-[var(--shadow-elev)] peer-checked:translate-x-3 transition-transform" />
    </span>
    {label}
  </label>;
});
