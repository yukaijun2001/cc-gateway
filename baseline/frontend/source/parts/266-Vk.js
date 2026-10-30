function Vk({
    onFinished: e,
    resumeLatest: t = !0
} = {}) {
    const [r, s] = p.useState(null), [i, a] = p.useState(!1), [o, u] = p.useState(!1), d = p.useRef(e);
    p.useEffect(() => {
        d.current = e
    }, [e]);
    const h = p.useRef(null),
        m = p.useCallback(b => {
            s(b), b && so(b) && (h.current = b.id)
        }, []);
    p.useEffect(() => {
        if (!t) return;
        let b = !1;
        return Q(`${Hp}/latest`).then(y => {
            !b && so(y.run) && m(y.run)
        }).catch(() => {}), () => {
            b = !0
        }
    }, [t, m]);
    const x = so(r) ? r.id : null;
    p.useEffect(() => {
        if (!x) return;
        let b = !1;
        const y = window.setInterval(() => {
            Q(`${Hp}/${x}?limit=1`).then(j => {
                var k;
                b || (s(j.run), !so(j.run) && h.current === j.run.id && (h.current = null, u(!1), (k = d.current) == null || k.call(d, j.run)))
            }).catch(() => {})
        }, WZ);
        return () => {
            b = !0, window.clearInterval(y)
        }
    }, [x]);
    const g = p.useCallback(async (b, y = Hp) => {
            var j, k;
            a(!0);
            try {
                const D = await Q(y, {
                    method: "POST",
                    body: JSON.stringify(b)
                });
                return m(D.run), so(D.run) || (j = d.current) == null || j.call(d, D.run), D.run
            } catch (D) {
                const O = D instanceof Ia && D.status === 409 ? (k = D.detail) == null ? void 0 : k.run : void 0;
                throw O ? (m(O), new Error("已有进行中的代理测试任务，已显示其进度")) : D
            } finally {
                a(!1)
            }
        }, [m]),
        B = p.useCallback(async () => {
            var b;
            if (!(!r || !so(r))) {
                u(!0);
                try {
                    const y = await Q(`${Hp}/${r.id}/cancel`, {
                        method: "POST",
                        body: "{}"
                    });
                    s(y.run), !so(y.run) && h.current === y.run.id && (h.current = null, u(!1), (b = d.current) == null || b.call(d, y.run))
                } catch (y) {
                    throw u(!1), y
                }
            }
        }, [r]),
        _ = p.useCallback(() => {
            so(r) || s(null)
        }, [r]);
    return {
        run: r,
        active: so(r),
        starting: i,
        stopping: o,
        start: g,
        stop: B,
        dismiss: _
    }
}

