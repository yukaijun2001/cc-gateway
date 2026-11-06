import type {JsonObject} from '../../api/resource-transport.ts';
import type {AccountRequestOptions} from '../accounts/request-options-types.ts';
import type {OnboardingQueueItem,OnboardingCounts} from '../../api/onboarding.ts';
import type {OnboardingConfig,OnboardingRule,OnboardingRuleDraft,AccountPolicy,SessionKeyEntry,OnboardingTaskPayload} from './onboarding-types.ts';
import type {OnboardingHintRow,OnboardingBindingEvent} from './onboarding-component-types.ts';
import type {ImportProxy} from '../accounts/create-account-types.ts';
/** Exact legacy normalization/defaults remain injected from the migrated account-options module. */
export function createOnboardingHelpers({zd,La,df}:{zd(value:unknown):AccountRequestOptions;La:AccountRequestOptions;df(status:string):string}) {
const tN = ["pending", "running", "imported", "failed", "duplicate", "proxy_failed", "quota_blocked", "sk_invalid", "reauth_required", "paused"],
    g6 = new Set(["failed", "proxy_failed", "quota_blocked", "sk_invalid", "reauth_required"]),
    np = new Set(["failed", "proxy_failed", "quota_blocked", "sk_invalid", "reauth_required", "paused"]),
    ET = {
        all: "全部失败状态",
        failed: "一般失败",
        proxy_failed: "代理失败",
        quota_blocked: "额度阻塞",
        sk_invalid: "SK 异常",
        reauth_required: "需要重新登录"
    },
    DT = {
        all: "全部",
        pending: "待处理",
        running: "处理中",
        failed: "失败",
        duplicate: "重复",
        imported: "已导入"
    },
    OT:OnboardingCounts = {pending:0,running:0,imported:0,failed:0,duplicate:0,proxy_failed:0,quota_blocked:0,sk_invalid:0,reauth_required:0,paused:0};
function yte(e:string, t:string) {
    return e === "all" ? tN : e !== "failed" ? [e] : t === "all" ? [...g6] : [t]
}
function G0(e:Record<string,number|undefined>, t:string) {
    return t === "all" ? tN.reduce((r, s) => r + (e[s] ?? 0), 0) : t === "failed" ? [...g6].reduce((r, s) => r + (e[s] ?? 0), 0) : e[t] ?? 0
}
function q0(e:string) {
    return e === "lt" ? "<" : ">"
}
function AT(e:string) {
    return e === "created" ? "等待执行" : e === "running" ? "执行中" : e === "succeeded" ? "成功" : e === "cancelled" ? "已取消" : "失败"
}
function TT(e:string) {
    return e === "succeeded" ? "ok" : e === "failed" ? "err" : e === "created" ? "warn" : "mute"
}
function Ml(e?:string|null) {
    return e ? new Date(e).toLocaleString("zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    }) : "-"
}
function v6(e:unknown) {
    return e === "auto" ? "自动代理" : e === "manual" ? "指定代理" : "直连"
}
function K0(e:OnboardingQueueItem) {
    const t = e.config && typeof e.config == "object" ? e.config : {},
        r = [e.task_name ? `规则：${e.task_name}` : "未关联规则", v6(t.proxy_mode)],
        s = Array.isArray(t.group_ids) ? t.group_ids : [];
    return s.length > 0 && r.push(`${s.length} 个分组`), t.cc_template_id && r.push("指定模板"), r.join(" · ")
}
function Up(e:OnboardingQueueItem) {
    return (e.config && typeof e.config == "object" ? e.config : {}).proxy_mode === "direct" ? "直连" : e.bound_proxy_display ? e.bound_proxy_display : e.status === "proxy_failed" ? "绑定失败" : "待预绑定"
}
function PT(e:OnboardingQueueItem) {
    return (e.config && typeof e.config == "object" ? e.config.proxy_mode : null) !== "direct" && (e.status === "pending" || e.status === "proxy_failed")
}
function MT(e:OnboardingQueueItem) {
    const t:OnboardingHintRow[] = [{
        label: "状态",
        value: df(e.status)
    }, {
        label: "规则",
        value: e.task_name ?? "未关联规则"
    }, {
        label: "绑定",
        value: Up(e)
    }, {
        label: "尝试次数",
        value: String(e.attempt_count)
    }, {
        label: "创建时间",
        value: Ml(e.created_at)
    }, {
        label: "更新时间",
        value: Ml(e.updated_at)
    }, {
        label: "队列 ID",
        value: e.id
    }];
    return e.last_error && t.push({
        label: "最近错误",
        value: e.last_error,
        tone: "error"
    }), t
}
function bte(e:OnboardingBindingEvent) {
    return e.metadata.simulated === !0
}
function aS(e:OnboardingBindingEvent) {
    return bte(e) && e.outcome === "success" ? "模拟成功" : e.outcome === "failed" ? "失败" : e.outcome === "success" ? "成功" : "信息"
}
function LT(e:OnboardingBindingEvent) {
    const t:OnboardingHintRow[] = [{
        label: "结果",
        value: aS(e),
        tone: e.outcome === "failed" ? "error" : e.outcome === "success" ? "success" : "default"
    }, {
        label: "规则",
        value: e.task_name ?? "未关联规则"
    }, {
        label: "绑定",
        value: e.proxy_display ?? "-"
    }, {
        label: "事件类型",
        value: e.event_type
    }, {
        label: "创建时间",
        value: Ml(e.created_at)
    }, {
        label: "队列 ID",
        value: e.queue_id ?? "队列已删除"
    }];
    return e.message && t.push({
        label: "日志",
        value: e.message,
        tone: e.outcome === "failed" ? "error" : "default"
    }), t
}
function sp(e:OnboardingRule) {
    const t = [];
    if (e.min_available_accounts !== null && t.push(`可用账号 ${q0(e.available_accounts_operator??"lt")} ${e.min_available_accounts}`), e.min_rpm !== null && t.push(`全局 RPM ${q0(e.rpm_operator??"gt")} ${e.min_rpm}`), e.request_concurrency !== null && t.push(`全局并发 ${q0(e.request_concurrency_operator??"gt")} ${e.request_concurrency}`), t.length === 0) return "未设置触发条件";
    const r = t.join(e.condition_mode === "all" ? " 且 " : " 或 ");
    return `${t.length>1?`（${r}）`:r} 且待上号 ≥ ${e.batch_size} · 每 ${e.check_interval_seconds??60} 秒检测`
}
function ip(e:OnboardingRule) {
    const t = e.cc_template_id ? "指定模板" : "默认模板";
    return `${e.batch_size} 个 · ${v6(e.proxy_mode)} · ${t}`
}
function ap(e:OnboardingRule) {
    const t = e.group_ids!.length > 0 ? `${e.group_ids!.length} 个分组` : "不指定分组",
        r = String(e.account_policy!.account_type ?? "max"),
        s = String(e.account_policy!.max_rpm ?? 60);
    return `${t} · ${r} · 单账号 RPM ${s}`
}
function Uv(e:OnboardingRule, t:boolean) {
    return e.enabled ? t ? "规则已启用" : "已启用（执行器关闭）" : "规则已停用"
}
function Cte(e:OnboardingRuleDraft) {
    const t = (o:string, u:number, d:number) => {
            if (!/^\d+$/.test(o.trim())) return !1;
            const h = Number(o);
            return Number.isSafeInteger(h) && h >= u && h <= d
        },
        r = e.name.trim(),
        s = e.min_available_accounts.trim(),
        i = e.min_rpm.trim(),
        a = e.request_concurrency.trim();
    return !r || r.length > 80 || !s && !i && !a || !t(e.check_interval_seconds, 10, 86400) || s && !t(s, 0, Number.MAX_SAFE_INTEGER) || i && !t(i, 0, Number.MAX_SAFE_INTEGER) || a && !t(a, 0, Number.MAX_SAFE_INTEGER) || !t(e.batch_size, 1, 500) ? !1 : e.proxy_mode !== "manual" || e.manual_proxy_id.length > 0
}
function wte(e:OnboardingRuleDraft): OnboardingTaskPayload {
    return {
        name: e.name.trim() || "Claude SK 自动上号",
        enabled: e.enabled,
        condition_mode: e.condition_mode!,
        check_interval_seconds: Math.max(10, Math.min(86400, Number(e.check_interval_seconds) || 60)),
        available_accounts_operator: e.available_accounts_operator,
        min_available_accounts: I0(e.min_available_accounts),
        rpm_operator: e.rpm_operator,
        min_rpm: I0(e.min_rpm),
        request_concurrency_operator: e.request_concurrency_operator,
        request_concurrency: I0(e.request_concurrency),
        batch_size: Math.max(1, Math.min(500, Number(e.batch_size) || 1)),
        proxy_mode: e.proxy_mode,
        manual_proxy_id: e.proxy_mode === "manual" && e.manual_proxy_id || null,
        test_proxies_before_run: e.test_proxies_before_run,
        cc_template_id: e.cc_template_id || null,
        group_ids: e.group_ids,
        account_policy: e.account_policy,
        account_options: e.account_options
    }
}
function fte(): OnboardingRuleDraft {
    return {
        id: null,
        name: "Claude SK 自动上号",
        enabled: !1,
        condition_mode: "all",
        check_interval_seconds: "60",
        available_accounts_operator: "lt",
        min_available_accounts: "10",
        rpm_operator: "gt",
        min_rpm: "",
        request_concurrency_operator: "gt",
        request_concurrency: "",
        batch_size: "1",
        proxy_mode: "direct",
        manual_proxy_id: "",
        test_proxies_before_run: !1,
        cc_template_id: "",
        group_ids: [],
        account_policy: eN,
        account_options: La
    }
}
function rp(e:string, t:number, r:number) {
    if (!/^\d+$/.test(e.trim())) return !1;
    const s = Number(e);
    return Number.isSafeInteger(s) && s >= t && s <= r
}
function mte(e:OnboardingRuleDraft) {
    const t = e.name.trim();
    return t ? t.length > 80 ? "规则名称不能超过 80 个字符" : rp(e.check_interval_seconds, 10, 86400) ? !e.min_available_accounts.trim() && !e.min_rpm.trim() && !e.request_concurrency.trim() ? "至少启用一个触发条件" : e.min_available_accounts.trim() && !rp(e.min_available_accounts, 0, Number.MAX_SAFE_INTEGER) ? "可用账号阈值必须是非负整数" : e.min_rpm.trim() && !rp(e.min_rpm, 0, Number.MAX_SAFE_INTEGER) ? "RPM 阈值必须是非负整数" : e.request_concurrency.trim() && !rp(e.request_concurrency, 0, Number.MAX_SAFE_INTEGER) ? "全局并发阈值必须是非负整数" : rp(e.batch_size, 1, 500) ? e.proxy_mode === "manual" && !e.manual_proxy_id ? "指定代理模式下必须选择代理" : null : "每次上号数量必须是 1-500 的整数" : "检测间隔必须是 10-86400 秒的整数" : "请输入规则名称"
}
function pte(e:OnboardingRule): OnboardingRuleDraft {
    return {
        id: e.id,
        name: e.name,
        enabled: e.enabled,
        condition_mode: e.condition_mode!,
        check_interval_seconds: String(e.check_interval_seconds ?? 60),
        available_accounts_operator: e.available_accounts_operator ?? "lt",
        min_available_accounts: e.min_available_accounts === null ? "" : String(e.min_available_accounts),
        rpm_operator: e.rpm_operator ?? "gt",
        min_rpm: e.min_rpm === null ? "" : String(e.min_rpm),
        request_concurrency_operator: e.request_concurrency_operator ?? "gt",
        request_concurrency: e.request_concurrency === null ? "" : String(e.request_concurrency),
        batch_size: String(e.batch_size),
        proxy_mode: e.proxy_mode,
        manual_proxy_id: e.manual_proxy_id ?? "",
        test_proxies_before_run: e.test_proxies_before_run,
        cc_template_id: e.cc_template_id ?? "",
        group_ids: e.group_ids ?? [],
        account_policy: dte(e.account_policy) ? e.account_policy : eN,
        account_options: hte(e.account_options)
    }
}
function xte(e:AccountPolicy, t:string, r:number) {
    const s = Number(e[t] ?? r);
    return Number.isFinite(s) ? String(s) : String(r)
}
function gte(e:ImportProxy) {
    return [e.name, e.host, e.display_url, e.username ?? "", ...e.bound_accounts!.map(t => t.name)].join(" ").toLowerCase()
}
function iS(e:ImportProxy) {
    const t = e.bound_account_count ?? 0,
        r = e.bound_account_limit ?? 0;
    return r > 0 ? `${t}/${r}` : `${t}`
}
function vte(e:ImportProxy[], t:string, r:string|null, s:boolean) {
    const i = t.trim().toLowerCase(),
        a = e.filter(u => !i || gte(u).includes(i)).filter(u => !s || u.id !== r).filter(u => u.bound_account_limit <= 0 || u.bound_account_count < u.bound_account_limit),
        [o] = [...a].sort((u, d) => u.bound_account_count !== d.bound_account_count ? u.bound_account_count - d.bound_account_count : u.weight !== d.weight ? d.weight - u.weight : u.created_at.localeCompare(d.created_at));
    return o ?? null
}
function s6(e:string) {
    const t = new Set,
        r:SessionKeyEntry[] = [];
    return Qk(e).forEach((s, i) => {
        const a = s.trim();
        if (!a) return;
        const o = t.has(a);
        t.add(a), r.push({
            sourceIndex: i,
            lineNumber: i + 1,
            value: a,
            duplicate: o
        })
    }), r
}
function XZ(e:string) {
    return s6(e).filter(t => !t.duplicate).map(t => t.value)
}
function QZ(e:string, t:number, r:string) {
    const s = Qk(e);
    return t < 0 || t >= s.length ? e : (s[t] = r.replace(/[\r\n]+/g, "").trim(), s.join(`
`))
}
function ZZ(e:string, t:number) {
    const r = Qk(e);
    return t < 0 || t >= r.length ? e : (r.splice(t, 1), r.join(`
`))
}
function mT(e:OnboardingQueueItem|null): OnboardingConfig {
    const t = Qj(e?.config) ? e.config : {};
    return {
        proxy_mode: YZ(t.proxy_mode),
        manual_proxy_id: typeof t.manual_proxy_id == "string" ? t.manual_proxy_id : null,
        assigned_proxy_id: typeof t.assigned_proxy_id == "string" ? t.assigned_proxy_id : null,
        test_proxies_before_run: t.test_proxies_before_run === !0,
        cc_template_id: typeof t.cc_template_id == "string" ? t.cc_template_id : null,
        group_ids: Array.isArray(t.group_ids) ? t.group_ids.map(String) : [],
        account_policy: Qj(t.account_policy) ? t.account_policy : Xk,
        account_options: n6(t.account_options)
    }
}
function pT(): OnboardingRuleDraft {
    return {
        id: null,
        name: "Claude SK 自动上号",
        enabled: !1,
        condition_mode: "all",
        check_interval_seconds: "60",
        available_accounts_operator: "lt",
        min_available_accounts: "10",
        rpm_operator: "gt",
        min_rpm: "",
        request_concurrency_operator: "gt",
        request_concurrency: "",
        batch_size: "1",
        proxy_mode: "direct",
        manual_proxy_id: "",
        test_proxies_before_run: !1,
        cc_template_id: "",
        group_ids: [],
        account_policy: Xk,
        account_options: La
    }
}
function eee(e:OnboardingRule): OnboardingRuleDraft {
    return {
        id: e.id,
        name: e.name,
        enabled: e.enabled,
        condition_mode: e.condition_mode!,
        check_interval_seconds: String(e.check_interval_seconds ?? 60),
        available_accounts_operator: e.available_accounts_operator ?? "lt",
        min_available_accounts: e.min_available_accounts === null ? "" : String(e.min_available_accounts),
        rpm_operator: e.rpm_operator ?? "gt",
        min_rpm: e.min_rpm === null ? "" : String(e.min_rpm),
        request_concurrency_operator: e.request_concurrency_operator ?? "gt",
        request_concurrency: e.request_concurrency === null ? "" : String(e.request_concurrency),
        batch_size: String(e.batch_size),
        proxy_mode: e.proxy_mode,
        manual_proxy_id: e.manual_proxy_id ?? "",
        test_proxies_before_run: e.test_proxies_before_run,
        cc_template_id: e.cc_template_id ?? "",
        group_ids: e.group_ids ?? [],
        account_policy: Qj(e.account_policy) ? e.account_policy : Xk,
        account_options: n6(e.account_options)
    }
}
function I0(e:string) {
    const t = e.trim();
    if (!t) return null;
    const r = Number(t);
    return Number.isFinite(r) && r >= 0 ? Math.round(r) : null
}
const eN = {
    account_type: "max",
    weight: 10,
    max_rpm: 60,
    max_tpm: 8e6,
    max_concurrent: 5,
    max_sessions: 100,
    session_ttl_seconds: 3600,
    cooldown_seconds: 60,
    max_retries: 2,
    max_daily_req: 0,
    max_daily_tok: 0,
    max_daily_cost: 0
};
function dte(e:unknown): e is JsonObject {
    return !!e && typeof e == "object" && !Array.isArray(e)
}
function hte(e:unknown) {
    return zd(e)
}
function Qk(e:string) {
    return e.replace(/\r\n?/g, `
`).split(`
`)
}
function Qj(e:unknown): e is JsonObject {
    return !!e && typeof e == "object" && !Array.isArray(e)
}
function YZ(e:unknown) {
    return e === "manual" || e === "auto" || e === "direct" ? e : "direct"
}
function n6(e:unknown) {
    return zd(e)
}
const Xk = {
    account_type: "max",
    weight: 10,
    max_rpm: 60,
    max_tpm: 8e6,
    max_concurrent: 5,
    max_sessions: 100,
    session_ttl_seconds: 3600,
    cooldown_seconds: 60,
    max_retries: 2,
    max_daily_req: 0,
    max_daily_tok: 0,
    max_daily_cost: 0
};
return {tN,yte,G0,q0,AT,TT,Ml,v6,K0,Up,PT,MT,bte,aS,LT,sp,ip,ap,Uv,Cte,wte,fte,rp,mte,pte,xte,gte,iS,vte,s6,XZ,QZ,ZZ,mT,pT,eee,I0,eN,dte,hte,Qk,Qj,YZ,n6,Xk,g6,np,ET,DT,OT};
}
