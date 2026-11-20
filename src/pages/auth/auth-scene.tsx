import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { mountAsciiSharks } from '../../vendor/ascii-sharks/AsciiSharksEngine.js';
import { ClaudeParticles } from './claude-particles.tsx';
import type { SparkMood } from './claude-particles.tsx';
import { ClaudeMark } from './claude-mark.tsx';

type SplashTarget = Element | { x: number; y: number } | null | undefined;
const SplashContext = createContext<(target: SplashTarget) => void>(() => {});

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function useDarkTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => setDark(root.classList.contains('dark')));
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  return dark;
}

/** Full-viewport ASCII shark ocean. Fish react to the pointer wherever the page leaves the water uncovered. */
function AuthOcean({ onReady }: { onReady(splash: (x: number, y: number) => void): void }) {
  const host = useRef<HTMLDivElement>(null);
  const ocean = useRef<ReturnType<typeof mountAsciiSharks> | null>(null);
  const dark = useDarkTheme();
  useEffect(() => {
    // The engine is decorative and large; the login card renders first and the ocean fades in once it loads.
    let instance: ReturnType<typeof mountAsciiSharks> | null = null, alive = true;
    const resize = () => instance?.update({ height: window.innerHeight });
    void import('../../vendor/ascii-sharks/AsciiSharksEngine.js').then(({ mountAsciiSharks }) => {
      if (!alive || !host.current) return;
      instance = mountAsciiSharks(host.current, { theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light', showComposer: false, height: window.innerHeight });
      ocean.current = instance;
      onReady((x, y) => instance?.splashAt(x, y));
      window.addEventListener('resize', resize);
    }).catch(() => undefined);
    return () => { alive = false; window.removeEventListener('resize', resize); instance?.destroy(); ocean.current = null; };
  }, [onReady]);
  useEffect(() => { ocean.current?.update({ theme: dark ? 'dark' : 'light' }); }, [dark]);
  return <div ref={host} className="auth-ocean fixed inset-0 z-0 overflow-hidden bg-[var(--canvas)]" aria-hidden="true" />;
}

function BrandMark({ name }: { name: ReactNode }) {
  return <div className="pointer-events-auto inline-flex items-center gap-2.5 h-10 pl-1.5 pr-3.5 rounded-full bg-[var(--auth-glass)] backdrop-blur-md border border-[var(--rule)] shadow-[var(--shadow-xs)]">
    <ClaudeMark size={28} className="text-[var(--accent)]" />
    <span className="text-[14px] font-semibold tracking-tight text-[var(--ink)]">{name}</span>
  </div>;
}

/** Shared login backdrop: ocean, brand in the top-left, optional actions in the top-right, centred content. */
export function AuthScene({ brand, actions, footer, children }: { brand: ReactNode; actions?: ReactNode; footer?: ReactNode; children: ReactNode }) {
  const splashRef = useRef<((x: number, y: number) => void) | null>(null);
  const ready = useCallback((splash: (x: number, y: number) => void) => { splashRef.current = splash; }, []);
  const splash = useCallback((target: SplashTarget) => {
    if (!target || !splashRef.current) return;
    if (target instanceof Element) {
      const box = target.getBoundingClientRect();
      splashRef.current(box.left + box.width / 2, box.top + box.height / 2);
    } else splashRef.current(target.x, target.y);
  }, []);
  return <SplashContext.Provider value={splash}>
    <div className="auth-motion relative min-h-screen overflow-x-hidden">
      <AuthOcean onReady={ready} />
      <div className="relative z-10 min-h-screen flex flex-col pointer-events-none">
        <header className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
          <BrandMark name={brand} />
          {actions && <div className="pointer-events-auto flex items-center gap-1 h-10 px-1.5 rounded-full bg-[var(--auth-glass)] backdrop-blur-md border border-[var(--rule)] shadow-[var(--shadow-xs)]">{actions}</div>}
        </header>
        <main className="flex-1 flex items-center justify-center px-4 pt-36 pb-10 sm:px-6">{children}</main>
        {footer && <footer className="pb-5 text-center text-[12.5px] text-[var(--ink-3)]"><span className="px-3 py-1 rounded-full bg-[var(--auth-glass)] backdrop-blur-md">{footer}</span></footer>}
      </div>
    </div>
  </SplashContext.Provider>;
}

/** Class for the small pill buttons in the scene's top-right action group. */
export const authActionClass = "inline-flex items-center gap-1.5 h-7 px-3 rounded-full whitespace-nowrap text-[13px] font-medium text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--muted)] transition-colors";

interface FocusState { kind: 'none' | 'text' | 'secret'; look: number }

/**
 * Glass login card under the particle Claude mark. The mark leans toward the caret, draws in for
 * password fields, spins while `busy`, scatters red when `error` changes and bursts when
 * `celebrateKey` moves to a new non-empty value. Buttons marked `data-splash` splash the ocean.
 */
export function AuthCard({ error, busy, celebrateKey, shakeOnError = true, children }: { error?: string; busy?: boolean; celebrateKey?: string; shakeOnError?: boolean; children: ReactNode }) {
  const card = useRef<HTMLDivElement>(null);
  const splash = useContext(SplashContext);
  const [focus, setFocus] = useState<FocusState>({ kind: 'none', look: 0 });
  const [flash, setFlash] = useState<'error' | 'happy' | null>(null);
  const flashTimer = useRef<number>(0);
  const celebrated = useRef(celebrateKey ?? '');

  const track = useCallback(() => {
    const element = document.activeElement;
    const box = card.current?.getBoundingClientRect();
    if (!box || !(element instanceof HTMLInputElement) || !card.current?.contains(element)) { setFocus({ kind: 'none', look: 0 }); return; }
    if (element.type === 'password') { setFocus({ kind: 'secret', look: 0 }); return; }
    const field = element.getBoundingClientRect();
    let caret = element.value.length;
    try { caret = element.selectionStart ?? caret; } catch { /* email inputs have no selection API */ }
    const x = Math.min(field.right - 12, field.left + 14 + caret * 7.6);
    setFocus({ kind: 'text', look: Math.max(-1, Math.min(1, (x - (box.left + box.width / 2)) / (box.width / 2))) });
  }, []);
  const trackSoon = useCallback(() => { requestAnimationFrame(track); }, [track]);

  const flashMood = useCallback((mood: 'error' | 'happy', ms: number) => {
    window.clearTimeout(flashTimer.current);
    setFlash(mood);
    flashTimer.current = window.setTimeout(() => setFlash(null), ms);
  }, []);
  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  useEffect(() => {
    if (!error) return;
    flashMood('error', 1300);
    splash(card.current);
    if (shakeOnError && !reducedMotion()) card.current?.animate([
      { transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(7px)' },
      { transform: 'translateX(-4px)' }, { transform: 'translateX(2px)' }, { transform: 'translateX(0)' },
    ], { duration: 420, easing: 'ease-out' });
  }, [error, flashMood, splash, shakeOnError]);

  useEffect(() => {
    const key = celebrateKey ?? '';
    if (key === celebrated.current) return;
    celebrated.current = key;
    if (!key) return;
    flashMood('happy', 1100);
    splash(card.current);
  }, [celebrateKey, flashMood, splash]);

  const mood: SparkMood = flash ?? (busy ? 'busy' : focus.kind === 'secret' ? 'shy' : focus.kind === 'text' ? 'watch' : 'idle');
  return <div className="pointer-events-auto relative w-full max-w-[400px]">
    <div className="auth-haze absolute -inset-x-24 -inset-y-20 -z-10 pointer-events-none" aria-hidden="true" />
    <div className="absolute left-1/2 bottom-[calc(100%-20px)] -translate-x-1/2 pointer-events-none"><ClaudeParticles mood={mood} look={focus.look} /></div>
    <div ref={card} className="auth-card relative rounded-[24px] border border-[var(--rule)] shadow-[0_24px_60px_-24px_rgb(20_18_50_/_.28),var(--shadow-sm)] px-6 pt-9 pb-7 sm:px-9 sm:pt-10 sm:pb-8"
      onFocus={trackSoon} onBlur={trackSoon} onInput={trackSoon} onKeyUp={trackSoon} onClick={trackSoon}
      onClickCapture={event => {
        const button = (event.target as Element).closest('[data-splash]');
        if (button && !(button as HTMLButtonElement).disabled) splash(button);
      }}>
      {children}
    </div>
  </div>;
}

/** Three bouncing bubbles used in place of a spinner while a request is in flight. */
export function AuthBubbles({ label }: { label: ReactNode }) {
  return <span className="flex items-center justify-center gap-2.5"><span className="auth-bubbles inline-flex items-center gap-1"><i /><i /><i /></span>{label}</span>;
}

/** Label with an arrow that swims forward on hover. */
export function AuthGo({ label }: { label: ReactNode }) {
  return <span className="inline-flex items-center justify-center gap-1.5">{label}<svg className="auth-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>;
}

export const authPrimaryButtonClass = "group w-full h-11 rounded-[12px] bg-[var(--primary)] text-[var(--primary-foreground)] text-[14px] font-semibold shadow-[var(--shadow-sm)] transition-[transform,filter,opacity] duration-150 ease-out hover:brightness-110 hover:-translate-y-px active:translate-y-0 active:scale-[.97] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:brightness-100";
export const authInputClass = "w-full h-11 px-3.5 border border-[var(--input)] rounded-[12px] text-[14px] text-[var(--ink)] outline-none bg-[var(--surface)] shadow-[var(--shadow-xs)] transition-[border-color,box-shadow,transform] hover:border-[var(--ink-3)] focus:border-[var(--accent)] focus:shadow-[0_0_0_4px_var(--accent-ring)] placeholder:text-[var(--ink-3)]";
export const authErrorClass = "flex items-center gap-2 text-[13.5px] text-[var(--err)] px-3 py-2.5 bg-[var(--err-weak)] rounded-[12px] border border-[color-mix(in_oklab,var(--err)_18%,transparent)]";
