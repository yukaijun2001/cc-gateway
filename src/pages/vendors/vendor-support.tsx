import * as p from 'react';
import {SkeletonForm, SkeletonRegion} from '../../components/skeleton.tsx';
import type {VendorRecord,VendorQuery,VendorPolicyManage,VendorToast,VendorCreationCounts} from './vendor-types.ts';
import type {AccountModelUsageData} from '../accounts/account-display-types.ts';
export function createVendorSupport({my,nj}:{my(role?:string):string;nj:Record<string,string>}){
const Sk = ["username", "role", "email", "status", "account_count", "creation_counts", "proxy_count", "today_cost", "cost_7d", "cost_30d", "opus_usage", "fable_usage", "created_at", "action"],
    gf = [...Sk],
    sj = ["username", "action"],
    mK:Record<string,string> = {
        username: "用户名",
        role: "身份 / 上级",
        email: "邮箱",
        status: "状态",
        account_count: "名下账号数",
        creation_counts: "累计创建（含归档）",
        proxy_count: "名下代理数",
        today_cost: "今日消耗",
        cost_7d: "7d 消耗",
        cost_30d: "30d 消耗",
        opus_usage: "Opus 已用额度",
        fable_usage: "Fable 已用额度",
        created_at: "创建时间",
        action: "操作"
    },
    v4 = "admin.vendors.visible-columns.v1";

function pK(e:string) {
    return Sk.includes(e)
}

function gA(e:unknown) {
    const t = Array.isArray(e) ? e.filter(s => typeof s == "string") : gf,
        r = new Set(sj);
    for (const s of t) pK(s) && r.add(s);
    return Sk.filter(s => r.has(s))
}

function ij(e:unknown) {
    return e && typeof e == "object" && "version" in e && (e.version === 1 || e.version === 2) && "columns" in e && Array.isArray(e.columns) ? gA(e.version === 1 ? [...e.columns, "creation_counts"] : e.columns) : Array.isArray(e) ? gA(e) : gf
}

function vendorOwnershipLine(e:VendorRecord) {
    return e.vendor_role === "agent" ? `名下 ${e.agent_member_count ?? 0} 个供应商` : e.agent_name ? `归属：${e.agent_name}` : "未归属总代理"
}

function gK(e:string) {
    return e === "active" ? "正常" : "已停用"
}

function vK(e:VendorRecord) {
    return [e.username, e.email ?? "", my(e.vendor_role), e.parent_vendor_name ? `上级：${e.parent_vendor_name}` : "无上级", e.agent_name ? `归属：${e.agent_name}` : "", gK(e.status)].join(" ").toLowerCase()
}

function BK(e:VendorRecord[], t:string) {
    const r = t.trim().toLowerCase();
    return r ? e.filter(s => vK(s).includes(r)) : e
}

function _K(e:VendorRecord[], t:string) {
    return t === "all" ? e : e.filter(r => r.vendor_role === t)
}

function yK(e:VendorRecord[], t:string, r="all") {
    return BK(_K(e, r), t)
}

function bK(e:number) {
    return e >= gf.length ? 1600 : Math.max(720, e * 140)
}

const ox = 20,
    kk:[number,number] = [20, 50];

function Nk(e:string) {
    const t = e.includes("?") ? e.slice(e.indexOf("?") + 1) : e,
        r = new URLSearchParams(t),
        s = r.get("role"),
        i = Number(r.get("page") || "1"),
        a = Number(r.get("page_size") || String(ox)),
        o = kk;
    return {
        q: r.get("q") || "",
        role: s === "admin" || s === "standard" ? s : "all",
        page: Number.isInteger(i) && i > 0 ? i : 1,
        pageSize: o.includes(a) ? a : a > o[o.length - 1]! ? o[o.length - 1]! : ox,
        selected: (r.get("selected") || "").split(",").map(u => u.trim()).filter(Boolean)
    }
}

function Ek(e:Partial<VendorQuery>) {
    var s, i;
    const t = new URLSearchParams;
    (s = e.q) != null && s.trim() && t.set("q", e.q!.trim()), e.role && e.role !== "all" && t.set("role", e.role), e.page && e.page > 1 && t.set("page", String(e.page)), e.pageSize && e.pageSize !== ox && t.set("page_size", String(e.pageSize)), (i = e.selected) != null && i.length && t.set("selected", e.selected!.join(","));
    const r = t.toString();
    return r ? `?${r.replace(/%2C/g,",")}` : ""
}

function B4(e = "") {
    return `/admin/vendors${e}`
}

function vA(e:string, t="") {
    return `/admin/vendors/${e}${t}`
}

function CK(e = "") {
    return B4(Ek(Nk(e)))
}

function _4(e:string, t="") {
    const r = Ek(Nk(t)).replace(/^\?/, ""),
        s = new URLSearchParams(r);
    s.set("owner_user_id", e);
    const i = new URLSearchParams;
    return i.set("owner_user_id", e), s.forEach((a, o) => {
        o !== "owner_user_id" && i.set(o, a)
    }), `/admin/vendor-usage?${i.toString().replace(/%2C/g,",")}`
}

function wK(e:VendorRecord[], t:number, r:number) {
    const s = kk,
        i = s.includes(r) ? r : r > s[s.length - 1]! ? s[s.length - 1]! : ox,
        a = e.length,
        o = Math.max(1, Math.ceil(a / i) || 1),
        u = Math.min(Math.max(1, t), o),
        d = (u - 1) * i;
    return {
        page: u,
        pageSize: i,
        total: a,
        totalPages: o,
        items: e.slice(d, d + i)
    }
}

function jK(e:string[], t:string) {
    return e.includes(t) ? e.filter(r => r !== t) : [...e, t]
}

const vB = ["hidden", "view", "edit"];

function hbe(e?:string|null) {
    return e ?? "inherit"
}

function DI(e:{actor:string;hasParent:boolean;ceiling?:string;current?:string}) {
    const t = e.actor === "vendor_admin" || e.actor === "agent" && !e.hasParent ? "跟随我的权限" : e.hasParent ? "跟随上级供应商" : "跟随全局默认",
        r = e.ceiling ? vB.indexOf(e.ceiling) : vB.length - 1,
        s = e.actor === "admin" ? vB : vB.filter((a, o) => o <= r),
        i = [{
            value: "inherit",
            label: t
        }, ...s.map(a => ({
            value: a,
            label: nj[a]
        }))];
    return e.current && !i.some(a => a.value === e.current) && i.push({
        value: e.current,
        label: `${nj[e.current]}（平台设置，实际不超过你的权限）`
    }), i
}

function OI(e:{actor:string;choice:string;delegate:boolean;vendorRole:string;manage:VendorPolicyManage|null}) {
    var r;
    const t = e.choice === "inherit" ? null : e.choice;
    return e.actor !== "admin" ? (r = e.manage) != null && r.can_delegate ? e.actor === "agent" && e.vendorRole === "admin" ? {
        account_policy_access: t,
        account_policy_delegate: e.delegate
    } : {
        account_policy_access: t
    } : {} : {
        account_policy_access: t,
        account_policy_delegate: (e.vendorRole === "admin" || e.vendorRole === "agent") && e.delegate
    }
}

function BB(e?:string|null) {
    return e ? nj[e] : "—"
}

function fbe(e:string[], t:string[], r:boolean) {
    const s = new Set(t);
    return r ? Array.from(new Set([...e, ...t])) : e.filter(i => !s.has(i))
}

function mbe(e:string[], t:string[]) {
    if (t.length === 0) return !1;
    const r = new Set(e);
    return t.every(s => r.has(s))
}

const Op = 50;

function Yo(e:unknown, t:string) {
    return e instanceof Error ? e.message : t
}

function xbe(e:string) {
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? "—" : t.toLocaleString("zh-CN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    })
}

function Gw(e?:string|number|null) {
    if (e == null || !Number.isFinite(Number(e))) return "—";
    const t = Number(e);
    return `$${(Number.isFinite(t)?t:0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:4})}`
}

function gbe() {
    if (typeof window > "u") return gf;
    try {
        return ij(JSON.parse(window.localStorage.getItem(v4) || "null"))
    } catch {
        return gf
    }
}

function qw() {
    const e = new Date;
    return new Date(e.getTime() + 480 * 60 * 1e3).toISOString().slice(0, 10)
}

function vbe(e:string, t:string) {
    const r = new Blob([t], {
            type: "text/csv;charset=utf-8"
        }),
        s = URL.createObjectURL(r),
        i = document.createElement("a");
    i.href = s, i.download = e, document.body.appendChild(i), i.click(), i.remove(), URL.revokeObjectURL(s)
}

function BV(e:(AccountModelUsageData|undefined)[]) {
    if (e.some(r => !r)) return null;
    const t = {
        today: {
            opus: 0,
            fable: 0
        },
        five_hour: {
            opus: 0,
            fable: 0
        },
        seven_day: {
            opus: 0,
            fable: 0
        },
        thirty_day: {
            opus: 0,
            fable: 0
        }
    };
    for (const r of e)
        for (const s of ["today", "five_hour", "seven_day", "thirty_day"] as const)
            for (const i of ["opus", "fable"] as const) t[s][i] += r![s][i] as number;
    return t
}
function ck({
    counts: e
}: {counts?:VendorCreationCounts|null}) {
    return e ? <div className={"min-w-[170px] space-y-1 text-[13px] tabular-nums"}>{<div>{"自身 "}{e.self_created.toLocaleString()}{" · 子账号 "}{e.children_created.toLocaleString()}</div>}{<div>{"合计 "}{e.total_created.toLocaleString()}</div>}{e.unknown_current > 0 && <div className={"text-[12.5px] text-[var(--warn)]"}>{"当前名下历史归属未知 "}{e.unknown_current.toLocaleString()}</div>}{e.parent_unknown > 0 && <div className={"text-[12.5px] text-[var(--warn)]"}>{"母账号归属待核实 "}{e.parent_unknown.toLocaleString()}</div>}</div> : <span className={"text-[var(--ink-3)]"}>{"—"}</span>
}

function pbe({
    toast: e,
    onClose: t
}: {toast:VendorToast|null;onClose():void}) {
    if (p.useEffect(() => {
            if (!e) return;
            const s = window.setTimeout(t, 3500);
            return () => window.clearTimeout(s)
        }, [e, t]), !e) return null;
    const r = e.tone === "err" ? "var(--err)" : "var(--ok)";
    return <div className={"fixed top-6 right-6 z-[80]"}>{<div className={"flex items-center gap-3 rounded border bg-[var(--surface)] px-4 py-2.5 text-[13px]"} style={{
                borderColor: r,
                color: r
            }}>{<span>{e.message}</span>}{<button type={"button"} onClick={t} className={"text-[var(--ink-3)] hover:text-[var(--ink)]"}>{"×"}</button>}</div>}</div>
}

function _B({
    children: e
}: {children?:p.ReactNode}) {
    return <div className={"grid max-h-44 gap-2 overflow-y-auto border border-[var(--rule)] bg-[var(--surface)] p-3 sm rounded-2xl shadow-[var(--shadow-xs)]:grid-cols-2"}>{e}</div>
}

function yB() {
    return <SkeletonRegion label="加载可选配置" className="rounded-[8px] border border-dashed border-[var(--rule)] px-3 py-4"><SkeletonForm fields={3} /></SkeletonRegion>
}

function bB({
    children: e
}: {children?:p.ReactNode}) {
    return <div className={"rounded-[8px] border border-dashed border-[var(--rule)] px-3 py-4 text-center text-[12.5px] text-[var(--ink-3)]"}>{e}</div>
}
return {Sk,pK,gA,ij,vendorOwnershipLine,gK,vK,BK,_K,yK,bK,ox,Nk,Ek,B4,vA,CK,_4,wK,jK,vB,hbe,DI,OI,BB,fbe,mbe,Op,Yo,xbe,Gw,gbe,qw,vbe,BV,ck,pbe,_B,yB,bB,gf,sj,mK,v4,kk};
}
