function Mbe() {
    const e = Or(r => r.fetchMe),
        t = u4(r => r.load);
    return p.useEffect(() => {
        e()
    }, [e]), p.useEffect(() => {
        t()
    }, [t]), n.jsx(qq, {
        children: n.jsxs(_q, {
            children: [n.jsxs(Lt, {
                element: n.jsx(Nbe, {}),
                children: [n.jsx(Lt, {
                    path: "/auth",
                    element: n.jsx(dK, {})
                }), n.jsx(Lt, {
                    path: "/auth/callback",
                    element: n.jsx(hK, {})
                })]
            }), n.jsx(Lt, {
                path: "/admin-login",
                element: n.jsx(fK, {})
            }), n.jsx(Lt, {
                path: "/key-usage",
                element: n.jsx(XK, {})
            }), n.jsx(Lt, {
                path: "/login",
                element: n.jsx(Ma, {
                    to: "/auth?mode=password-login",
                    replace: !0
                })
            }), n.jsx(Lt, {
                path: "/register",
                element: n.jsx(Ma, {
                    to: "/auth?mode=password-register",
                    replace: !0
                })
            }), n.jsx(Lt, {
                element: n.jsx(kbe, {}),
                children: n.jsxs(Lt, {
                    element: n.jsx(nK, {}),
                    children: [n.jsx(Lt, {
                        path: "/usage",
                        element: n.jsx(IK, {})
                    }), n.jsxs(Lt, {
                        element: n.jsx(Pbe, {}),
                        children: [n.jsx(Lt, {
                            path: "/",
                            element: n.jsx(uW, {})
                        }), n.jsx(Lt, {
                            path: "/logs",
                            element: n.jsx(xW, {})
                        }), n.jsx(Lt, {
                            path: "/clients",
                            element: n.jsx(EW, {})
                        }), n.jsx(Lt, {
                            path: "/billing",
                            element: n.jsx($W, {})
                        }), n.jsx(Lt, {
                            path: "/plans",
                            element: n.jsx(JW, {})
                        }), n.jsx(Lt, {
                            path: "/checkout/:planId",
                            element: n.jsx(ZW, {})
                        }), n.jsx(Lt, {
                            path: "/checkout/result",
                            element: n.jsx(oJ, {})
                        }), n.jsx(Lt, {
                            path: "/settings",
                            element: n.jsx(hJ, {})
                        })]
                    }), n.jsx(Lt, {
                        path: "/dev/kit",
                        element: n.jsx(QK, {})
                    }), n.jsxs(Lt, {
                        element: n.jsx(Obe, {}),
                        children: [n.jsx(Lt, {
                            path: "/admin/account",
                            element: n.jsx(Ma, {
                                to: "/admin/accounts",
                                replace: !0
                            })
                        }), n.jsx(Lt, {
                            path: "/admin/accounts",
                            element: n.jsx(Dee, {})
                        })]
                    }), n.jsx(Lt, {
                        element: n.jsx(Abe, {}),
                        children: n.jsx(Lt, {
                            path: "/admin/proxies",
                            element: n.jsx(Kee, {})
                        })
                    }), n.jsxs(Lt, {
                        element: n.jsx(Tbe, {}),
                        children: [n.jsx(Lt, {
                            path: "/admin/archived-accounts",
                            element: n.jsx(Lee, {})
                        }), n.jsx(Lt, {
                            path: "/admin/vendor-usage",
                            element: n.jsx(Sbe, {})
                        })]
                    }), n.jsxs(Lt, {
                        element: n.jsx(Dbe, {}),
                        children: [n.jsx(Lt, {
                            path: "/admin/vendors",
                            element: n.jsx(Bbe, {})
                        }), n.jsx(Lt, {
                            path: "/admin/vendors/:id",
                            element: n.jsx(bbe, {})
                        })]
                    }), n.jsxs(Lt, {
                        element: n.jsx(Ebe, {}),
                        children: [n.jsx(Lt, {
                            path: "/admin/proxy-errors/:proxyId",
                            element: n.jsx(Wee, {})
                        }), n.jsx(Lt, {
                            path: "/admin",
                            element: n.jsx(_J, {})
                        }), n.jsx(Lt, {
                            path: "/admin/policy-templates",
                            element: n.jsx(ute, {})
                        }), n.jsx(Lt, {
                            path: "/admin/onboarding",
                            element: n.jsx(Ste, {})
                        }), n.jsx(Lt, {
                            path: "/admin/cc-disguise",
                            element: n.jsx(Ote, {})
                        }), n.jsx(Lt, {
                            path: "/admin/tls-profiles",
                            element: n.jsx(Mte, {})
                        }), n.jsx(Lt, {
                            path: "/admin/groups",
                            element: n.jsx(Rte, {})
                        }), n.jsx(Lt, {
                            path: "/admin/claude-openai-model-mappings",
                            element: n.jsx($te, {})
                        }), n.jsx(Lt, {
                            path: "/admin/users",
                            element: n.jsx(Kte, {})
                        }), n.jsx(Lt, {
                            path: "/admin/plans",
                            element: n.jsx(Qte, {})
                        }), n.jsx(Lt, {
                            path: "/admin/campaigns",
                            element: n.jsx(tre, {})
                        }), n.jsx(Lt, {
                            path: "/admin/logs",
                            element: n.jsx(bre, {})
                        }), n.jsx(Lt, {
                            path: "/admin/log-export",
                            element: n.jsx(Pre, {})
                        }), n.jsx(Lt, {
                            path: "/admin/moderation-logs",
                            element: n.jsx(Hre, {})
                        }), n.jsx(Lt, {
                            path: "/admin/key-usage",
                            element: n.jsx(Gre, {})
                        }), n.jsx(Lt, {
                            path: "/admin/metrics",
                            element: n.jsx(Kre, {})
                        }), n.jsx(Lt, {
                            path: "/admin/account-lifecycle",
                            element: n.jsx(ene, {})
                        }), n.jsx(Lt, {
                            path: "/admin/alerts",
                            element: n.jsx(hne, {})
                        }), n.jsx(Lt, {
                            path: "/admin/audit",
                            element: n.jsx(vne, {})
                        }), n.jsx(Lt, {
                            path: "/admin/system",
                            element: n.jsx(Kne, {})
                        }), n.jsx(Lt, {
                            path: "/admin/host-monitor",
                            element: n.jsx(cbe, {})
                        }), n.jsx(Lt, {
                            path: "/admin/kibana",
                            element: n.jsx(dbe, {})
                        })]
                    }), n.jsx(Lt, {
                        path: "*",
                        element: n.jsx(Ma, {
                            to: "/",
                            replace: !0
                        })
                    })]
                })
            })]
        })
    })
}

