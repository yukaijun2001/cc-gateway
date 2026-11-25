import {useEffect, useId, useRef, useState} from 'react';
import type {CSSProperties, KeyboardEvent} from 'react';
import type {LucideIcon} from 'lucide-react';
import {Languages, LogOut, Monitor, Moon, Plus, Sun} from 'lucide-react';
import {useLocale} from '../locale/locale.tsx';
import {useTheme} from '../store/preserved-console.ts';

/*
 * Account menu in the top-right corner, built on the "SVG Metaball Menu" template (黑白菜单.md):
 * one SVG goo filter per instance (blur → alpha colour-matrix → flood → composite "in"), a trigger
 * disc that rotates its plus 45°, and action discs that slide out of it on a 550ms ease.
 * Adapted to the console: actions fan on a quarter arc (down → left) so they stay inside the
 * viewport, no autoplay, and the actions are the real account controls.
 */

const RADIUS = 96;        // distance of the action discs from the trigger centre
const TRIGGER_R = 20;     // 40px trigger
const ACTION_R = 18;      // 36px action buttons
const BOX = 140;          // half-size of the goo canvas around the trigger centre

interface Action { key: string; label: string; icon: LucideIcon; active?: boolean; run(): void }

export function AccountMenu({username, email, onLogout}: {username?: string | null; email?: string | null; onLogout(): void}) {
    const {theme, setTheme} = useTheme();
    const {locale, setLocale} = useLocale()!;
    const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const filterId = `cg-mb-goo-${uid}`;
    const menuId = `cg-mb-menu-${uid}`;
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const buttons = useRef<(HTMLButtonElement | null)[]>([]);

    const actions: Action[] = [
        {key: 'light', label: '明亮', icon: Sun, active: theme === 'light', run: () => setTheme('light')},
        {key: 'system', label: '跟随系统', icon: Monitor, active: theme === 'system', run: () => setTheme('system')},
        {key: 'dark', label: '暗色', icon: Moon, active: theme === 'dark', run: () => setTheme('dark')},
        {key: 'locale', label: locale === 'zh' ? 'Switch to English' : '切换到中文', icon: Languages, run: () => setLocale(locale === 'zh' ? 'en' : 'zh')},
        {key: 'logout', label: '退出', icon: LogOut, run: onLogout},
    ];
    const count = actions.length;
    // Quarter arc from straight down (90°) clockwise to the left (180°).
    const offsets = actions.map((_, i) => {
        const angle = (90 + i * 90 / (count - 1)) * Math.PI / 180;
        return {x: Math.round(Math.cos(angle) * RADIUS * 100) / 100, y: Math.round(Math.sin(angle) * RADIUS * 100) / 100};
    });

    const close = (refocus = false) => {
        setOpen(false);
        if (refocus) trigger.current?.focus();
    };

    useEffect(() => {
        if (!open) return;
        const outside = (event: PointerEvent) => {
            if (root.current && !event.composedPath().includes(root.current)) setOpen(false);
        };
        document.addEventListener('pointerdown', outside);
        return () => document.removeEventListener('pointerdown', outside);
    }, [open]);

    const focusAction = (index: number) => {
        buttons.current.forEach((button, i) => { if (button) button.tabIndex = i === index ? 0 : -1; });
        buttons.current[index]?.focus();
    };
    const openAndFocus = (index: number) => {
        setOpen(true);
        // Actions are inert until the state commits; focus on the next frame.
        requestAnimationFrame(() => focusAction(index));
    };

    const onTriggerKey = (event: KeyboardEvent<HTMLButtonElement>) => {
        if (['ArrowDown', 'ArrowRight'].includes(event.key)) { event.preventDefault(); openAndFocus(0); }
        else if (['ArrowUp', 'ArrowLeft'].includes(event.key)) { event.preventDefault(); openAndFocus(count - 1); }
        else if (event.key === 'Escape' && open) { event.preventDefault(); close(true); }
    };
    const onActionKey = (index: number) => (event: KeyboardEvent<HTMLButtonElement>) => {
        let next = index;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % count;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index + count - 1) % count;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = count - 1;
        else if (event.key === 'Escape') { event.preventDefault(); close(true); return; }
        else return;
        event.preventDefault();
        focusAction(next);
    };

    return <div ref={root} className="cg-mb" data-open={open} onBlur={event => {
        if (open && !root.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
    }}>
        <svg className="cg-mb-goo" width={BOX * 2} height={BOX * 2} viewBox={`${-BOX} ${-BOX} ${BOX * 2} ${BOX * 2}`} aria-hidden="true" focusable="false">
            <defs>
                <filter id={filterId} filterUnits="userSpaceOnUse" x={-BOX} y={-BOX} width={BOX * 2} height={BOX * 2} colorInterpolationFilters="sRGB">
                    <feGaussianBlur in="SourceAlpha" stdDeviation="6" result="blur" />
                    <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 28 -11" result="goo" />
                    <feFlood className="cg-mb-flood" result="fill" />
                    <feComposite in="fill" in2="goo" operator="in" />
                </filter>
            </defs>
            <g filter={`url(#${filterId})`}>
                <circle r={TRIGGER_R} />
                {offsets.map((o, i) => <circle className="cg-mb-move" r={ACTION_R} key={actions[i]!.key} style={{'--mb-x': `${o.x}px`, '--mb-y': `${o.y}px`} as CSSProperties} />)}
            </g>
        </svg>
        <div id={menuId} role="menu" aria-label="账户菜单" inert={!open}>
            {actions.map((action, i) => {
                const Icon = action.icon;
                return <button ref={node => { buttons.current[i] = node; }} type="button" role="menuitem" tabIndex={-1} aria-label={action.label} title={action.label}
                    aria-current={action.active || undefined} data-danger={action.key === 'logout' || undefined} disabled={!open}
                    className="cg-mb-action cg-mb-move" style={{'--mb-x': `${offsets[i]!.x}px`, '--mb-y': `${offsets[i]!.y}px`} as CSSProperties}
                    onClick={() => { action.run(); close(action.key !== 'logout'); }} onKeyDown={onActionKey(i)} key={action.key}>
                    <Icon size={16} strokeWidth={2.2} />
                    {action.active && <span className="cg-mb-dot" />}
                </button>;
            })}
        </div>
        <button ref={trigger} type="button" className="cg-mb-trigger" aria-label={open ? '关闭账户菜单' : '打开账户菜单'} title={username ?? undefined}
            aria-haspopup="menu" aria-expanded={open} aria-controls={menuId} onClick={() => setOpen(v => !v)} onKeyDown={onTriggerKey}>
            <Plus size={18} strokeWidth={2.4} />
        </button>
        <div className="cg-mb-card" aria-hidden={!open}>
            <div className="cg-mb-card-name">{username}</div>
            <div className="cg-mb-card-mail">{email}</div>
        </div>
    </div>;
}
