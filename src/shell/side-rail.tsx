import {useCallback, useEffect, useState} from 'react';
import type {FocusEvent, PointerEvent} from 'react';

/*
 * Collapsible desktop sidebar: 248px ↔ 72px icon rail. The choice is remembered in
 * localStorage; without one, medium screens (< 1024px) start collapsed. Mobile keeps the
 * drawer, so `collapsed` is only ever true at the md breakpoint and up.
 */

const STORAGE_KEY = 'cc.sidebarCollapsed';
const DESKTOP = '(min-width: 768px)';

function storedPreference() {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'true' ? true : value === 'false' ? false : null;
}

export function useSidebarCollapse() {
    const [preference, setPreference] = useState<boolean | null>(storedPreference);
    const [desktop, setDesktop] = useState(() => window.matchMedia(DESKTOP).matches);
    const [medium, setMedium] = useState(() => window.innerWidth < 1024);
    useEffect(() => {
        const media = window.matchMedia(DESKTOP);
        const sync = () => { setDesktop(media.matches); setMedium(window.innerWidth < 1024); };
        media.addEventListener('change', sync);
        window.addEventListener('resize', sync);
        return () => { media.removeEventListener('change', sync); window.removeEventListener('resize', sync); };
    }, []);
    const collapsed = desktop && (preference ?? medium);
    const toggle = useCallback(() => {
        const next = !collapsed;
        localStorage.setItem(STORAGE_KEY, String(next));
        setPreference(next);
    }, [collapsed]);
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (!desktop || !(event.metaKey || event.ctrlKey) || event.altKey || event.key !== '\\') return;
            event.preventDefault();
            toggle();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [desktop, toggle]);
    return {collapsed, toggle};
}

interface Tip { label: string; top: number; height: number }

/** One shared label bubble to the right of the collapsed rail. */
export function useRailTip(enabled: boolean) {
    const [tip, setTip] = useState<Tip | null>(null);
    useEffect(() => { if (!enabled) setTip(null); }, [enabled]);
    const show = (label: string) => (event: PointerEvent<HTMLElement> | FocusEvent<HTMLElement>) => {
        if (!enabled || ('pointerType' in event && event.pointerType === 'touch')) return;
        const rect = event.currentTarget.getBoundingClientRect();
        setTip({label, top: rect.top, height: rect.height});
    };
    const hide = () => setTip(null);
    const bind = (label: string) => enabled
        ? {onPointerEnter: show(label), onPointerLeave: hide, onFocus: show(label), onBlur: hide}
        : {};
    // Single-line labels centre on the entry; multi-line ones hang from its top so they never leave the viewport.
    const multiline = tip?.label.includes('\n') ?? false;
    const node = tip && <div role="tooltip" className={`fixed left-[80px] z-50 ${multiline ? "" : "-translate-y-1/2"} max-w-[260px] px-2.5 py-1.5 rounded-[8px] bg-[var(--foreground)] text-[var(--background)] text-[12.5px] font-medium leading-snug shadow-[var(--shadow-md)] pointer-events-none whitespace-pre-line`} style={{top: multiline ? tip.top : tip.top + tip.height / 2}}>{tip.label}</div>;
    return {bind, node, hide};
}
