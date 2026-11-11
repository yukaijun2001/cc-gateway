import {useCallback, useEffect, useId, useRef, useState} from 'react';
import type {KeyboardEvent} from 'react';
import type {LucideIcon} from 'lucide-react';
import {Languages, LogOut, Monitor, Moon, Sun} from 'lucide-react';
import {useLocale} from '../locale/locale.tsx';
import {useTheme} from '../store/preserved-console.ts';

/*
 * Account menu in the top-right corner, after the user's 用户帐户菜单.md ("Soft Action Wheel").
 * The trigger is the avatar; actions spring in on a quarter arc (down → left) with a short
 * clockwise stagger and scatter outwards together with blur on close. Motion follows the
 * document: semi-implicit springs in 3 sub-steps, open 204.0625/15.5, close 820/57.
 */

const RADIUS = 104;
const FROM = 196;
const BLUR = 12;
const OPEN = {stiffness: 204.0625, damping: 15.5, gap: .02, fade: .1, blur: .15};
const CLOSE = {stiffness: 820, damping: 57, gap: 0, fade: .15, blur: .13};

interface Spring { position: number; velocity: number }
interface Item extends Spring { opacity: number; blur: number; fromOpacity: number; fromBlur: number; elapsed: number; delay: number }
interface Action { key: string; label: string; icon: LucideIcon; active?: boolean; run(): void }

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };
function spring(state: Spring, target: number, dt: number, stiffness: number, damping: number) {
    state.velocity += ((target - state.position) * stiffness - state.velocity * damping) * dt;
    state.position += state.velocity * dt;
    if (Math.abs(state.position - target) < .0001 && Math.abs(state.velocity) < .002) {
        state.position = target;
        state.velocity = 0;
    }
    return state.position !== target || state.velocity !== 0;
}
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function AccountWheel({username, email, onLogout}: {username?: string | null; email?: string | null; onLogout(): void}) {
    const {theme, setTheme} = useTheme();
    const {locale, setLocale} = useLocale()!;
    const menuId = useId();
    const [opened, setOpened] = useState(false);
    const open = useRef(false);
    const root = useRef<HTMLDivElement>(null);
    const toggle = useRef<HTMLButtonElement>(null);
    const face = useRef<HTMLSpanElement>(null);
    const cross = useRef<HTMLSpanElement>(null);
    const card = useRef<HTMLDivElement>(null);
    const buttons = useRef<(HTMLButtonElement | null)[]>([]);
    const frame = useRef(0);
    const last = useRef(0);
    const moving = useRef(false);
    const pendingFocus = useRef(-1);

    const actions: Action[] = [
        {key: 'light', label: '明亮', icon: Sun, active: theme === 'light', run: () => setTheme('light')},
        {key: 'system', label: '跟随系统', icon: Monitor, active: theme === 'system', run: () => setTheme('system')},
        {key: 'dark', label: '暗色', icon: Moon, active: theme === 'dark', run: () => setTheme('dark')},
        {key: 'locale', label: locale === 'zh' ? 'Switch to English' : '切换到中文', icon: Languages, run: () => setLocale(locale === 'zh' ? 'en' : 'zh')},
        {key: 'logout', label: '退出', icon: LogOut, run: onLogout},
    ];
    const count = actions.length;
    const items = useRef<Item[]>([]);
    if (items.current.length !== count) items.current = actions.map(() => ({position: 0, velocity: 0, opacity: 0, blur: BLUR, fromOpacity: 0, fromBlur: BLUR, elapsed: 0, delay: 0}));
    const rotation = useRef<Spring>({position: 0, velocity: 0});

    const focusAction = (index: number) => {
        buttons.current.forEach((button, i) => { if (button) button.tabIndex = i === index ? 0 : -1; });
        buttons.current[index]?.focus();
    };

    const draw = useCallback(() => {
        items.current.forEach((state, i) => {
            const button = buttons.current[i];
            if (!button) return;
            // Quarter arc from straight down (90°) clockwise to the left (180°).
            const angle = (90 + i * 90 / (count - 1)) * Math.PI / 180;
            const radius = FROM - (FROM - RADIUS) * state.position;
            button.style.transform = `translate(${Math.cos(angle) * radius}px,${Math.sin(angle) * radius}px)`;
            button.style.opacity = String(state.opacity);
            button.style.filter = state.blur > .01 ? `blur(${state.blur}px)` : 'none';
            button.style.visibility = state.opacity > .001 ? 'visible' : 'hidden';
            const inert = !open.current || state.opacity < .95;
            button.inert = inert;
            button.style.pointerEvents = inert ? 'none' : 'auto';
        });
        const progress = clamp(rotation.current.position);
        if (cross.current) {
            cross.current.style.transform = `rotate(${rotation.current.position * 45}deg)`;
            cross.current.style.opacity = String(progress * .6);
        }
        if (face.current) face.current.style.opacity = String(1 - progress);
        if (card.current) {
            card.current.style.opacity = String(progress);
            card.current.style.transform = `translateY(${(1 - progress) * -6}px)`;
            card.current.style.visibility = progress > .001 ? 'visible' : 'hidden';
        }
        const index = pendingFocus.current;
        if (index >= 0 && buttons.current[index] && !buttons.current[index]!.inert) {
            pendingFocus.current = -1;
            focusAction(index);
        }
    }, [count]);

    const settle = useCallback(() => {
        cancelAnimationFrame(frame.current);
        frame.current = 0;
        last.current = 0;
        const target = Number(open.current);
        items.current.forEach(state => Object.assign(state, {position: target, velocity: 0, opacity: target, blur: target ? 0 : BLUR, delay: 0, elapsed: 1}));
        Object.assign(rotation.current, {position: target, velocity: 0});
        moving.current = false;
        draw();
    }, [draw]);

    const tick = useCallback((time: number) => {
        frame.current = 0;
        if (reducedMotion()) { settle(); return; }
        const dt = Math.min(.032, (time - (last.current || time - 16)) / 1000);
        last.current = time;
        const target = Number(open.current);
        const motion = open.current ? OPEN : CLOSE;
        let active = false;
        items.current.forEach(state => {
            state.elapsed += dt;
            const elapsed = state.elapsed - state.delay;
            if (elapsed < 0) { active = true; return; }
            const step = Math.min(dt, elapsed) / 3;
            for (let i = 0; i < 3; i++) active = spring(state, target, step, motion.stiffness, motion.damping) || active;
            state.opacity = state.fromOpacity + (target - state.fromOpacity) * smooth(elapsed / motion.fade);
            state.blur = state.fromBlur + ((target ? 0 : BLUR) - state.fromBlur) * smooth(elapsed / motion.blur);
            if (elapsed < Math.max(motion.fade, motion.blur)) active = true;
        });
        for (let i = 0; i < 3; i++) active = spring(rotation.current, target, dt / 3, motion.stiffness, motion.damping) || active;
        moving.current = active;
        draw();
        if (active) frame.current = requestAnimationFrame(tick);
        else last.current = 0;
    }, [draw, settle]);

    const setOpen = useCallback((value: boolean, focus = -1) => {
        if (value !== open.current) {
            // Reversing mid-flight continues from the current values without a new stagger.
            const interrupted = moving.current;
            open.current = value;
            const motion = value ? OPEN : CLOSE;
            items.current.forEach((state, i) => {
                state.delay = interrupted ? 0 : (value ? i : count - 1 - i) * motion.gap;
                state.elapsed = 0;
                state.fromOpacity = state.opacity;
                state.fromBlur = state.blur;
            });
            setOpened(value);
        }
        pendingFocus.current = value ? focus : -1;
        if (!value && buttons.current.some(button => button === document.activeElement)) toggle.current?.focus();
        buttons.current.forEach((button, i) => { if (button) button.tabIndex = value && i === 0 ? 0 : -1; });
        draw();
        if (reducedMotion()) settle();
        else {
            moving.current = true;
            if (!frame.current) frame.current = requestAnimationFrame(tick);
        }
    }, [count, draw, settle, tick]);

    const close = () => { setOpen(false); toggle.current?.focus(); };

    useEffect(() => {
        const outside = (event: PointerEvent) => {
            if (open.current && root.current && !event.composedPath().includes(root.current)) setOpen(false);
        };
        const media = window.matchMedia('(prefers-reduced-motion: reduce)');
        const sync = () => { if (media.matches) settle(); };
        document.addEventListener('pointerdown', outside);
        media.addEventListener('change', sync);
        draw();
        return () => {
            document.removeEventListener('pointerdown', outside);
            media.removeEventListener('change', sync);
            cancelAnimationFrame(frame.current);
        };
    }, [draw, setOpen, settle]);

    const onToggleKey = (event: KeyboardEvent<HTMLButtonElement>) => {
        if (['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(event.key)) {
            event.preventDefault();
            setOpen(true, event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? count - 1 : 0);
        } else if (event.key === 'Escape' && open.current) {
            event.preventDefault();
            close();
        }
    };
    const onActionKey = (index: number) => (event: KeyboardEvent<HTMLButtonElement>) => {
        let next = index;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % count;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index + count - 1) % count;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = count - 1;
        else if (event.key === 'Escape') { event.preventDefault(); close(); return; }
        else return;
        event.preventDefault();
        focusAction(next);
    };

    const initial = (username ?? '').trim().slice(0, 1).toUpperCase() || '?';
    return <div ref={root} className={"cg-wheel relative w-10 h-10 shrink-0"} onBlur={event => {
        if (open.current && !root.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
    }}>
        <div id={menuId} role="menu" aria-label={"账户菜单"} inert={!opened} className={"absolute inset-0"}>
            {actions.map((action, i) => {
                const Icon = action.icon;
                return <button ref={node => { buttons.current[i] = node; }} type="button" role="menuitem" tabIndex={-1} aria-label={action.label} title={action.label} aria-current={action.active || undefined}
                    onClick={() => { action.run(); close(); }} onKeyDown={onActionKey(i)}
                    className={`cg-wheel-face absolute inset-0 grid place-items-center rounded-full invisible opacity-0 pointer-events-none ${action.key === 'logout' ? 'text-[var(--err)]' : 'text-[var(--ink)]'}`} key={action.key}>
                    <Icon size={17} strokeWidth={2.2} />
                    {action.active && <span className={"absolute bottom-[5px] w-1 h-1 rounded-full bg-[var(--accent)]"} />}
                </button>;
            })}
        </div>
        <button ref={toggle} type="button" aria-label={opened ? "关闭账户菜单" : "打开账户菜单"} title={username ?? undefined} aria-haspopup="menu" aria-expanded={opened} aria-controls={menuId}
            onClick={event => setOpen(!open.current, event.detail === 0 && !open.current ? 0 : -1)} onKeyDown={onToggleKey}
            className={"cg-wheel-face cg-wheel-toggle relative z-[1] grid place-items-center w-10 h-10 rounded-full"}>
            <span ref={face} className={"absolute inset-[3px] grid place-items-center rounded-full bg-[var(--accent-weak)] text-[var(--accent)] text-[14px] font-semibold"}>{initial}</span>
            <span ref={cross} aria-hidden="true" className={"absolute inset-0 grid place-items-center opacity-0"}>
                <span className={"absolute w-[16px] h-[3px] rounded-full bg-[var(--ink)]"} />
                <span className={"absolute w-[16px] h-[3px] rounded-full bg-[var(--ink)] rotate-90"} />
            </span>
        </button>
        <div ref={card} aria-hidden={!opened} className={"absolute right-0 top-[calc(100%+118px)] w-max max-w-[220px] px-3 py-2 rounded-[12px] bg-[var(--card)] border border-[var(--rule)] shadow-[var(--shadow-md)] invisible opacity-0 pointer-events-none text-right"}>
            <div className={"text-[13.5px] font-semibold truncate"}>{username}</div>
            <div className={"text-[12px] text-[var(--ink-3)] truncate"}>{email}</div>
        </div>
    </div>;
}
