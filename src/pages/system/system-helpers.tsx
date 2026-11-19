import * as p from 'react';
import {ApiError as Ia} from '../../api/client.ts';
import type {SystemLicenseStatus,SystemComponents,SystemField} from './system-types.ts';
function AB(e:SystemLicenseStatus|null) {
    var t, r;
    return ((t = e == null ? void 0 : e.machineRequestCode) == null ? void 0 : t.trim()) || ((r = e == null ? void 0 : e.machineFingerprint) == null ? void 0 : r.trim()) || ""
}

const SP = {
        always: "始终记录详细日志",
        errors_only: "仅错误记录详细日志",
        errors_only_no_success: "仅错误记录详细日志，不记录成功日志",
        basic: "仅基础日志",
        full: "完全详细（开发者模式，慎选）"
    },
    kP = {
        magic_code: "邮箱验证码 / 魔法链接",
        password_login: "密码登录",
        password_register: "密码注册"
    },
    oS = ["magic_code", "password_login", "password_register"],
    Nne = [1, 2, 4, 8, 12, 16, 24, 32, 48, 64],
    cS = "always",
    hp = "5",
    uS = 3650,
    s1 = !0,
    fp = "10",
    M6 = 1,
    L6 = 1440,
    mp = "1",
    i1 = 3,
    pp = "1",
    a1 = 3,
    l1 = "120",
    xp = "900",
    o1 = 1190,
    NP = !0,
    sf = "1",
    TB = 3,
    gp = "100",
    dS = "passthrough",
    Zv = !1,
    eB = !1,
    ou = "claude-haiku-4-5-20251001",
    Ene = {
        switch_account: "本次请求临时换号重试",
        fail_fast: "直接抛出异常"
    },
    EP = {
        reject: "拒绝缺省 stream",
        fill_false: "自动补 stream=false",
        passthrough: "原样放行"
    },
    Dne = "/api/subscription/notify",
    One = "/checkout/result";

function Ane() {
    const e = typeof window < "u" ? window.location.origin : "";
    return [{
        key: "epay_url",
        label: "网关地址",
        placeholder: "https://pay.example.com",
        className: "w-[280px]"
    }, {
        key: "epay_pid",
        label: "商户 PID",
        placeholder: "1000",
        className: "w-[160px]"
    }, {
        key: "epay_key",
        label: "商户密钥",
        type: "password",
        placeholder: "••••••",
        className: "w-[280px]"
    }, {
        key: "epay_notify_url",
        label: "异步通知 URL",
        hint: "留空则按网关地址自动拼接",
        placeholder: e + Dne,
        className: "w-[320px]"
    }, {
        key: "epay_return_url",
        label: "同步返回 URL",
        hint: "留空则按网关地址自动拼接",
        placeholder: e + One,
        className: "w-[320px]"
    }]
}

const Tne:SystemField[] = [{
        key: "smtp_host",
        label: "SMTP 主机",
        placeholder: "smtp.example.com",
        className: "w-[260px]"
    }, {
        key: "smtp_port",
        label: "端口",
        placeholder: "587",
        defaultValue: "587",
        className: "w-[120px]"
    }, {
        key: "smtp_secure",
        label: "SSL/TLS",
        type: "select",
        defaultValue: "false",
        className: "w-[140px]",
        options: [{
            value: "false",
            label: "否 (STARTTLS)"
        }, {
            value: "true",
            label: "是 (465)"
        }]
    }, {
        key: "smtp_user",
        label: "用户名",
        placeholder: "user@example.com",
        className: "w-[260px]"
    }, {
        key: "smtp_pass",
        label: "密码",
        type: "password",
        placeholder: "••••••",
        className: "w-[220px]"
    }, {
        key: "smtp_from_name",
        label: "发件人名称",
        placeholder: "Claude Gateway",
        hint: "收件箱左上角显示的名称，留空则只显示邮箱",
        className: "w-[260px]"
    }, {
        key: "smtp_from",
        label: "发件人地址",
        placeholder: "noreply@example.com",
        className: "w-[260px]"
    }],
    Pne:SystemField[] = [{
        key: "docker_machine_auth_code",
        label: "全局机器码",
        placeholder: "6 位 0-9 / A-Z",
        hint: "留空 = 不启用；账号可单独覆盖",
        className: "w-[220px]"
    }],
    Mne:SystemField[] = [{
        key: "docker_credential_mode",
        label: "凭证模式",
        type: "select",
        defaultValue: "managed",
        className: "w-[220px]",
        options: [{
            value: "managed",
            label: "网关托管（默认）"
        }, {
            value: "standalone",
            label: "容器自持"
        }]
    }],
    Lne:SystemField[] = [{
        key: "claude_subscription_admission_policy",
        label: "允许上号的订阅",
        type: "select",
        defaultValue: "unrestricted",
        className: "w-full sm:w-[320px]",
        options: [{
            value: "unrestricted",
            label: "不限（默认）"
        }, {
            value: "block_pro",
            label: "不支持 Pro 订阅"
        }, {
            value: "block_pro_except_rt",
            label: "不支持 Pro，RT 导入不限制"
        }, {
            value: "allow_unverified",
            label: "支持 Pro，不强制获取套餐"
        }]
    }],
    Rne:SystemField[] = [{
        key: "vendor_account_policy_access",
        label: "供应商账号策略（全局默认）",
        type: "select",
        defaultValue: "hidden",
        className: "w-[220px]",
        hint: "没单独设置过的供应商管理员和独立供应商按这一档；子供应商默认跟随上级。可在「供应商」页按人调整。",
        options: [{
            value: "hidden",
            label: "不可见（默认）"
        }, {
            value: "view",
            label: "只能查看"
        }, {
            value: "edit",
            label: "可查看和调整"
        }]
    }];

function DP(e:unknown) {
    if (!e) return ["magic_code"];
    try {
        const t = JSON.parse(e as string);
        if (!Array.isArray(t)) return ["magic_code"];
        const r = t.filter(s => oS.includes(s));
        return r.length > 0 ? [...new Set(r)] : ["magic_code"]
    } catch {
        return ["magic_code"]
    }
}

function OP(e:unknown) {
    return e === "errors_only" || e === "errors_only_no_success" || e === "basic" || e === "always" || e === "full" ? e : "basic"
}

function cu(e:unknown, t:boolean) {
    if (e === void 0) return t;
    const r = (e as string).trim().toLowerCase();
    return ["true", "1", "yes", "on", "enabled"].includes(r) ? !0 : ["false", "0", "no", "off", "disabled"].includes(r) ? !1 : t
}

function AP(e:unknown) {
    return e === "reject" || e === "fill_false" || e === "passthrough" ? e : dS
}

function Ine(e:string) {
    const t = e.trim();
    if (t === "") return null;
    const r = Number(t);
    return !Number.isInteger(r) || r < 0 || r > uS ? null : r
}

function Fne(e:string) {
    const t = e.trim();
    if (t === "") return null;
    const r = Number(t);
    return !Number.isInteger(r) || r < M6 || r > L6 ? null : r
}

function TP(e:unknown) {
    return e === "fail_fast" ? "fail_fast" : "switch_account"
}

function PP(e:unknown, t:boolean) {
    if (e === void 0) return t ? sf : "0";
    const r = Number(e);
    return !Number.isInteger(r) || r < 0 || r > TB ? t ? sf : "0" : String(r)
}

function fs(e?:string|number|null) {
    if (!e) return "—";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? e : t.toLocaleString("zh-CN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    })
}

function $ne(e:number|undefined) {
    if (!Number.isFinite(e) || e! <= 0) return "—";
    const t = Math.floor(e! / 86400),
        r = Math.floor(e! % 86400 / 3600),
        s = Math.floor(e! % 3600 / 60);
    return t > 0 ? `${t}d ${r}h` : r > 0 ? `${r}h ${s}m` : `${s}m`
}

function MP(e:SystemLicenseStatus|null) {
    var t;
    return e ? typeof e.ok == "boolean" ? e.ok : e.status ? ["ok", "valid", "active"].includes(e.status) : ((t = e.lease) == null ? void 0 : t.status) === "active" : !1
}

function c1(e:unknown) {
    if (e instanceof Ia) {
        if (e.status === 401) return "登录已过期，请重新登录后查看授权状态";
        if (e.status === 403) return e.code === "license_invalid" ? "当前服务处于授权受限模式，授权诊断暂不可用" : "当前账号没有权限查看授权状态";
        if (e.code === "license_status_failed") return e.message || "授权状态读取失败"
    }
    return e instanceof Error ? e.message : "授权状态读取失败"
}

function vx(e:SystemLicenseStatus, t:"users"|"accounts") {
    var i, a;
    const r = e.limits;
    if (r) {
        const o = t === "users" ? r.maxUsers : r.maxAccounts,
            u = t === "users" ? r.max_users : r.max_accounts,
            d = r[t] ?? o ?? u;
        if (typeof d == "number" && Number.isFinite(d)) return d
    }
    const s = t === "users" ? (i = e.lease) == null ? void 0 : i.max_users : (a = e.lease) == null ? void 0 : a.max_accounts;
    return typeof s == "number" && Number.isFinite(s) ? s : null
}

function hS(e:SystemLicenseStatus, t:"users"|"accounts") {
    var s;
    const r = (s = e.counts) == null ? void 0 : s[t];
    return typeof r == "number" && Number.isFinite(r) ? r : 0
}

function LP(e:SystemLicenseStatus, t:"users"|"accounts") {
    var i;
    const r = (i = e.overage) == null ? void 0 : i[t];
    if (typeof r == "boolean") return r;
    if (typeof r == "number") return r > 0;
    const s = vx(e, t);
    return s != null && hS(e, t) > s
}

function RP(e:number, t:number|null) {
    return `${e} / ${t??"—"}`
}

function fS(e:unknown) {
    return e === "online" ? "在线授权" : e === "offline" ? "离线授权" : "未知"
}

function mS(e:unknown) {
    return e === "online" ? "在线签名" : e === "offline" ? "离线签名" : e === "lease" ? "在线租约" : "—"
}

function R6(e:SystemLicenseStatus) {
    return e.mode === "offline" ? e.licenseFile ? `显式离线授权文件：${e.licenseFile}` : "显式离线授权文件：—" : e.mode === "online" ? e.licenseServerUrl ? `在线授权服务器：${e.licenseServerUrl}` : "在线授权服务器：由运行时配置提供" : e.licenseServerUrl ? `在线授权服务器：${e.licenseServerUrl}` : e.licenseFile ? `本地离线授权文件：${e.licenseFile}` : "运行时配置：—"
}

function Hne(e:SystemLicenseStatus|null) {
    var t, r, s, i, a, o;
    return e ? [`授权方式: ${fS(e.mode)}`, `签名类型: ${mS(e.licenseType)}`, `授权来源: ${R6(e)}`, `签名版本: ${e.licenseVersion??"—"}`, `实例: ${((t=e.lease)==null?void 0:t.instance_id)??"—"}`, `客户: ${((r=e.lease)==null?void 0:r.customer_id)??"—"}`, `应用: ${e.applicationId??"—"}`, `机器码: ${AB(e)||"—"}`, `机器指纹: ${e.machineFingerprint??"—"}`, `Key ID: ${e.keyId??"—"}`, `用户额度: ${((s=e.counts)==null?void 0:s.users)??0} / ${vx(e,"users")??"—"}`, `账号额度: ${((i=e.counts)==null?void 0:i.accounts)??0} / ${vx(e,"accounts")??"—"}`, `签发时间: ${fs(((a=e.lease)==null?void 0:a.issued_at)??null)}`, `到期时间: ${fs(((o=e.lease)==null?void 0:o.expires_at)??null)}`].join(`
`) : ""
}

function IP(e:SystemLicenseStatus|null) {
    var r, s;
    const t = e == null ? void 0 : e.gatewayReload;
    return ((s = (r = t == null ? void 0 : t.detail) == null ? void 0 : r.license) == null ? void 0 : s.modelPricing) ?? null
}

function Une(e:unknown) {
    return e === "ok" ? "ok" : e === "warn" ? "warn" : e === "error" ? "err" : "mute"
}

function zne(e:unknown) {
    return e === "ok" ? "正常" : e === "warn" ? "需检查" : e === "error" ? "异常" : "未配置"
}

function Gne(e:SystemComponents["components"][number]) {
    if (!e.metrics) return null;
    if (e.key === "tls_profiles") {
        const t = e.metrics.profile_count ?? 0,
            r = e.metrics.bound_template_count ?? 0,
            s = e.metrics.default_profile || "—";
        return `profiles ${t} · bound ${r} · default ${s}`
    }
    return null
}

function vp({
    label: e,
    value: t,
    sub: r,
    tone: s = ""
}: {label:string;value?:p.ReactNode;sub?:p.ReactNode;tone?:string}) {
    const i = s === "ok" ? "text-[var(--ok)]" : s === "warn" ? "text-[var(--warn)]" : s === "err" ? "text-[var(--err)]" : "";
    return <div className={"min-w-0 bg-[var(--surface)] border border-[var(--rule)] p-3.5 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"text-[12px] text-[var(--ink-3)]"}>{e}</div>}{<div className={`font-semibold leading-tight mt-1 tabular-nums break-words ${i}`}>{t}</div>}{r && <div className={"text-[12.5px] text-[var(--ink-3)] mt-0.5 break-words"}>{r}</div>}</div>
}
export {AB,SP,kP,oS,Nne,cS,hp,uS,s1,fp,M6,L6,mp,i1,pp,a1,l1,xp,o1,NP,sf,TB,gp,dS,Zv,eB,ou,Ene,EP,Dne,One,Ane,Tne,Pne,Mne,Lne,Rne,DP,OP,cu,AP,Ine,Fne,TP,PP,fs,$ne,MP,c1,vx,hS,LP,RP,fS,mS,R6,Hne,IP,Une,zne,Gne,vp};
