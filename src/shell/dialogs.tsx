import * as p from 'react';
import {Fragment} from 'react';
import type {ReactNode} from 'react';
import {ConsoleButton} from '../components/console-buttons.tsx';
import {ConsoleInput} from '../components/console-controls.tsx';
export type DialogKind='alert'|'confirm'|'prompt';
export type DialogValue=string|boolean|null|undefined|void;
export interface DialogOptions {title?:string;okLabel?:string;cancelLabel?:string;danger?:boolean;initial?:string}
export interface DialogRequest extends DialogOptions {id:number;kind:DialogKind;title:string;body:ReactNode;okLabel:string;cancelLabel:string;danger:boolean;resolve(value:DialogValue):void}
let nextDialogId = 0;
const pendingDialogs:DialogRequest[] = [],
    dialogListeners = new Set<(requests:DialogRequest[])=>void>;
function notifyDialogs() {
    for (const e of dialogListeners) e([...pendingDialogs])
}
function requestDialog(e:DialogKind,t:string,r:ReactNode,s:DialogOptions={}):Promise<DialogValue> {
    return new Promise<DialogValue>(i => {
        const a = {
            id: ++nextDialogId,
            kind: e,
            title: t,
            body: r,
            okLabel: s.okLabel ?? (e === "alert" ? "知道了" : "确定"),
            cancelLabel: s.cancelLabel ?? "取消",
            danger: !!s.danger,
            initial: s.initial,
            resolve: i
        };
        pendingDialogs.push(a), notifyDialogs()
    })
}
export const consoleDialogs = {
    alert(e:ReactNode,t:DialogOptions={}) {
        return requestDialog("alert", t.title ?? "提示", e, t) as Promise<void>
    },
    confirm(e:ReactNode,t:DialogOptions={}) {
        return requestDialog("confirm", t.title ?? "请确认", e, t) as Promise<boolean>
    },
    prompt(e:ReactNode,t:DialogOptions={}) {
        return requestDialog("prompt", t.title ?? "输入", e, t) as Promise<string|null>
    }
};
export function useDialogQueue() {
    const [e, t] = p.useState<DialogRequest[]>([]);
    return p.useEffect(() => {
        const r = (s:DialogRequest[]) => t(s);
        return dialogListeners.add(r), r([...pendingDialogs]), () => {
            dialogListeners.delete(r)
        }
    }, []), e
}
export function resolveDialog(e:DialogValue) {
    const t = pendingDialogs.shift();
    t && t.resolve(e), notifyDialogs()
}
export function ConsoleDialog({
    req: e
}:{req:DialogRequest}) {
    const [t, r] = p.useState(e.initial ?? "");
    p.useEffect(() => {
        r(e.initial ?? "")
    }, [e.id, e.initial]), p.useEffect(() => {
        const o = (u:KeyboardEvent) => {
            u.key === "Escape" ? (u.stopPropagation(), e.kind === "alert" ? resolveDialog(void 0) : e.kind === "confirm" ? resolveDialog(!1) : resolveDialog(null)) : u.key === "Enter" && e.kind !== "prompt" && (e.kind === "alert" ? resolveDialog(void 0) : resolveDialog(!0))
        };
        return window.addEventListener("keydown", o), () => window.removeEventListener("keydown", o)
    }, [e.id, e.kind]);

    function s(o:React.KeyboardEvent<HTMLInputElement>) {
        o.key === "Enter" && (o.preventDefault(), resolveDialog(t))
    }

    function i() {
        e.kind === "alert" ? resolveDialog(void 0) : e.kind === "confirm" ? resolveDialog(!0) : resolveDialog(t)
    }

    function a() {
        e.kind === "alert" ? resolveDialog(void 0) : e.kind === "confirm" ? resolveDialog(!1) : resolveDialog(null)
    }
    return <Fragment>{<div className={"fixed inset-0 bg-[var(--scrim)] z-[90]"} onClick={a} />}{<div className={"fixed inset-0 z-[100] flex items-center justify-center pointer-events-none px-4"}>{<div role={"dialog"} aria-modal={"true"} className={"bg-[var(--surface)] border border-[var(--rule)] shadow-[var(--shadow-pop)] w-full max-w-md pointer-events-auto"}>{<div className={"flex items-center border-b border-[var(--rule)] px-4 py-3"}>{<strong className={"flex-1 font-serif font-normal text-[15px]"}>{e.title}</strong>}{<button onClick={a} className={"text-[var(--ink-3)] hover:text-[var(--ink)] w-6 h-6 grid place-items-center"} aria-label={"close"}>{"×"}</button>}</div>}{<div className={"px-4 py-4 text-[13px] text-[var(--ink)] leading-relaxed whitespace-pre-line"}>{e.body}{e.kind === "prompt" && <div className={"mt-3"}>{<ConsoleInput autoFocus={!0} value={t} onChange={o => r(o.target.value)} onKeyDown={s} className={"w-full"} />}</div>}</div>}{<div className={"border-t border-[var(--rule)] px-4 py-3 flex gap-2 justify-end"}>{e.kind !== "alert" && <ConsoleButton variant={"ghost"} onClick={a}>{e.cancelLabel}</ConsoleButton>}{<ConsoleButton variant={e.danger ? "danger" : "primary"} onClick={i} autoFocus={e.kind !== "prompt"}>{e.okLabel}</ConsoleButton>}</div>}</div>}</div>}</Fragment>
}
export function ConsoleDialogHost() {
    const e = useDialogQueue();
    if (e.length === 0) return null;
    const t = e[0]!;
    return <ConsoleDialog req={t} key={t.id} />
}
