import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef, MouseEventHandler, ReactNode } from 'react';

export interface ConsoleButtonProps extends Omit<ComponentPropsWithoutRef<'button'>, 'className'> {
  variant?: string;
  size?: string;
  className?: string | null;
}
export const ConsoleButton = forwardRef<HTMLButtonElement, ConsoleButtonProps>(function ConsoleButton({ variant = 'default', size = 'md', className = '', ...props }, ref) {
  const base = 'inline-flex items-center justify-center gap-1.5 font-semibold whitespace-nowrap transition-[background-color,border-color,box-shadow,opacity] active:translate-y-px disabled:opacity-45 disabled:cursor-not-allowed disabled:active:translate-y-0 border';
  const dimensions = size === 'sm' ? 'text-[12.5px] h-8 px-3 rounded-[9px]' : 'text-[13.5px] h-9 px-3.5 rounded-[10px]';
  const variants: Record<string, string> = {
    default: 'bg-[var(--surface)] border-[var(--input)] text-[var(--ink)] shadow-[var(--shadow-xs)] hover:bg-[var(--muted)]',
    primary: 'bg-[var(--ink)] border-[var(--ink)] text-[var(--bg)] shadow-[var(--shadow-sm)] hover:opacity-90',
    accent: 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-foreground)] shadow-[var(--shadow-sm)] hover:bg-[var(--accent-hover)]',
    soft: 'bg-[var(--accent-weak)] border-transparent text-[var(--accent)] hover:brightness-95',
    ghost: 'bg-transparent border-transparent text-[var(--ink-2)] hover:bg-[var(--muted)] hover:text-[var(--ink)]',
    danger: 'bg-[var(--surface)] border-[color-mix(in_oklab,var(--err)_35%,transparent)] text-[var(--err)] hover:bg-[var(--err-weak)]',
  };
  return <button ref={ref} data-icon-contrast={variant === 'primary' ? 'inverse' : undefined} className={`${base} ${dimensions} ${variants[variant]} ${className}`} {...props} />;
});

export interface ChoiceInputProps extends Omit<ComponentPropsWithoutRef<'input'>, 'className' | 'onClick'> {
  label?: ReactNode;
  className?: string | null;
  onClick?: MouseEventHandler<HTMLLabelElement>;
}
export const ConsoleCheckbox = forwardRef<HTMLInputElement, ChoiceInputProps>(function ConsoleCheckbox({ label, className = '', onClick, ...props }, ref) {
  return <label className={`inline-flex items-center gap-2 text-[13.5px] text-[var(--ink)] cursor-pointer select-none ${className}`} onClick={onClick}>
    <span className="relative">
      <input ref={ref} type="checkbox" className="peer sr-only" {...props} />
      <span className="block w-[18px] h-[18px] border-[1.5px] rounded-[6px] border-[var(--input)] bg-[var(--surface)] peer-checked:bg-[var(--accent)] peer-checked:border-[var(--accent)] peer-focus-visible:shadow-[0_0_0_4px_var(--accent-ring)] peer-disabled:opacity-50 transition-all" />
      <span className="absolute top-[4px] left-[6.5px] w-[5px] h-[9px] border-2 border-t-0 border-l-0 border-white rotate-[40deg] hidden peer-checked:block" />
    </span>
    {label}
  </label>;
});
export const ConsoleRadio = forwardRef<HTMLInputElement, ChoiceInputProps>(function ConsoleRadio({ label, className = '', onClick, ...props }, ref) {
  return <label className={`inline-flex items-center gap-2 text-[13.5px] text-[var(--ink)] cursor-pointer select-none ${className}`} onClick={onClick}>
    <span className="relative">
      <input ref={ref} type="radio" className="peer sr-only" {...props} />
      <span className="block w-[18px] h-[18px] border-[1.5px] border-[var(--input)] rounded-full bg-[var(--surface)] peer-checked:border-[5px] peer-checked:border-[var(--accent)] peer-focus-visible:shadow-[0_0_0_4px_var(--accent-ring)] peer-disabled:opacity-50 transition-all" />
    </span>
    {label}
  </label>;
});
export interface ToggleInputProps extends Omit<ComponentPropsWithoutRef<'input'>, 'className'> { label?: ReactNode; className?: string | null }
export const ConsoleToggle = forwardRef<HTMLInputElement, ToggleInputProps>(function ConsoleToggle({ label, className = '', ...props }, ref) {
  return <label className={`inline-flex items-center gap-2.5 text-[13.5px] text-[var(--ink)] cursor-pointer ${className}`}>
    <span className="relative inline-block">
      <input ref={ref} type="checkbox" className="peer sr-only" {...props} />
      <span className="block w-[38px] h-[22px] rounded-full bg-[var(--input)] peer-checked:bg-[var(--accent)] peer-focus-visible:shadow-[0_0_0_4px_var(--accent-ring)] peer-disabled:opacity-50 transition-colors" />
      <span className="absolute top-[2px] left-[2px] w-[18px] h-[18px] rounded-full bg-white shadow-[0_1px_3px_#0003] peer-checked:translate-x-4 transition-transform" />
    </span>
    {label}
  </label>;
});
