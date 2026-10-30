function OA({
    kind: e,
    disabled: t,
    loading: r,
    onClick: s
}) {
    const i = e === "alipay",
        a = i ? "#1677FF" : "#07C160",
        o = i ? "A" : "W",
        u = i ? "支付宝" : "微信支付",
        d = i ? "推荐使用支付宝 App 或网页支付" : "使用微信扫码或 H5 支付",
        h = i ? "hover:border-[var(--color-blue)]" : "hover:border-[var(--color-green)]";
    return n.jsxs("button", {
        type: "button",
        onClick: s,
        disabled: t,
        className: `group flex items-center gap-4 rounded-[12px] border border-border bg-card px-5 py-4 text-left transition ${h} hover:shadow-[var(--shadow-pop)] disabled:cursor-not-allowed disabled:opacity-60`,
        children: [n.jsx("div", {
            className: "flex h-11 w-11 flex-none items-center justify-center rounded-[10px] text-[20px] font-bold text-white",
            style: {
                backgroundColor: a
            },
            children: o
        }), n.jsxs("div", {
            className: "min-w-0 flex-1",
            children: [n.jsx("div", {
                className: "text-[15px] font-semibold text-foreground",
                children: r ? "正在跳转支付…" : u
            }), n.jsx("div", {
                className: "mt-0.5 truncate text-[12px] text-muted-foreground",
                children: r ? "请稍候，不要关闭页面" : d
            })]
        }), n.jsx("div", {
            className: "flex-none text-[18px] text-[var(--color-gray-4)] transition group-hover:text-foreground",
            "aria-hidden": !0,
            children: "→"
        })]
    })
}
const bv = "bg-card rounded-[14px] shadow-[var(--shadow-elev)]",
    Cv = 3,
    wv = 4,
    eJ = {
        monthly: "月卡",
        daily: "日卡",
        per_use: "次卡"
    };

function h0(e, t = "CNY") {
    const r = Number(e ?? 0);
    return `${t==="USD"?"$ ":"¥ "}${r.toFixed(2)}`
}

function tJ(e) {
    return e ? new Date(e).toLocaleString("zh-CN") : "—"
}

function rJ(e) {
    return e ? new Date(e).toLocaleDateString("zh-CN") : "不过期"
}

function nJ(e) {
    return e ? e === "TRADE_CLOSED" ? "订单已关闭" : e === "WAIT_BUYER_PAY" ? "尚未完成支付" : `交易未成功 (trade_status: ${e})` : "交易未成功"
}

function sJ() {
    return n.jsx("div", {
        className: "w-12 h-12 border-4 border-muted border-t-[var(--color-blue)] rounded-full animate-spin"
    })
}

