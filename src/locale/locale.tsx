import { createContext, useCallback, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { messages } from './messages.ts';

export type Locale = 'zh' | 'en';
export type Translate = (key: string, ...values: unknown[]) => string;
export interface LocaleState { locale: Locale; setLocale(locale: Locale): void; t: Translate }

const LocaleContext = createContext<LocaleState | null>(null);

export function initialLocale(): Locale {
  const stored = localStorage.getItem('locale');
  return stored === 'zh' || stored === 'en' ? stored : navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

export function LocaleProvider({ children }: { children?: ReactNode }) {
  const [locale, updateLocale] = useState(initialLocale);
  const setLocale = useCallback((next: Locale) => {
    localStorage.setItem('locale', next);
    updateLocale(next);
  }, []);
  const t = useCallback((key: string, ...values: unknown[]) => {
    let text = messages[locale][key] ?? messages.en[key] ?? key;
    values.forEach((value, index) => { text = text.replace(`{${index}}`, String(value)); });
    return text;
  }, [locale]);
  return <LocaleContext.Provider value={{ locale, setLocale, t }}>{children}</LocaleContext.Provider>;
}

export function useLocale() { return useContext(LocaleContext); }
export function useTranslation() { return useContext(LocaleContext)!.t; }

export function LocaleToggle({ className }: { className?: string | null }) {
  const { locale, setLocale } = useLocale()!;
  return <button onClick={() => setLocale(locale === 'zh' ? 'en' : 'zh')} className={className ?? 'text-[13px] text-[var(--color-gray-3)] hover:text-[var(--color-gray-1)] transition-colors'} title={locale === 'zh' ? 'Switch to English' : '切换到中文'}>{locale === 'zh' ? 'EN' : '中文'}</button>;
}
