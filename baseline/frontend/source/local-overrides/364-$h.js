function $h({
    fields: e,
    onToast: t,
    saveLabel: r = "保存"
}) {
    const [s, i] = p.useState({}), [a, o] = p.useState({}), [u, d] = p.useState(!1), [smtpRecipient, setSmtpRecipient] = p.useState(""), [smtpStatus, setSmtpStatus] = p.useState(null), [smtpClearPassword, setSmtpClearPassword] = p.useState(false), isSmtp = e.some(field => field.key === "smtp_host"), h = p.useCallback(async () => {
        try {
            const g = isSmtp ? await Q("/admin/settings/smtp") : await Q("/admin/settings"),
                B = {};
            if (isSmtp) {
                B.smtp_host = g.host ?? ""; B.smtp_port = String(g.port ?? 587); B.smtp_secure = g.secure ? "true" : "false";
                B.smtp_user = g.username ?? ""; B.smtp_pass = ""; B.smtp_from = g.from ?? "";
                setSmtpStatus(g); setSmtpClearPassword(false); i(B); o(B); return
            }
            for (const _ of e) {
                const b = g.find(y => y.key === _.key);
                B[_.key] = (b == null ? void 0 : b.value) ?? _.defaultValue ?? ""
            }
            i(B), o(B)
        } catch (error) { t({ message: error instanceof Error ? error.message : "配置读取失败", tone: "err" }); }
    }, [isSmtp]);
    p.useEffect(() => {
        h()
    }, [h]);
    const m = smtpClearPassword || e.some(g => (s[g.key] ?? "") !== (a[g.key] ?? "")),
        x = async () => {
            d(!0);
            try {
                if (isSmtp) {
                    const result = await Q("/admin/settings/smtp", { method: "PUT", body: JSON.stringify({ host: s.smtp_host ?? "", port: s.smtp_port ?? "587", secure: (s.smtp_secure ?? "false") === "true", require_tls: true, username: s.smtp_user ?? "", password: s.smtp_pass ?? "", clear_password: smtpClearPassword, from: s.smtp_from ?? "" }) });
                    setSmtpStatus(result); i({ ...s, smtp_pass: "" }); o({ ...s, smtp_pass: "" });
                    t({ message: "SMTP 配置已加密保存", tone: "ok" }); await h(); return
                }
                const g = e.filter(B => (s[B.key] ?? "") !== (a[B.key] ?? ""));
                for (const B of g) await Q(`/admin/settings/${B.key}`, {
                    method: "PUT",
                    body: JSON.stringify({
                        value: s[B.key] ?? ""
                    })
                });
                o({
                    ...a,
                    ...Object.fromEntries(g.map(B => [B.key, s[B.key] ?? ""]))
                }), t({
                    message: "已保存",
                    tone: "ok"
                })
            } catch (g) {
                t({
                    message: g instanceof Error ? g.message : "保存失败",
                    tone: "err"
                })
            } finally {
                d(!1)
            }
        },
        testSmtp = async () => {
            d(!0);
            try {
                const result = await Q("/admin/settings/smtp/test", { method: "POST", body: JSON.stringify({ recipient: smtpRecipient || s.smtp_from || "" }) });
                t({ message: result.ok ? "测试邮件已被 SMTP 服务接受（不代表已进入收件箱）" : `测试邮件失败：${result.error || result.status}`, tone: result.ok ? "ok" : "err" });
            } catch (g) { t({ message: typeof g?.message === "string" ? g.message : "测试邮件失败", tone: "err" }); }
            finally { d(!1); }
        };
    return n.jsxs("div", {
        className: "border border-[var(--rule)] rounded p-4 space-y-4",
        children: [n.jsx("div", {
            className: "flex flex-wrap items-end gap-4",
            children: e.map(g => n.jsx(te, {
                label: g.label,
                hint: g.hint,
                className: g.className ?? "w-[240px]",
                children: g.type === "select" ? n.jsx(nt, {
                    value: s[g.key] ?? "",
                    onChange: B => i({
                        ...s,
                        [g.key]: B.target.value
                    }),
                    disabled: u,
                    children: (g.options ?? []).map(B => n.jsx("option", {
                        value: B.value,
                        children: B.label
                    }, B.value))
                }) : n.jsx(ge, {
                    type: g.type === "password" ? "password" : "text",
                    autoComplete: g.type === "password" ? "new-password" : "off",
                    value: s[g.key] ?? "",
                    onChange: B => i({
                        ...s,
                        [g.key]: B.target.value
                    }),
                    disabled: u,
                    placeholder: g.placeholder
                })
            }, g.key))
        }), isSmtp && n.jsxs("div", { className: "flex flex-wrap items-end gap-3", children: [n.jsx(te, { label: "测试收件地址", className: "w-[280px]", children: n.jsx(ge, { type: "email", value: smtpRecipient, onChange: event => setSmtpRecipient(event.target.value), placeholder: "留空则发送到发件人地址" }) }), n.jsx("span", { className: "text-[11px] text-[var(--ink-3)]", children: smtpStatus?.credentials_readable === false ? "SMTP 密码无法解密，请检查部署密钥或重新输入密码。" : smtpStatus?.password_configured ? "SMTP 密码已加密配置；密码框留空表示保留原密码。" : "未设置 SMTP 密码。" }), n.jsx(bi, { label: "清除密码（须同时清空用户名）", checked: smtpClearPassword, disabled: u, onChange: event => setSmtpClearPassword(event.target.checked) }), n.jsx(F, { disabled: u || !smtpStatus?.configured || m, onClick: () => void testSmtp(), children: "测试邮件" })] }), n.jsx("div", {
            className: "flex justify-end",
            children: n.jsx(F, {
                variant: "primary",
                disabled: u || !m,
                onClick: x,
                children: u ? "保存中…" : r
            })
        })]
    })
}
const T6 = ["harassment", "harassment/threatening", "hate", "hate/threatening", "illicit", "illicit/violent", "self-harm", "self-harm/intent", "self-harm/instructions", "sexual", "sexual/minors", "violence", "violence/graphic"],
    P6 = Object.fromEntries(T6.map(e => [e, {
        action: e === "violence" ? "log" : "block",
        threshold: null
    }])),
    _P = {
        enabled: !1,
        api_base_url: "https://api.openai.com",
        model: "omni-moderation-latest",
        endpoint: "/v1/moderations",
        has_api_key: !1,
        api_key_mask: null,
        policy_mode: "category_rules",
        contextual_relaxation_enabled: !0,
        category_rules: P6,
        updated_at: null
    };

