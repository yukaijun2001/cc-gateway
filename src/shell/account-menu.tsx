import {useEffect, useId, useRef, useState} from 'react';
import type {CSSProperties, KeyboardEvent} from 'react';
import type {LucideIcon} from 'lucide-react';
import {Languages, LogOut, Monitor, Moon, Sun, UserRound, X} from 'lucide-react';
import {useLocale} from '../locale/locale.tsx';
import {useTheme} from '../store/preserved-console.ts';

/*
 * Account menu in the top-right corner, built on the "SVG Metaball Menu" template (黑白菜单.md):
 * one SVG goo filter per instance (blur → alpha colour-matrix → flood → composite "in"), a trigger
 * disc that cross-morphs between a user icon and a close cross, and action discs that peel out on a 550ms ease.
 *
 * Spacing math (with stdDeviation=5.5 and alpha matrix 28 -11):
 *   effective visual radii are ~20.5px (trigger) and ~18.5px (action);
 *   pinch-off happens around 8px edge gap, so a 15px visual gap (FIRST_STEP=54, PITCH=52)
 *   gives a liquid metaball bridge mid-flight and 5 crisp, separate discs at rest.
 * Desktop (>=640px) expands horizontally left inside the empty top bar; narrow viewports (<640px)
 * expand vertically downward along the right edge.
 */

const TRIGGER_R = 20;     // 40px trigger
const ACTION_R = 18;      // 36px action buttons
const FIRST_STEP = 54;    // trigger centre → nearest action centre (15px visual gap)
const PITCH = 52;         // action centre → adjacent action centre (15px visual gap)
const VB_X = -304;        // covers 5th action (-262 - 18 = -280) + 24px blur margin
const VB_Y = -36;         // covers trigger (-20) + 16px blur margin
const VB_SIZE = 338;      // right edge +34 (inside 16px header padding + 20px half-trigger), bottom +302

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

    // Visual order left→right on desktop: Logout, Locale, Light, System, Dark, [Trigger].
    // Keeping Logout at the far end (leftmost on desktop, bottom on mobile) prevents accidental clicks near Close.
    const actions: Action[] = [
        {key: 'logout', label: '退出', icon: LogOut, run: onLogout},
        {key: 'locale', label: locale === 'zh' ? 'Switch to English' : '切换到中文', icon: Languages, run: () => setLocale(locale === 'zh' ? 'en' : 'zh')},
        {key: 'light', label: '明亮', icon: Sun, active: theme === 'light', run: () => setTheme('light')},
        {key: 'system', label: '跟随系统', icon: Monitor, active: theme === 'system', run: () => setTheme('system')},
        {key: 'dark', label: '暗色', icon: Moon, active: theme === 'dark', run: () => setTheme('dark')},
    ];
    const count = actions.length;
    const distances = actions.map((_, i) => FIRST_STEP + (count - 1 - i) * PITCH);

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
        if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') { event.preventDefault(); openAndFocus(count - 1); }
        else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') { event.preventDefault(); openAndFocus(0); }
        else if (event.key === 'Escape' && open) { event.preventDefault(); close(true); }
    };
    const onActionKey = (index: number) => (event: KeyboardEvent<HTMLButtonElement>) => {
        let next = index;
        if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = (index + 1) % count;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = (index + count - 1) % count;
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
        <svg className="cg-mb-goo" width={VB_SIZE} height={VB_SIZE} viewBox={`${VB_X} ${VB_Y} ${VB_SIZE} ${VB_SIZE}`} aria-hidden="true" focusable="false">
            <defs>
                <filter id={filterId} filterUnits="userSpaceOnUse" x={VB_X} y={VB_Y} width={VB_SIZE} height={VB_SIZE} colorInterpolationFilters="sRGB">
                    <feGaussianBlur in="SourceAlpha" stdDeviation="5.5" result="blur" />
                    <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 28 -11" result="goo" />
                    <feFlood className="cg-mb-flood" result="fill" />
                    <feComposite in="fill" in2="goo" operator="in" />
                </filter>
            </defs>
            <g filter={`url(#${filterId})`}>
                <circle r={TRIGGER_R} />
                {distances.map((d, i) => <circle className="cg-mb-move" r={ACTION_R} key={actions[i]!.key} style={{'--mb-dx': `${-d}px`, '--mb-dy': `${d}px`} as CSSProperties} />)}
            </g>
        </svg>
        <div id={menuId} role="menu" aria-label="账户菜单" inert={!open}>
            {actions.map((action, i) => {
                const Icon = action.icon;
                const d = distances[i]!;
                return <button ref={node => { buttons.current[i] = node; }} type="button" role="menuitem" tabIndex={-1} aria-label={action.label} title={action.label}
                    aria-current={action.active || undefined} data-danger={action.key === 'logout' || undefined} disabled={!open}
                    className="cg-mb-action cg-mb-move" style={{'--mb-dx': `${-d}px`, '--mb-dy': `${d}px`} as CSSProperties}
                    onClick={() => { action.run(); close(action.key !== 'logout'); }} onKeyDown={onActionKey(i)} key={action.key}>
                    <Icon size={16} strokeWidth={2.2} />
                    {action.active && <span className="cg-mb-dot" />}
                </button>;
            })}
        </div>
        <button ref={trigger} type="button" className="cg-mb-trigger" aria-label={open ? '关闭账户菜单' : '打开账户菜单'} title={username ?? undefined}
            aria-haspopup="menu" aria-expanded={open} aria-controls={menuId} onClick={() => setOpen(v => !v)} onKeyDown={onTriggerKey}>
            <UserRound className="cg-mb-ico-user" size={17} strokeWidth={2.2} aria-hidden="true" />
            <X className="cg-mb-ico-close" size={17} strokeWidth={2.3} aria-hidden="true" />
        </button>
        {(username || email) && <div className="cg-mb-card" aria-hidden={!open}>
            {username && <div className="cg-mb-card-name">{username}</div>}
            {email && <div className="cg-mb-card-mail">{email}</div>}
        </div>}
    </div>;
}
