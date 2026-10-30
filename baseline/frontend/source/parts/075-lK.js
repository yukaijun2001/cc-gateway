function lK({
    value: e,
    onChange: t,
    onComplete: r,
    disabled: s
}) {
    const i = p.useRef([]),
        a = e.padEnd(6, "").slice(0, 6).split(""),
        o = (h, m) => {
            var x, g, B;
            if (m.key === "Backspace") {
                if (m.preventDefault(), a[h] && a[h] !== "") {
                    const _ = [...a];
                    _[h] = "", t(_.join(""))
                } else if (h > 0) {
                    const _ = [...a];
                    _[h - 1] = "", t(_.join("")), (x = i.current[h - 1]) == null || x.focus()
                }
            } else m.key === "Enter" && e.replace(/\s/g, "").length === 6 ? r() : m.key === "ArrowLeft" && h > 0 ? (g = i.current[h - 1]) == null || g.focus() : m.key === "ArrowRight" && h < 5 && ((B = i.current[h + 1]) == null || B.focus())
        },
        u = (h, m) => {
            var _;
            const x = m.target.value.replace(/\D/g, "").slice(-1);
            if (!x) return;
            const g = [...a];
            g[h] = x;
            const B = g.join("");
            t(B), h < 5 && ((_ = i.current[h + 1]) == null || _.focus()), B.replace(/\s/g, "").length === 6 && setTimeout(r, 50)
        },
        d = h => {
            var x;
            h.preventDefault();
            const m = h.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
            m.length > 0 && (t(m), (x = i.current[Math.min(m.length, 5)]) == null || x.focus(), m.length === 6 && setTimeout(r, 50))
        };
    return n.jsx("div", {
        className: "flex gap-2 justify-center",
        onPaste: d,
        children: [0, 1, 2, 3, 4, 5].map(h => {
            var m;
            return n.jsx("input", {
                ref: x => {
                    i.current[h] = x
                },
                type: "text",
                inputMode: "numeric",
                maxLength: 1,
                disabled: s,
                value: ((m = a[h]) == null ? void 0 : m.trim()) || "",
                onChange: x => u(h, x),
                onKeyDown: x => o(h, x),
                onFocus: x => x.target.select(),
                className: `w-[46px] h-[54px] text-center text-[22px] font-semibold rounded-xl border-2 border-[var(--color-gray-5)] outline-none transition-all duration-200 bg-card
            focus:border-[var(--primary)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--primary)_20%,transparent)]
            disabled:opacity-40`,
                style: {
                    fontVariantNumeric: "tabular-nums"
                }
            }, h)
        })
    })
}

