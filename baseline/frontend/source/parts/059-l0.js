function l0(e, t, r, s = {}) {
    return new Promise(i => {
        const a = {
            id: ++k9,
            kind: e,
            title: t,
            body: r,
            okLabel: s.okLabel ?? (e === "alert" ? "知道了" : "确定"),
            cancelLabel: s.cancelLabel ?? "取消",
            danger: !!s.danger,
            initial: s.initial,
            resolve: i
        };
        hy.push(a), d4()
    })
}
const At = {
    alert(e, t = {}) {
        return l0("alert", t.title ?? "提示", e, t)
    },
    confirm(e, t = {}) {
        return l0("confirm", t.title ?? "请确认", e, t)
    },
    prompt(e, t = {}) {
        return l0("prompt", t.title ?? "输入", e, t)
    }
};

function N9() {
    const [e, t] = p.useState([]);
    return p.useEffect(() => {
        const r = s => t(s);
        return rj.add(r), r([...hy]), () => {
            rj.delete(r)
        }
    }, []), e
}

function rl(e) {
    const t = hy.shift();
    t && t.resolve(e), d4()
}

