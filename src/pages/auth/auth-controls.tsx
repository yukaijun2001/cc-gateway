import { useRef } from 'react';
import type { ChangeEvent, ClipboardEvent, KeyboardEvent } from 'react';

export function AuthProgress({ current }: { current: string }) {
  const steps = ['email', 'verify', 'username'];
  const currentIndex = steps.indexOf(current);
  return <div className="flex items-center gap-1.5 mb-8">{steps.map((step, index) => (
    <div key={step} className="h-[3px] rounded-full transition-all duration-500" style={{ width: index <= currentIndex ? 32 : 16, background: index <= currentIndex ? 'var(--primary)' : 'var(--color-gray-5)', opacity: index <= currentIndex ? 1 : .5 }} />
  ))}</div>;
}

export interface VerificationCodeInputProps {
  value: string;
  onChange(value: string): void;
  onComplete(): void;
  disabled?: boolean;
}

export function VerificationCodeInput({ value, onChange, onComplete, disabled }: VerificationCodeInputProps) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const characters = value.padEnd(6, '').slice(0, 6).split('');
  const keyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      event.preventDefault();
      if (characters[index] && characters[index] !== '') {
        const next = [...characters];
        next[index] = '';
        onChange(next.join(''));
      } else if (index > 0) {
        const next = [...characters];
        next[index - 1] = '';
        onChange(next.join(''));
        inputs.current[index - 1]?.focus();
      }
    } else if (event.key === 'Enter' && value.replace(/\s/g, '').length === 6) {
      onComplete();
    } else if (event.key === 'ArrowLeft' && index > 0) {
      inputs.current[index - 1]?.focus();
    } else if (event.key === 'ArrowRight' && index < 5) {
      inputs.current[index + 1]?.focus();
    }
  };
  const change = (index: number, event: ChangeEvent<HTMLInputElement>) => {
    const digit = event.target.value.replace(/\D/g, '').slice(-1);
    if (!digit) return;
    const next = [...characters];
    next[index] = digit;
    const updated = next.join('');
    onChange(updated);
    if (index < 5) inputs.current[index + 1]?.focus();
    if (updated.replace(/\s/g, '').length === 6) setTimeout(onComplete, 50);
  };
  const paste = (event: ClipboardEvent<HTMLDivElement>) => {
    event.preventDefault();
    const digits = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (digits.length > 0) {
      onChange(digits);
      inputs.current[Math.min(digits.length, 5)]?.focus();
      if (digits.length === 6) setTimeout(onComplete, 50);
    }
  };
  return <div className="flex gap-2 justify-center" onPaste={paste}>{[0, 1, 2, 3, 4, 5].map(index => (
    <input key={index} ref={input => { inputs.current[index] = input; }} type="text" inputMode="numeric" maxLength={1} disabled={disabled} value={characters[index]?.trim() || ''} onChange={event => change(index, event)} onKeyDown={event => keyDown(index, event)} onFocus={event => event.target.select()} className={`w-[46px] h-[54px] text-center text-[22px] font-semibold rounded-xl border-2 border-[var(--color-gray-5)] outline-none transition-all duration-200 bg-card
            focus:border-[var(--primary)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--primary)_20%,transparent)]
            disabled:opacity-40`} style={{ fontVariantNumeric: 'tabular-nums' }} />
  ))}</div>;
}

export function AuthEmailIcon() {
  return <div className="w-14 h-14 rounded-2xl bg-[var(--primary)]/10 flex items-center justify-center mb-5 mx-auto">
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="3" />
      <path d="m2 7 9.3 6.2a1.5 1.5 0 0 0 1.4 0L22 7" />
    </svg>
  </div>;
}

export function AuthLoadingDot() {
  return <span className="relative inline-flex h-2 w-2 mx-0.5">
    <span className="absolute inline-flex h-full w-full rounded-full bg-[var(--primary)] opacity-60" style={{ animation: 'ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite' }} />
    <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--primary)]" />
  </span>;
}
