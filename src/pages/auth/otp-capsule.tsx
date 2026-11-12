import { useCallback, useEffect, useRef, useState } from 'react';
import type { ClipboardEvent, CSSProperties, KeyboardEvent, PointerEvent } from 'react';

/**
 * Six-digit OTP capsule from the "OTP Input Verification" design handoff: a pill unfolds into six
 * cells, contracts while verifying, then shakes red on failure or turns into a green "verified" pill.
 * The design's GSAP timeline is reproduced with CSS transitions (styles/auth-scene.css, `.otp`).
 */
type Phase = 'idle' | 'input' | 'verifying' | 'error' | 'success';

export interface OtpCapsuleProps {
  /** Checks the code; resolve `true` when accepted, otherwise the message to show. */
  onVerify(code: string): Promise<true | string>;
  /** Called with the rejection message at the moment the capsule turns red. */
  onError(message: string): void;
  /** Runs when the capsule turns green. */
  onAccepted?(): void;
  /** Runs after the success pill has been shown. */
  onVerified(): void;
  /** Unfold into the six cells right after mounting. */
  autoOpen?: boolean;
  disabled?: boolean;
}

const MIN_VERIFYING_MS = 700, ERROR_MS = 680, SUCCESS_MS = 750;
const statusText: Record<Phase, string> = { idle: '', input: '', verifying: '正在验证', error: '验证码错误，请重新输入', success: '验证成功' };

export function OtpCapsule({ onVerify, onAccepted, onVerified, onError, autoOpen = true, disabled }: OtpCapsuleProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [code, setCode] = useState('');
  const [active, setActive] = useState(0);
  const [focused, setFocused] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const timers = useRef<number[]>([]);
  const alive = useRef(true);
  const handlers = useRef({ onVerify, onAccepted, onVerified, onError });
  handlers.current = { onVerify, onAccepted, onVerified, onError };

  const later = useCallback((callback: () => void, ms: number) => { timers.current.push(window.setTimeout(callback, ms)); }, []);
  useEffect(() => { alive.current = true; return () => { alive.current = false; timers.current.forEach(clearTimeout); }; }, []);

  const open = useCallback(() => {
    setPhase('input');
    later(() => input.current?.focus({ preventScroll: true }), 180);
  }, [later]);
  useEffect(() => { if (autoOpen) later(open, 320); }, [autoOpen, later, open]);

  const reset = () => {
    setCode(''); setActive(0); setPhase('idle');
    trigger.current?.focus({ preventScroll: true });
  };

  const submit = async (value: string) => {
    setPhase('verifying'); setFocused(false); input.current?.blur();
    const [result] = await Promise.all([
      handlers.current.onVerify(value).catch((cause: unknown) => cause instanceof Error ? cause.message : '验证码错误'),
      new Promise(resolve => setTimeout(resolve, MIN_VERIFYING_MS)),
    ]);
    if (!alive.current) return;
    if (result === true) {
      setPhase('success');
      handlers.current.onAccepted?.();
      later(() => handlers.current.onVerified(), SUCCESS_MS);
      return;
    }
    setPhase('error');
    handlers.current.onError(result);
    later(() => { setCode(''); setActive(0); open(); }, ERROR_MS);
  };

  const change = (raw: string) => {
    const next = raw.replace(/\D/g, '').slice(0, 6);
    setCode(next);
    setActive(Math.min(next.length, 5));
    if (next.length === 6) void submit(next);
  };

  const paste = (event: ClipboardEvent<HTMLInputElement>) => { event.preventDefault(); change(event.clipboardData.getData('text')); };
  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => { if (event.key === 'Escape') { event.preventDefault(); reset(); } };
  const pointerUp = (event: PointerEvent<HTMLInputElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.min(Math.floor((event.clientX - box.left) / (box.width / 6)), code.length, 5);
    event.currentTarget.setSelectionRange(index, Math.min(index + 1, code.length));
    setActive(index);
  };
  const select = () => { const at = input.current?.selectionStart; if (at != null) setActive(Math.min(at, 5)); };

  const editing = phase === 'input' && !disabled;
  const ringRadius = active === 0 ? '29px 17px 17px 29px' : active === 5 ? '17px 29px 29px 17px' : '17px';
  return <div className="otp" data-state={phase}>
    <div className="otp-scale">
      <div className="otp-shell">
        <div className="otp-fill" />
        <button ref={trigger} type="button" className="otp-label otp-idle" tabIndex={phase === 'idle' ? 0 : -1} disabled={disabled || phase !== 'idle'} onClick={open} aria-label="输入 6 位验证码">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>
          <span>输入验证码</span>
        </button>
        <div className="otp-cells" role="group" aria-label="6 位验证码">
          {Array.from({ length: 6 }, (_, index) => <div className="otp-cell" key={index} style={{ '--i': index } as CSSProperties} aria-hidden="true">
            {code[index] && <span className="otp-number" key={`${index}${code[index]}`}>{code[index]}</span>}
          </div>)}
          <div className="otp-focus" style={{ transform: `translateX(${active * 61}px)`, borderRadius: ringRadius }} aria-hidden="true">
            <span className="otp-caret" style={{ visibility: focused && editing && !code[active] ? 'visible' : 'hidden' }} />
          </div>
          <input ref={input} className="otp-native" type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" maxLength={6}
            aria-label="6 位验证码" aria-invalid={phase === 'error'} readOnly={!editing} tabIndex={editing ? 0 : -1} value={code}
            onChange={event => change(event.target.value)} onPaste={paste} onKeyDown={keyDown} onPointerUp={pointerUp} onSelect={select}
            onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} />
        </div>
        <div className="otp-label otp-verifying" aria-hidden="true">
          <svg className="otp-spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
          <span>验证中</span>
        </div>
        <div className="otp-label otp-success" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l4 4L19 6" /></svg>
          <span>已验证</span>
        </div>
      </div>
    </div>
    <span className="otp-sr-only" role="status" aria-live="polite">{statusText[phase]}</span>
  </div>;
}
