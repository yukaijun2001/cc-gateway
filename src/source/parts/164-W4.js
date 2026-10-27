function W4(e, t, r, s) {
    const i = `${t}:${e.join(",")}`,
        a = p.useRef(s),
        [o, u] = p.useState(null);
    p.useEffect(() => {
        if (!r) return;
        const h = s !== a.current;
        a.current = s;
        let m = !1;
        const x = new AbortController;
        return u(B => ({
            key: i,
            value: (B == null ? void 0 : B.key) === i ? B.value : null,
            loading: !0,
            error: "",
            message: ""
        })), (async () => {
            try {
                const B = new URLSearchParams({
                    ids: e.join(","),
                    ...h ? {
                        refresh: "1"
                    } : {}
                });
                t && B.set("owner", t);
                const _ = await Q(`/admin/oauth-accounts/model-usage?${B}`, {
                    signal: x.signal
                });
                m || u({
                    key: i,
                    value: _,
                    loading: !1,
                    error: "",
                    message: h ? "已获取可用统计，数据时间见下方。" : ""
                })
            } catch (B) {
                m || u(_ => ({
                    key: i,
                    value: (_ == null ? void 0 : _.key) === i ? _.value : null,
                    loading: !1,
                    error: B instanceof Error ? B.message : "用量获取失败，请稍后手动重试",
                    message: ""
                }))
            }
        })(), () => {
            m = !0, x.abort()
        }
    }, [i, r, s]);
    const d = r && (o == null ? void 0 : o.key) === i ? o : null;
    return {
        ...(d == null ? void 0 : d.value) ?? {
            accounts: {},
            summary: null,
            generated_at: null
        },
        loading: r && (!d || d.loading),
        error: (d == null ? void 0 : d.error) ?? "",
        message: (d == null ? void 0 : d.message) ?? ""
    }
}

function Mk(e) {
    const t = yl(e);
    return {
        canEditOwner: t,
        canSwitchBackend: t,
        groupSelectionRequired: si(e),
        canToggleGlobalProxySwitch: t
    }
}

function _V(e, t) {
    return Mk(e).groupSelectionRequired ? t.length > 0 ? null : "账号至少需要绑定一个分组" : null
}

function c3(e) {
    return e ? {
        stepLabel: "策略",
        heading: "策略"
    } : {
        stepLabel: "分组",
        heading: "分组与伪装"
    }
}

