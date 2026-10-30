import * as p from 'react';
import {Fragment} from 'react';
import {useParams as hk,useLocation as za,useNavigate as ai} from 'react-router-dom';
import {vendorsResources} from '../../api/extended-resources.ts';
import {ConsoleButton} from '../../components/console-buttons.tsx';
import {ConsoleBadge} from '../../components/console-controls.tsx';
import type {VendorDetail,VendorDetailDependencies} from './vendor-detail-types.ts';
export function createVendorDetailPage({Components,B4,_4,my,ybe,Kw}: VendorDetailDependencies) {
function VendorDetailPage() {
    var u, d, h;
    const {
        id: e
    } = hk(), t = za(), r = ai(), [s, i] = p.useState<VendorDetail | null>(null), [a, o] = p.useState("");
    return p.useEffect(() => {
        if (!e) return;
        let m = !1;
        return vendorsResources.getById<VendorDetail>(e).then(x => {
            m || i(x)
        }).catch(x => {
            m || o(x instanceof Error ? x.message : "供应商加载失败")
        }), () => {
            m = !0
        }
    }, [e]), <div className={"mx-auto w-full min-w-0 max-w-[1200px] space-y-6"}>{<header className={"flex items-center justify-between gap-4"}>{<div>{<h1 className={"font-serif text-[26px] text-[var(--ink)]"}>{(s == null ? void 0 : s.username) || "供应商详情"}</h1>}{<p className={"mt-1 text-[13px] text-[var(--mute)]"}>{"返回后保留原先的筛选、分页和勾选。"}</p>}</div>}{<ConsoleButton variant={"default"} onClick={() => r(B4(t.search))}>{"返回"}</ConsoleButton>}</header>}{a && <p className={"text-[13px] text-[var(--err)]"}>{a}</p>}{!s && !a && <p className={"text-[13px] text-[var(--ink-3)]"}>{"加载中…"}</p>}{s && <Fragment>{<div className={"grid gap-4 rounded border border-[var(--rule)] bg-[var(--surface)] p-4 sm:grid-cols-2"}>{<div>{<div className={"font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]"}>{"身份 / 上级"}</div>}{<div className={"mt-1 text-[13px]"}>{my(s.vendor_role)}</div>}{<div className={"text-[12px] text-[var(--ink-3)]"}>{s.parent_vendor_name ? `上级：${s.parent_vendor_name}` : "无上级"}</div>}</div>}{<div>{<div className={"font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]"}>{"状态"}</div>}{<div className={"mt-1"}>{<ConsoleBadge tone={s.status === "active" ? "ok" : "warn"}>{s.status === "active" ? "正常" : "已停用"}</ConsoleBadge>}</div>}</div>}{<div>{<div className={"font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]"}>{"邮箱"}</div>}{<div className={"mt-1 font-mono text-[13px]"}>{s.email || "—"}</div>}</div>}{<div>{<div className={"font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]"}>{"创建时间"}</div>}{<div className={"mt-1 font-mono text-[13px]"}>{ybe(s.created_at)}</div>}</div>}{<div>{<div className={"font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]"}>{"名下账号 / 代理"}</div>}{<div className={"mt-1 font-mono text-[13px]"}>{s.account_count}{" / "}{s.proxy_count}</div>}</div>}{<div>{<div className={"font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]"}>{"消耗"}</div>}{<div className={"mt-1 font-mono text-[13px]"}>{"今日 "}{Kw((u = s.usage) == null ? void 0 : u.today_cost)}{" · 7d "}{Kw((d = s.usage) == null ? void 0 : d.cost_7d)}{" · 30d "}{Kw((h = s.usage) == null ? void 0 : h.cost_30d)}</div>}</div>}</div>}{<Components.dx usage={s.model_usage} generatedAt={s.model_usage_generated_at ?? null} />}{<div className={"rounded border border-[var(--rule)] p-4 space-y-2"}>{<p className={"text-sm"}>{"累计创建（含归档，保留创建时归属）"}</p>}{<Components.ck counts={s.creation_counts} />}</div>}{<div className={"flex gap-2"}>{<ConsoleButton variant={"ghost"} onClick={() => r(_4(s.id, t.search))}>{"查看用量"}</ConsoleButton>}</div>}</Fragment>}</div>
}
return {VendorDetailPage};
}
