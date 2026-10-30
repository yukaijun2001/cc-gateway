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
const Tne = [{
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
        key: "smtp_from",
        label: "发件人地址",
        placeholder: "noreply@example.com",
        className: "w-[260px]"
    }],
    Pne = [{
        key: "docker_machine_auth_code",
        label: "全局机器码",
        placeholder: "6 位 0-9 / A-Z",
        hint: "留空 = 不启用；账号可单独覆盖",
        className: "w-[220px]"
    }],
    Mne = [{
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
    Lne = [{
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
    Rne = [{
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

function DP(e) {
    if (!e) return ["magic_code"];
    try {
        const t = JSON.parse(e);
        if (!Array.isArray(t)) return ["magic_code"];
        const r = t.filter(s => oS.includes(s));
        return r.length > 0 ? [...new Set(r)] : ["magic_code"]
    } catch {
        return ["magic_code"]
    }
}

function OP(e) {
    return e === "errors_only" || e === "errors_only_no_success" || e === "basic" || e === "always" || e === "full" ? e : cS
}

function cu(e, t) {
    if (e === void 0) return t;
    const r = e.trim().toLowerCase();
    return ["true", "1", "yes", "on", "enabled"].includes(r) ? !0 : ["false", "0", "no", "off", "disabled"].includes(r) ? !1 : t
}

function AP(e) {
    return e === "reject" || e === "fill_false" || e === "passthrough" ? e : dS
}

function Ine(e) {
    const t = e.trim();
    if (t === "") return null;
    const r = Number(t);
    return !Number.isInteger(r) || r < 0 || r > uS ? null : r
}

function Fne(e) {
    const t = e.trim();
    if (t === "") return null;
    const r = Number(t);
    return !Number.isInteger(r) || r < M6 || r > L6 ? null : r
}

function TP(e) {
    return e === "fail_fast" ? "fail_fast" : "switch_account"
}

function PP(e, t) {
    if (e === void 0) return t ? sf : "0";
    const r = Number(e);
    return !Number.isInteger(r) || r < 0 || r > TB ? t ? sf : "0" : String(r)
}

function fs(e) {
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

function $ne(e) {
    if (!Number.isFinite(e) || e <= 0) return "—";
    const t = Math.floor(e / 86400),
        r = Math.floor(e % 86400 / 3600),
        s = Math.floor(e % 3600 / 60);
    return t > 0 ? `${t}d ${r}h` : r > 0 ? `${r}h ${s}m` : `${s}m`
}

function MP(e) {
    var t;
    return e ? typeof e.ok == "boolean" ? e.ok : e.status ? ["ok", "valid", "active"].includes(e.status) : ((t = e.lease) == null ? void 0 : t.status) === "active" : !1
}

function c1(e) {
    if (e instanceof Ia) {
        if (e.status === 401) return "登录已过期，请重新登录后查看授权状态";
        if (e.status === 403) return e.code === "license_invalid" ? "当前服务处于授权受限模式，授权诊断暂不可用" : "当前账号没有权限查看授权状态";
        if (e.code === "license_status_failed") return e.message || "授权状态读取失败"
    }
    return e instanceof Error ? e.message : "授权状态读取失败"
}

