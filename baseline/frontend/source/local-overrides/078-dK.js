function dK() {
    const e = yk(),
        [t] = Ud(),
        r = t.get("step"),
        s = uK(t.get("mode")),
        i = t.get("verified_token") ?? t.get("verifiedToken"),
        a = t.get("email"),
        [o, u] = p.useState(s),
        [d, h] = p.useState(r === "username" ? "username" : "email"),
        [m, x] = p.useState(a ?? ""),
        [g, B] = p.useState(""),
        [_, b] = p.useState(""),
        [y, j] = p.useState(""),
        [k, D] = p.useState(""),
        [O, N] = p.useState(!1),
        [S, E] = p.useState(i ?? ""),
        [M, A] = p.useState(""),
        [z, G] = p.useState(!1),
        [R, K] = p.useState(x4),
        [P, I] = p.useState(!1),
        [$, Y] = p.useState(!1),
        [V, W] = p.useState(0),
        [X, L] = p.useState(0),
        H = Or(pe => pe.authMethods),
        re = Or(pe => pe.fetchAuthMethods),
        ue = Or(pe => pe.sendCode),
        ye = Or(pe => pe.verifyCode),
        Me = Or(pe => pe.completeRegister),
        Re = Or(pe => pe.passwordLogin),
        We = Or(pe => pe.passwordRegister),
        _e = ai(),
        Te = p.useCallback(pe => H.includes(pe), [H]),
        De = Te("magic_code"),
        Z = Te("password_login"),
        le = Te("password_register"),
        Ue = p.useCallback(pe => {
            L(ke => ke + 1), h(pe)
        }, []),
        Ze = p.useCallback(pe => {
            L(ke => ke + 1), u(pe), A(""), h("email"), B(""), I(!1), Y(!1)
        }, []);
    p.useEffect(() => {
        let pe = !0;
        return re().catch(() => ["magic_code"]).then(ke => {
            if (!pe) return;
            s === "magic" && ke.includes("magic_code") || s === "password-login" && ke.includes("password_login") || s === "password-register" && ke.includes("password_register") || (ke.includes("magic_code") ? u("magic") : ke.includes("password_login") ? u("password-login") : ke.includes("password_register") && u("password-register")), N(!0)
        }), () => {
            pe = !1
        }
    }, [re, s]), p.useEffect(() => {
        let pe = !0;
        return g4().then(ke => {
            pe && ke.trim() && K(ke.trim())
        }), () => {
            pe = !1
        }
    }, []), p.useEffect(() => {
        if (V <= 0) return;
        const pe = setTimeout(() => W(ke => ke - 1), 1e3);
        return () => clearTimeout(pe)
    }, [V]), p.useEffect(() => {
        if (!P || $) return;
        const pe = setTimeout(() => Y(!0), 8e3);
        return () => clearTimeout(pe)
    }, [P, $]);
    const $e = async () => {
        if (A(""), !m.trim()) {
            A(e("auth.enterEmail"));
            return
        }
        G(!0);
        try {
            await ue(m.trim()), I(!0), W(60), Ue("verify")
        } catch (pe) {
            A(pe.message)
        } finally {
            G(!1)
        }
    }, Qe = async () => {
        if (!(V > 0)) {
            A(""), G(!0);
            try {
                await ue(m.trim()), W(60), B("")
            } catch (pe) {
                A(pe.message)
            } finally {
                G(!1)
            }
        }
    }, Ct = async () => {
        A("");
        const pe = g.replace(/\s/g, "");
        if (pe.length !== 6) {
            A(e("auth.enter6DigitCode"));
            return
        }
        G(!0);
        try {
            const ke = await ye(m.trim(), pe);
            ke.user ? _e("/") : ke.needsUsername && (E(ke.verifiedToken), Ue("username"))
        } catch (ke) {
            A(ke.message)
        } finally {
            G(!1)
        }
    }, ve = async pe => {
        if (pe.preventDefault(), A(""), !_.trim()) {
            A(e("auth.chooseAUsername"));
            return
        }
        G(!0);
        try {
            await Me(m.trim(), _.trim(), S, y || void 0), _e("/")
        } catch (ke) {
            A(ke.message)
        } finally {
            G(!1)
        }
    }, dt = async pe => {
        if (pe.preventDefault(), A(""), !m.trim()) {
            A(e("auth.enterEmail"));
            return
        }
        if (k.length < 8) {
            A(e("auth.passwordTooShort"));
            return
        }
        G(!0);
        try {
            await Re(m.trim(), k), _e("/")
        } catch (ke) {
            A(ke.message)
        } finally {
            G(!1)
        }
    }, Ut = async pe => {
        if (pe.preventDefault(), A(""), !m.trim()) {
            A(e("auth.enterEmail"));
            return
        }
        if (!_.trim()) {
            A(e("auth.chooseAUsername"));
            return
        }
        if (k.length < 8) {
            A(e("auth.passwordTooShort"));
            return
        }
        G(!0);
        try {
            await We(m.trim(), _.trim(), k, y || void 0), _e("/")
        } catch (ke) {
            A(ke.message)
        } finally {
            G(!1)
        }
    }, ct = "w-full px-4 py-3 border-2 border-[var(--color-gray-5)] rounded-xl text-[14px] outline-none transition-all duration-200 bg-card focus:border-[var(--primary)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--primary)_20%,transparent)] placeholder:text-[var(--color-gray-4)]", mt = [...De ? [{
        mode: "magic",
        label: e("auth.magicCode")
    }] : [], ...Z ? [{
        mode: "password-login",
        label: e("auth.passwordLogin")
    }] : [], ...le ? [{
        mode: "password-register",
        label: e("auth.passwordRegister")
    }] : []], q = o === "magic" && De || o === "password-login" && Z || o === "password-register" && le;
    return n.jsxs("div", {
        className: "flex min-h-screen",
        children: [n.jsx("div", {
            className: "hidden lg:flex w-[440px] shrink-0 relative overflow-hidden border-r border-[var(--color-gray-6)] bg-background",
            children: n.jsxs("div", {
                className: "relative z-10 flex flex-col justify-between p-10 w-full",
                children: [n.jsx("div", {
                    children: n.jsxs("div", {
                        className: "flex items-center gap-2.5 mb-2",
                        children: [n.jsx("div", {
                            className: "w-8 h-8 rounded-lg bg-[var(--primary)] flex items-center justify-center",
                            children: n.jsx("svg", {
                                width: "16",
                                height: "16",
                                viewBox: "0 0 24 24",
                                fill: "none",
                                stroke: "var(--primary-foreground)",
                                strokeWidth: "2.5",
                                strokeLinecap: "round",
                                strokeLinejoin: "round",
                                children: n.jsx("path", {
                                    d: "M13 2L3 14h9l-1 8 10-12h-9l1-8z"
                                })
                            })
                        }), n.jsx("span", {
                            className: "text-[var(--color-gray-1)] text-[15px] font-semibold tracking-tight",
                            children: e("brand.name")
                        })]
                    })
                }), n.jsxs("div", {
                    className: "my-auto",
                    children: [n.jsxs("h1", {
                        className: "text-[32px] font-bold text-[var(--color-gray-1)] leading-[1.2] tracking-tight mb-4",
                        children: [e("brand.heroTitle"), n.jsx("br", {}), n.jsx("span", {
                            style: {
                                color: "var(--primary)"
                            },
                            children: e("brand.heroHighlight")
                        })]
                    }), n.jsx("p", {
                        className: "text-[15px] text-[var(--color-gray-2)] leading-relaxed max-w-[300px]",
                        children: e("brand.heroDesc")
                    }), n.jsx("div", {
                        className: "mt-10 space-y-3.5",
                        children: [
                            [e("brand.featureUsage"), e("brand.featureUsageDesc")],
                            [e("brand.featureMultiDevice"), e("brand.featureMultiDeviceDesc")],
                            [e("brand.featureBilling"), e("brand.featureBillingDesc")]
                        ].map(([pe, ke]) => n.jsxs("div", {
                            className: "flex items-start gap-3",
                            children: [n.jsx("div", {
                                className: "w-5 h-5 rounded-md bg-[var(--primary)]/10 flex items-center justify-center mt-0.5 shrink-0",
                                children: n.jsx("svg", {
                                    width: "10",
                                    height: "10",
                                    viewBox: "0 0 12 12",
                                    fill: "none",
                                    children: n.jsx("path", {
                                        d: "M2 6l3 3 5-5",
                                        stroke: "var(--primary)",
                                        strokeWidth: "1.75",
                                        strokeLinecap: "round",
                                        strokeLinejoin: "round"
                                    })
                                })
                            }), n.jsxs("div", {
                                children: [n.jsx("div", {
                                    className: "text-[13px] text-[var(--color-gray-1)] font-medium",
                                    children: pe
                                }), n.jsx("div", {
                                    className: "text-[12px] text-[var(--color-gray-3)]",
                                    children: ke
                                })]
                            })]
                        }, pe))
                    })]
                }), n.jsx("div", {
                    className: "text-[11px] text-[var(--color-gray-4)]",
                    children: e("brand.poweredBy")
                })]
            })
        }), n.jsxs("div", {
            className: "flex-1 flex items-center justify-center p-8 sm:p-12 bg-background relative",
            children: [n.jsxs("div", {
                className: "absolute top-6 right-6 flex items-center gap-4",
                children: [n.jsx("span", {
                    className: "text-[12px] font-semibold text-[var(--color-red)] whitespace-nowrap select-none",
                    style: {
                        animation: "adminHintBreath 1.6s ease-in-out infinite"
                    },
                    children: e("auth.adminHint")
                }), n.jsxs("button", {
                    onClick: () => _e("/admin-login"),
                    className: "inline-flex items-center gap-1.5 text-[12px] text-[var(--color-gray-3)] hover:text-[var(--color-gray-1)] transition-colors",
                    title: e("auth.adminLogin"),
                    children: [n.jsxs("svg", {
                        width: "14",
                        height: "14",
                        viewBox: "0 0 24 24",
                        fill: "none",
                        stroke: "currentColor",
                        strokeWidth: "2",
                        strokeLinecap: "round",
                        strokeLinejoin: "round",
                        children: [n.jsx("circle", {
                            cx: "12",
                            cy: "12",
                            r: "3"
                        }), n.jsx("path", {
                            d: "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
                        })]
                    }), e("auth.adminLogin")]
                }), n.jsx(bk, {})]
            }), n.jsxs("div", {
                className: "absolute top-6 left-6 lg:hidden flex items-center gap-2",
                children: [n.jsx("div", {
                    className: "w-7 h-7 rounded-lg bg-[var(--primary)] flex items-center justify-center",
                    children: n.jsx("svg", {
                        width: "14",
                        height: "14",
                        viewBox: "0 0 24 24",
                        fill: "none",
                        stroke: "var(--primary-foreground)",
                        strokeWidth: "2.5",
                        strokeLinecap: "round",
                        strokeLinejoin: "round",
                        children: n.jsx("path", {
                            d: "M13 2L3 14h9l-1 8 10-12h-9l1-8z"
                        })
                    })
                }), n.jsx("span", {
                    className: "text-[14px] font-semibold text-[var(--color-gray-1)] tracking-tight",
                    children: R
                })]
            }), n.jsxs("div", {
                className: "w-full max-w-[380px]",
                style: {
                    animation: "fadeSlideIn 0.35s ease-out"
                },
                children: [!O && n.jsx("div", {
                    className: "text-[13px] text-[var(--color-gray-3)] text-center py-12",
                    children: e("common.loading")
                }), O && mt.length === 0 && n.jsx("div", {
                    className: "text-[13px] text-[var(--color-red)] bg-[var(--err-weak)] rounded-xl border border-[var(--color-red)]/20 p-4",
                    children: e("auth.noAuthMethods")
                }), O && mt.length > 0 && n.jsxs(n.Fragment, {
                    children: [mt.length > 1 && n.jsx("div", {
                        className: "grid gap-1.5 mb-7 p-1 bg-[var(--color-gray-6)] rounded-xl",
                        style: {
                            gridTemplateColumns: `repeat(${mt.length}, minmax(0, 1fr))`
                        },
                        children: mt.map(pe => n.jsx("button", {
                            type: "button",
                            onClick: () => Ze(pe.mode),
                            className: `h-9 rounded-lg text-[12px] font-semibold transition-all ${o===pe.mode?"bg-card text-[var(--color-gray-1)] shadow-sm":"text-[var(--color-gray-3)] hover:text-[var(--color-gray-1)]"}`,
                            children: pe.label
                        }, pe.mode))
                    }), o === "magic" && q && n.jsx(aK, {
                        current: d
                    }), o === "password-login" && q && n.jsxs("form", {
                        onSubmit: dt,
                        children: [n.jsx("h2", {
                            className: "text-[26px] font-bold tracking-tight text-[var(--color-gray-1)] mb-1.5",
                            children: e("auth.passwordLogin")
                        }), n.jsx("p", {
                            className: "text-[14px] text-[var(--color-gray-3)] mb-8 leading-relaxed",
                            children: e("auth.signInDesc")
                        }), M && n.jsxs("div", {
                            className: "flex items-center gap-2 text-[13px] text-[var(--color-red)] mb-5 p-3 bg-[var(--err-weak)] rounded-xl border border-[var(--color-red)]/20",
                            children: [n.jsxs("svg", {
                                width: "14",
                                height: "14",
                                viewBox: "0 0 16 16",
                                fill: "var(--color-red)",
                                children: [n.jsx("circle", {
                                    cx: "8",
                                    cy: "8",
                                    r: "7",
                                    opacity: ".15"
                                }), n.jsx("circle", {
                                    cx: "8",
                                    cy: "11",
                                    r: ".8"
                                }), n.jsx("rect", {
                                    x: "7.25",
                                    y: "4",
                                    width: "1.5",
                                    height: "5",
                                    rx: ".75"
                                })]
                            }), M]
                        }), n.jsxs("div", {
                            className: "mb-4",
                            children: [n.jsx("label", {
                                className: "block text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider mb-2",
                                children: e("auth.email")
                            }), n.jsx("input", {
                                type: "email",
                                value: m,
                                onChange: pe => x(pe.target.value),
                                placeholder: e("auth.emailPlaceholder"),
                                className: ct,
                                autoFocus: !0
                            })]
                        }), n.jsxs("div", {
                            className: "mb-7",
                            children: [n.jsx("label", {
                                className: "block text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider mb-2",
                                children: e("auth.password")
                            }), n.jsx("input", {
                                type: "password",
                                value: k,
                                onChange: pe => D(pe.target.value),
                                placeholder: e("auth.passwordPlaceholder"),
                                className: ct
                            })]
                        }), n.jsx("button", {
                            type: "submit",
                            disabled: z || !m.trim() || k.length < 8,
                            className: "w-full py-3.5 bg-[var(--primary)] text-[var(--primary-foreground)] rounded-xl text-[15px] font-semibold transition-all duration-200 disabled:opacity-40 hover:brightness-110 hover:shadow-lg hover:shadow-black/10 active:scale-[0.98]",
                            children: e(z ? "auth.signingIn" : "auth.signInWithPassword")
                        }), le && n.jsxs("button", {
                            type: "button",
                            onClick: () => Ze("password-register"),
                            className: "w-full mt-4 text-[13px] text-[var(--color-gray-3)] hover:text-[var(--primary)] transition-colors",
                            children: [e("auth.needAccount"), " ", e("auth.createWithPassword")]
                        })]
                    }), o === "password-register" && q && n.jsxs("form", {
                        onSubmit: Ut,
                        children: [n.jsx("h2", {
                            className: "text-[26px] font-bold tracking-tight text-[var(--color-gray-1)] mb-1.5",
                            children: e("auth.passwordRegister")
                        }), n.jsx("p", {
                            className: "text-[14px] text-[var(--color-gray-3)] mb-8 leading-relaxed",
                            children: e("auth.chooseUsername")
                        }), M && n.jsxs("div", {
                            className: "flex items-center gap-2 text-[13px] text-[var(--color-red)] mb-5 p-3 bg-[var(--err-weak)] rounded-xl border border-[var(--color-red)]/20",
                            children: [n.jsxs("svg", {
                                width: "14",
                                height: "14",
                                viewBox: "0 0 16 16",
                                fill: "var(--color-red)",
                                children: [n.jsx("circle", {
                                    cx: "8",
                                    cy: "8",
                                    r: "7",
                                    opacity: ".15"
                                }), n.jsx("circle", {
                                    cx: "8",
                                    cy: "11",
                                    r: ".8"
                                }), n.jsx("rect", {
                                    x: "7.25",
                                    y: "4",
                                    width: "1.5",
                                    height: "5",
                                    rx: ".75"
                                })]
                            }), M]
                        }), n.jsxs("div", {
                            className: "mb-4",
                            children: [n.jsx("label", {
                                className: "block text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider mb-2",
                                children: e("auth.email")
                            }), n.jsx("input", {
                                type: "email",
                                value: m,
                                onChange: pe => x(pe.target.value),
                                placeholder: e("auth.emailPlaceholder"),
                                className: ct,
                                autoFocus: !0
                            })]
                        }), n.jsxs("div", {
                            className: "mb-4",
                            children: [n.jsx("label", {
                                className: "block text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider mb-2",
                                children: e("auth.username")
                            }), n.jsx("input", {
                                type: "text",
                                value: _,
                                onChange: pe => b(pe.target.value),
                                placeholder: e("auth.usernamePlaceholder"),
                                className: ct
                            })]
                        }), n.jsxs("div", {
                            className: "mb-4",
                            children: [n.jsx("label", {
                                className: "block text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider mb-2",
                                children: e("auth.password")
                            }), n.jsx("input", {
                                type: "password",
                                value: k,
                                onChange: pe => D(pe.target.value),
                                placeholder: e("auth.passwordPlaceholder"),
                                className: ct
                            })]
                        }), n.jsxs("div", {
                            className: "mb-7",
                            children: [n.jsxs("div", {
                                className: "flex justify-between mb-2",
                                children: [n.jsx("label", {
                                    className: "text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider",
                                    children: e("auth.inviteCode")
                                }), n.jsx("span", {
                                    className: "text-[11px] text-[var(--color-gray-4)]",
                                    children: e("common.optional")
                                })]
                            }), n.jsx("input", {
                                type: "text",
                                value: y,
                                onChange: pe => j(pe.target.value),
                                placeholder: e("auth.inviteCodePlaceholder"),
                                className: `${ct} font-mono tracking-wider`
                            })]
                        }), n.jsx("button", {
                            type: "submit",
                            disabled: z || !m.trim() || !_.trim() || k.length < 8,
                            className: "w-full py-3.5 bg-[var(--primary)] text-[var(--primary-foreground)] rounded-xl text-[15px] font-semibold transition-all duration-200 disabled:opacity-40 hover:brightness-110 hover:shadow-lg hover:shadow-black/10 active:scale-[0.98]",
                            children: e(z ? "auth.creatingAccount" : "auth.createWithPassword")
                        }), Z && n.jsxs("button", {
                            type: "button",
                            onClick: () => Ze("password-login"),
                            className: "w-full mt-4 text-[13px] text-[var(--color-gray-3)] hover:text-[var(--primary)] transition-colors",
                            children: [e("auth.alreadyHaveAccount"), " ", e("auth.signInWithPassword")]
                        })]
                    }), o === "magic" && q && d === "email" && n.jsxs("div", {
                        children: [n.jsx("h2", {
                            className: "text-[26px] font-bold tracking-tight text-[var(--color-gray-1)] mb-1.5",
                            children: e("auth.signIn")
                        }), n.jsx("p", {
                            className: "text-[14px] text-[var(--color-gray-3)] mb-8 leading-relaxed",
                            children: e("auth.signInDesc")
                        }), M && n.jsxs("div", {
                            className: "flex items-center gap-2 text-[13px] text-[var(--color-red)] mb-5 p-3 bg-[var(--err-weak)] rounded-xl border border-[var(--color-red)]/20",
                            children: [n.jsxs("svg", {
                                width: "14",
                                height: "14",
                                viewBox: "0 0 16 16",
                                fill: "var(--color-red)",
                                children: [n.jsx("circle", {
                                    cx: "8",
                                    cy: "8",
                                    r: "7",
                                    opacity: ".15"
                                }), n.jsx("circle", {
                                    cx: "8",
                                    cy: "11",
                                    r: ".8"
                                }), n.jsx("rect", {
                                    x: "7.25",
                                    y: "4",
                                    width: "1.5",
                                    height: "5",
                                    rx: ".75"
                                })]
                            }), M]
                        }), n.jsxs("div", {
                            className: "mb-6",
                            children: [n.jsx("label", {
                                className: "block text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider mb-2",
                                children: e("auth.email")
                            }), n.jsx("input", {
                                type: "email",
                                value: m,
                                onChange: pe => x(pe.target.value),
                                placeholder: e("auth.emailPlaceholder"),
                                className: ct,
                                autoFocus: !0,
                                onKeyDown: pe => pe.key === "Enter" && $e()
                            })]
                        }), n.jsx("button", {
                            onClick: $e,
                            disabled: z || !m.trim(),
                            className: "w-full py-3.5 bg-[var(--primary)] text-[var(--primary-foreground)] rounded-xl text-[15px] font-semibold transition-all duration-200 disabled:opacity-40 hover:brightness-110 hover:shadow-lg hover:shadow-black/10 active:scale-[0.98]",
                            children: z ? n.jsxs("span", {
                                className: "flex items-center justify-center gap-2",
                                children: [n.jsxs("svg", {
                                    className: "animate-spin h-4 w-4",
                                    viewBox: "0 0 24 24",
                                    children: [n.jsx("circle", {
                                        className: "opacity-25",
                                        cx: "12",
                                        cy: "12",
                                        r: "10",
                                        stroke: "currentColor",
                                        strokeWidth: "4",
                                        fill: "none"
                                    }), n.jsx("path", {
                                        className: "opacity-75",
                                        fill: "currentColor",
                                        d: "M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                                    })]
                                }), e("auth.sending")]
                            }) : e("auth.continueWithEmail")
                        })]
                    }), o === "magic" && q && d === "verify" && n.jsxs("div", {
                        children: [n.jsx(oK, {}), n.jsx("h2", {
                            className: "text-[26px] font-bold tracking-tight text-[var(--color-gray-1)] mb-1.5 text-center",
                            children: e("auth.checkInbox")
                        }), n.jsxs("p", {
                            className: "text-[14px] text-[var(--color-gray-3)] mb-8 text-center leading-relaxed",
                            children: [e("auth.codeSentTo"), " ", n.jsx("span", {
                                className: "font-semibold text-[var(--color-gray-1)]",
                                children: m
                            })]
                        }), M && n.jsxs("div", {
                            className: "flex items-center gap-2 text-[13px] text-[var(--color-red)] mb-5 p-3 bg-[var(--err-weak)] rounded-xl border border-[var(--color-red)]/20",
                            children: [n.jsxs("svg", {
                                width: "14",
                                height: "14",
                                viewBox: "0 0 16 16",
                                fill: "var(--color-red)",
                                children: [n.jsx("circle", {
                                    cx: "8",
                                    cy: "8",
                                    r: "7",
                                    opacity: ".15"
                                }), n.jsx("circle", {
                                    cx: "8",
                                    cy: "11",
                                    r: ".8"
                                }), n.jsx("rect", {
                                    x: "7.25",
                                    y: "4",
                                    width: "1.5",
                                    height: "5",
                                    rx: ".75"
                                })]
                            }), M]
                        }), $ ? n.jsxs("div", {
                            style: {
                                animation: "fadeSlideIn 0.35s ease-out"
                            },
                            children: [n.jsxs("div", {
                                className: "mb-6",
                                children: [n.jsx("label", {
                                    className: "block text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider mb-3 text-center",
                                    children: e("auth.verificationCode")
                                }), n.jsx(lK, {
                                    value: g,
                                    onChange: B,
                                    onComplete: Ct,
                                    disabled: z
                                })]
                            }), n.jsx("button", {
                                onClick: Ct,
                                disabled: z || g.replace(/\s/g, "").length !== 6,
                                className: "w-full py-3.5 bg-[var(--primary)] text-[var(--primary-foreground)] rounded-xl text-[15px] font-semibold transition-all duration-200 disabled:opacity-40 hover:brightness-110 hover:shadow-lg hover:shadow-black/10 active:scale-[0.98]",
                                children: z ? n.jsxs("span", {
                                    className: "flex items-center justify-center gap-2",
                                    children: [n.jsxs("svg", {
                                        className: "animate-spin h-4 w-4",
                                        viewBox: "0 0 24 24",
                                        children: [n.jsx("circle", {
                                            className: "opacity-25",
                                            cx: "12",
                                            cy: "12",
                                            r: "10",
                                            stroke: "currentColor",
                                            strokeWidth: "4",
                                            fill: "none"
                                        }), n.jsx("path", {
                                            className: "opacity-75",
                                            fill: "currentColor",
                                            d: "M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                                        })]
                                    }), e("auth.verifying")]
                                }) : e("auth.verify")
                            })]
                        }) : n.jsxs("div", {
                            className: "text-center py-4",
                            style: {
                                animation: "fadeSlideIn 0.4s ease-out"
                            },
                            children: [n.jsxs("div", {
                                className: "flex items-center justify-center gap-1.5 text-[14px] text-[var(--color-gray-3)] mb-6",
                                children: [n.jsx(cK, {}), n.jsx("span", {
                                    className: "ml-1",
                                    children: e("auth.waitingVerification")
                                })]
                            }), n.jsx("p", {
                                className: "text-[13px] text-[var(--color-gray-4)] mb-3",
                                children: e("auth.clickLinkOrWait")
                            }), n.jsx("button", {
                                onClick: () => Y(!0),
                                className: "text-[13px] font-medium text-[var(--primary)] hover:underline underline-offset-2",
                                children: e("auth.enterCodeManually")
                            })]
                        }), n.jsxs("div", {
                            className: "flex items-center justify-between mt-6 pt-5 border-t border-[var(--color-gray-6)]",
                            children: [n.jsxs("button", {
                                onClick: () => {
                                    Ue("email"), I(!1), Y(!1), B(""), A("")
                                },
                                className: "text-[13px] text-[var(--color-gray-3)] hover:text-[var(--color-gray-1)] transition-colors flex items-center gap-1",
                                children: [n.jsx("svg", {
                                    width: "12",
                                    height: "12",
                                    viewBox: "0 0 16 16",
                                    fill: "none",
                                    stroke: "currentColor",
                                    strokeWidth: "2",
                                    strokeLinecap: "round",
                                    strokeLinejoin: "round",
                                    children: n.jsx("path", {
                                        d: "M10 12L6 8l4-4"
                                    })
                                }), e("auth.changeEmail")]
                            }), n.jsx("button", {
                                onClick: Qe,
                                disabled: V > 0 || z,
                                className: "text-[13px] font-medium text-[var(--primary)] hover:underline underline-offset-2 disabled:text-[var(--color-gray-4)] disabled:no-underline transition-colors",
                                children: V > 0 ? e("auth.resendIn", V) : e("auth.resendCode")
                            })]
                        })]
                    }), o === "magic" && q && d === "username" && n.jsxs("form", {
                        onSubmit: ve,
                        children: [n.jsx("div", {
                            className: "w-14 h-14 rounded-2xl bg-[var(--color-green)]/10 flex items-center justify-center mb-5 mx-auto",
                            children: n.jsxs("svg", {
                                width: "28",
                                height: "28",
                                viewBox: "0 0 24 24",
                                fill: "none",
                                stroke: "var(--color-green)",
                                strokeWidth: "1.5",
                                strokeLinecap: "round",
                                strokeLinejoin: "round",
                                children: [n.jsx("path", {
                                    d: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"
                                }), n.jsx("circle", {
                                    cx: "12",
                                    cy: "7",
                                    r: "4"
                                })]
                            })
                        }), n.jsx("h2", {
                            className: "text-[26px] font-bold tracking-tight text-[var(--color-gray-1)] mb-1.5 text-center",
                            children: e("auth.welcomeAboard")
                        }), n.jsx("p", {
                            className: "text-[14px] text-[var(--color-gray-3)] mb-8 text-center leading-relaxed",
                            children: e("auth.chooseUsername")
                        }), M && n.jsxs("div", {
                            className: "flex items-center gap-2 text-[13px] text-[var(--color-red)] mb-5 p-3 bg-[var(--err-weak)] rounded-xl border border-[var(--color-red)]/20",
                            children: [n.jsxs("svg", {
                                width: "14",
                                height: "14",
                                viewBox: "0 0 16 16",
                                fill: "var(--color-red)",
                                children: [n.jsx("circle", {
                                    cx: "8",
                                    cy: "8",
                                    r: "7",
                                    opacity: ".15"
                                }), n.jsx("circle", {
                                    cx: "8",
                                    cy: "11",
                                    r: ".8"
                                }), n.jsx("rect", {
                                    x: "7.25",
                                    y: "4",
                                    width: "1.5",
                                    height: "5",
                                    rx: ".75"
                                })]
                            }), M]
                        }), n.jsxs("div", {
                            className: "mb-4",
                            children: [n.jsx("label", {
                                className: "block text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider mb-2",
                                children: e("auth.username")
                            }), n.jsx("input", {
                                type: "text",
                                value: _,
                                onChange: pe => b(pe.target.value),
                                placeholder: e("auth.usernamePlaceholder"),
                                className: ct,
                                autoFocus: !0
                            })]
                        }), n.jsxs("div", {
                            className: "mb-7",
                            children: [n.jsxs("div", {
                                className: "flex justify-between mb-2",
                                children: [n.jsx("label", {
                                    className: "text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider",
                                    children: e("auth.inviteCode")
                                }), n.jsx("span", {
                                    className: "text-[11px] text-[var(--color-gray-4)]",
                                    children: e("common.optional")
                                })]
                            }), n.jsx("input", {
                                type: "text",
                                value: y,
                                onChange: pe => j(pe.target.value),
                                placeholder: e("auth.inviteCodePlaceholder"),
                                className: `${ct} font-mono tracking-wider`
                            }), n.jsx("p", {
                                className: "text-[11px] text-[var(--color-gray-4)] mt-1.5 leading-relaxed",
                                children: e("auth.inviteCodeHint")
                            })]
                        }), n.jsx("button", {
                            type: "submit",
                            disabled: z || !_.trim(),
                            className: "w-full py-3.5 bg-[var(--primary)] text-[var(--primary-foreground)] rounded-xl text-[15px] font-semibold transition-all duration-200 disabled:opacity-40 hover:brightness-110 hover:shadow-lg hover:shadow-black/10 active:scale-[0.98]",
                            children: z ? n.jsxs("span", {
                                className: "flex items-center justify-center gap-2",
                                children: [n.jsxs("svg", {
                                    className: "animate-spin h-4 w-4",
                                    viewBox: "0 0 24 24",
                                    children: [n.jsx("circle", {
                                        className: "opacity-25",
                                        cx: "12",
                                        cy: "12",
                                        r: "10",
                                        stroke: "currentColor",
                                        strokeWidth: "4",
                                        fill: "none"
                                    }), n.jsx("path", {
                                        className: "opacity-75",
                                        fill: "currentColor",
                                        d: "M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                                    })]
                                }), e("auth.creatingAccount")]
                            }) : e("auth.createAccount")
                        })]
                    })]
                })]
            }, X)]
        }), n.jsx("style", {
            children: `
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes ping {
          75%, 100% { transform: scale(2); opacity: 0; }
        }
        @keyframes adminHintBreath {
          0%, 100% { opacity: 1; text-shadow: 0 0 6px color-mix(in oklch, var(--color-red) 55%, transparent); }
          50% { opacity: 0.35; text-shadow: 0 0 0 transparent; }
        }
      `
        })]
    })
}

