function Lbe() {
    return p.useEffect(() => {
        let e = !0;
        const t = () => {
            g4().then(r => {
                e && iK(r)
            })
        };
        return t(), window.addEventListener("console-identifier-updated", t), () => {
            e = !1, window.removeEventListener("console-identifier-updated", t)
        }
    }, []), n.jsxs(v9, {
        children: [n.jsx(Mbe, {}), n.jsx(D9, {})]
    })
}(function() {
    const e = localStorage.getItem("cc.theme") || "system";
    (e === "dark" || e === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches) && document.documentElement.classList.add("dark")
})();
y7.createRoot(document.getElementById("root")).render(n.jsx(p.StrictMode, {
    children: n.jsx(Lbe, {})
}));