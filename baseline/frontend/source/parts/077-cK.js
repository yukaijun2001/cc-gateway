function cK() {
    return n.jsxs("span", {
        className: "relative inline-flex h-2 w-2 mx-0.5",
        children: [n.jsx("span", {
            className: "absolute inline-flex h-full w-full rounded-full bg-[var(--primary)] opacity-60",
            style: {
                animation: "ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite"
            }
        }), n.jsx("span", {
            className: "relative inline-flex h-2 w-2 rounded-full bg-[var(--primary)]"
        })]
    })
}

function uK(e) {
    return e === "password-login" ? "password-login" : e === "password-register" ? "password-register" : "magic"
}

