import * as p from 'react';
import { Fragment } from 'react';
import type { SubmitEvent } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useTranslation, LocaleToggle } from '../../locale/locale.tsx';
import { useAuth } from '../../store/preserved-console.ts';
import { resolveAuthMode } from './auth-mode.ts';
import type { AuthMode } from './auth-mode.ts';
import { consoleApi } from '../../api/client.ts';
import { AuthProgress, AuthEmailIcon, VerificationCodeInput, AuthLoadingDot } from './auth-controls.tsx';
export const defaultAuthSupportEmail = "Claude";
export async function loadAuthSupportEmail() {
    try {
        const t = await consoleApi.requestJson<{value?: unknown}>("/public/console-identifier");
        return typeof t.value == "string" ? t.value : "";
    } catch {return "";}
}
export function AuthenticationPage() {
    const e = useTranslation(),
        [t] = useSearchParams(),
        r = t.get("step"),
        s = resolveAuthMode(t.get("mode")),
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
        [R, K] = p.useState(defaultAuthSupportEmail),
        [P, I] = p.useState(!1),
        [$, Y] = p.useState(!1),
        [V, W] = p.useState(0),
        [X, L] = p.useState(0),
        [twoFactor, setTwoFactor] = p.useState<{challenge_token:string;setup:boolean;qr_code?:string;secret?:string}|null>(null),
        [twoFactorCode, setTwoFactorCode] = p.useState(''),
        H = useAuth(pe => pe.authMethods),
        re = useAuth(pe => pe.fetchAuthMethods),
        ue = useAuth(pe => pe.sendCode),
        ye = useAuth(pe => pe.verifyCode),
        Me = useAuth(pe => pe.completeRegister),
        Re = useAuth(pe => pe.passwordLogin),
        We = useAuth(pe => pe.passwordRegister),
        _e = useNavigate(),
        Te = p.useCallback((pe: string) => H.includes(pe), [H]),
        De = Te("magic_code"),
        Z = Te("password_login"),
        le = Te("password_register"),
        Ue = p.useCallback((pe: string) => {
            L(ke => ke + 1), h(pe)
        }, []),
        Ze = p.useCallback((pe: AuthMode) => {
            L(ke => ke + 1), u(pe), A(""), h("email"), B(""), I(!1), Y(!1), setTwoFactor(null), setTwoFactorCode('')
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
        return loadAuthSupportEmail().then(ke => {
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
            A((pe as Error).message)
        } finally {
            G(!1)
        }
    }, Qe = async () => {
        if (!(V > 0)) {
            A(""), G(!0);
            try {
                await ue(m.trim()), W(60), B("")
            } catch (pe) {
                A((pe as Error).message)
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
            ke.user ? _e("/") : ke.needsUsername && (E(ke.verifiedToken!), Ue("username"))
        } catch (ke) {
            A((ke as Error).message)
        } finally {
            G(!1)
        }
    }, ve = async (pe: SubmitEvent<HTMLFormElement>) => {
        if (pe.preventDefault(), A(""), !_.trim()) {
            A(e("auth.chooseAUsername"));
            return
        }
        G(!0);
        try {
            await Me(m.trim(), _.trim(), S, y || void 0), _e("/")
        } catch (ke) {
            A((ke as Error).message)
        } finally {
            G(!1)
        }
    }, verifyTwoFactor = async () => {
        if (!twoFactor || !/^\d{6}$/.test(twoFactorCode)) { A('请输入 Authenticator 中的 6 位验证码'); return; }
        A(''); G(!0);
        try { const result = await consoleApi.requestJson<{access_token?:string;user?:Record<string,unknown>}>('/auth/2fa/verify', { method:'POST', body:JSON.stringify({challenge_token:twoFactor.challenge_token, code:twoFactorCode}) }); if (!result.access_token || !result.user) throw Error('二次验证响应无效'); consoleApi.setToken(result.access_token); useAuth.setState({ user: result.user as never, loading:false }); _e('/'); }
        catch (ke) { A((ke as Error).message); } finally { G(!1); }
    }, dt = async (pe: SubmitEvent<HTMLFormElement>) => {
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
            const result = await Re(m.trim(), k);
            if (result.two_factor_required || result.two_factor_setup_required) { setTwoFactor({ challenge_token: result.challenge_token!, setup: result.two_factor_setup_required === true, qr_code: result.qr_code, secret: result.secret }); return; }
            _e("/")
        } catch (ke) {
            A((ke as Error).message)
        } finally {
            G(!1)
        }
    }, Ut = async (pe: SubmitEvent<HTMLFormElement>) => {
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
            A((ke as Error).message)
        } finally {
            G(!1)
        }
    }, ct = "w-full px-4 py-3 border-2 border-[var(--color-gray-5)] rounded-xl text-[14px] outline-none transition-all duration-200 bg-card focus:border-[var(--primary)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--primary)_20%,transparent)] placeholder:text-[var(--color-gray-4)]", mt: {mode: AuthMode; label: string}[] = [...De ? [{
        mode: "magic" as const,
        label: e("auth.magicCode")
    }] : [], ...Z ? [{
        mode: "password-login" as const,
        label: e("auth.passwordLogin")
    }] : [], ...le ? [{
        mode: "password-register" as const,
        label: e("auth.passwordRegister")
    }] : []], q = o === "magic" && De || o === "password-login" && Z || o === "password-register" && le;
    if (twoFactor) return <div className="min-h-screen flex items-center justify-center bg-background p-8"><div className="w-full max-w-sm px-8 py-10 bg-card rounded-2xl border border-[var(--color-gray-6)] shadow-sm space-y-4"><h1 className="text-[24px] font-bold text-[var(--color-gray-1)]">{twoFactor.setup ? '绑定 Authenticator' : '二次验证'}</h1>{twoFactor.setup ? <><p className="text-[13px] text-[var(--color-gray-2)]">首次登录请扫描二维码，然后输入手机 Authenticator 显示的 6 位验证码。</p>{twoFactor.qr_code && <img src={twoFactor.qr_code} alt="Authenticator 绑定二维码" className="w-[240px] h-[240px] mx-auto" />}{twoFactor.secret && <p className="text-[11px] font-mono break-all text-[var(--color-gray-3)]">手动密钥：{twoFactor.secret}</p>}</> : <p className="text-[13px] text-[var(--color-gray-2)]">请输入 Authenticator 当前显示的 6 位验证码。</p>}<input inputMode="numeric" maxLength={6} autoFocus value={twoFactorCode} onChange={pe => setTwoFactorCode(pe.target.value.replace(/\D/g, '').slice(0,6))} placeholder="000000" className={ct + " text-center text-[20px] tracking-[0.4em] font-mono"} />{M && <p className="text-[13px] text-[var(--color-red)]">{M}</p>}<button type="button" disabled={z || twoFactorCode.length !== 6} onClick={() => void verifyTwoFactor()} className="w-full py-3.5 bg-[var(--primary)] text-[var(--primary-foreground)] rounded-xl text-[15px] font-semibold disabled:opacity-40">{z ? '验证中…' : '完成验证'}</button><button type="button" onClick={() => { setTwoFactor(null); setTwoFactorCode(''); }} className="w-full text-[12px] text-[var(--color-gray-3)]">返回密码登录</button></div></div>;
    return <div className={"flex min-h-screen"}>{<div className={"hidden lg:flex w-[440px] shrink-0 relative overflow-hidden border-r border-[var(--color-gray-6)] bg-background"}>{<div className={"relative z-10 flex flex-col justify-between p-10 w-full"}>{<div>{<div className={"flex items-center gap-2.5 mb-2"}>{<div className={"w-8 h-8 rounded-lg bg-[var(--primary)] flex items-center justify-center"}>{<svg width={"16"} height={"16"} viewBox={"0 0 24 24"} fill={"none"} stroke={"var(--primary-foreground)"} strokeWidth={"2.5"} strokeLinecap={"round"} strokeLinejoin={"round"}>{<path d={"M13 2L3 14h9l-1 8 10-12h-9l1-8z"} />}</svg>}</div>}{<span className={"text-[var(--color-gray-1)] text-[15px] font-semibold tracking-tight"}>{e("brand.name")}</span>}</div>}</div>}{<div className={"my-auto"}>{<h1 className={"text-[32px] font-bold text-[var(--color-gray-1)] leading-[1.2] tracking-tight mb-4"}>{e("brand.heroTitle")}{<br />}{<span style={{
                                color: "var(--primary)"
                            }}>{e("brand.heroHighlight")}</span>}</h1>}{<p className={"text-[15px] text-[var(--color-gray-2)] leading-relaxed max-w-[300px]"}>{e("brand.heroDesc")}</p>}{<div className={"mt-10 space-y-3.5"}>{[
                            [e("brand.featureUsage"), e("brand.featureUsageDesc")],
                            [e("brand.featureMultiDevice"), e("brand.featureMultiDeviceDesc")],
                            [e("brand.featureBilling"), e("brand.featureBillingDesc")]
                        ].map(([pe, ke]) => <div className={"flex items-start gap-3"} key={pe}>{<div className={"w-5 h-5 rounded-md bg-[var(--primary)]/10 flex items-center justify-center mt-0.5 shrink-0"}>{<svg width={"10"} height={"10"} viewBox={"0 0 12 12"} fill={"none"}>{<path d={"M2 6l3 3 5-5"} stroke={"var(--primary)"} strokeWidth={"1.75"} strokeLinecap={"round"} strokeLinejoin={"round"} />}</svg>}</div>}{<div>{<div className={"text-[13px] text-[var(--color-gray-1)] font-medium"}>{pe}</div>}{<div className={"text-[12px] text-[var(--color-gray-3)]"}>{ke}</div>}</div>}</div>)}</div>}</div>}{<div className={"text-[11px] text-[var(--color-gray-4)]"}>{e("brand.poweredBy")}</div>}</div>}</div>}{<div className={"flex-1 flex items-center justify-center p-8 sm:p-12 bg-background relative"}>{<div className={"absolute top-6 right-6 flex items-center gap-4"}>{<span className={"text-[12px] font-semibold text-[var(--color-red)] whitespace-nowrap select-none"} style={{
                        animation: "adminHintBreath 1.6s ease-in-out infinite"
                    }}>{e("auth.adminHint")}</span>}{<button onClick={() => _e("/admin-login")} className={"inline-flex items-center gap-1.5 text-[12px] text-[var(--color-gray-3)] hover:text-[var(--color-gray-1)] transition-colors"} title={e("auth.adminLogin")}>{<svg width={"14"} height={"14"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2"} strokeLinecap={"round"} strokeLinejoin={"round"}>{<circle cx={"12"} cy={"12"} r={"3"} />}{<path d={"M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"} />}</svg>}{e("auth.adminLogin")}</button>}{<LocaleToggle />}</div>}{<div className={"absolute top-6 left-6 lg:hidden flex items-center gap-2"}>{<div className={"w-7 h-7 rounded-lg bg-[var(--primary)] flex items-center justify-center"}>{<svg width={"14"} height={"14"} viewBox={"0 0 24 24"} fill={"none"} stroke={"var(--primary-foreground)"} strokeWidth={"2.5"} strokeLinecap={"round"} strokeLinejoin={"round"}>{<path d={"M13 2L3 14h9l-1 8 10-12h-9l1-8z"} />}</svg>}</div>}{<span className={"text-[14px] font-semibold text-[var(--color-gray-1)] tracking-tight"}>{R}</span>}</div>}{<div className={"w-full max-w-[380px]"} style={{
                    animation: "fadeSlideIn 0.35s ease-out"
                }} key={X}>{!O && <div className={"text-[13px] text-[var(--color-gray-3)] text-center py-12"}>{e("common.loading")}</div>}{O && mt.length === 0 && <div className={"text-[13px] text-[var(--color-red)] bg-[var(--err-weak)] rounded-xl border border-[var(--color-red)]/20 p-4"}>{e("auth.noAuthMethods")}</div>}{O && mt.length > 0 && <Fragment>{mt.length > 1 && <div className={"grid gap-1.5 mb-7 p-1 bg-[var(--color-gray-6)] rounded-xl"} style={{
                            gridTemplateColumns: `repeat(${mt.length}, minmax(0, 1fr))`
                        }}>{mt.map(pe => <button type={"button"} onClick={() => Ze(pe.mode)} className={`h-9 rounded-lg text-[12px] font-semibold transition-all ${o===pe.mode?"bg-card text-[var(--color-gray-1)] shadow-sm":"text-[var(--color-gray-3)] hover:text-[var(--color-gray-1)]"}`} key={pe.mode}>{pe.label}</button>)}</div>}{o === "magic" && q && <AuthProgress current={d} />}{o === "password-login" && q && <form onSubmit={dt}>{<h2 className={"text-[26px] font-bold tracking-tight text-[var(--color-gray-1)] mb-1.5"}>{e("auth.passwordLogin")}</h2>}{<p className={"text-[14px] text-[var(--color-gray-3)] mb-8 leading-relaxed"}>{e("auth.signInDesc")}</p>}{M && <div className={"flex items-center gap-2 text-[13px] text-[var(--color-red)] mb-5 p-3 bg-[var(--err-weak)] rounded-xl border border-[var(--color-red)]/20"}>{<svg width={"14"} height={"14"} viewBox={"0 0 16 16"} fill={"var(--color-red)"}>{<circle cx={"8"} cy={"8"} r={"7"} opacity={".15"} />}{<circle cx={"8"} cy={"11"} r={".8"} />}{<rect x={"7.25"} y={"4"} width={"1.5"} height={"5"} rx={".75"} />}</svg>}{M}</div>}{<div className={"mb-4"}>{<label className={"block text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider mb-2"}>{e("auth.email")}</label>}{<input type={"email"} value={m} onChange={pe => x(pe.target.value)} placeholder={e("auth.emailPlaceholder")} className={ct} autoFocus={!0} />}</div>}{<div className={"mb-7"}>{<label className={"block text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider mb-2"}>{e("auth.password")}</label>}{<input type={"password"} value={k} onChange={pe => D(pe.target.value)} placeholder={e("auth.passwordPlaceholder")} className={ct} />}</div>}{<button type={"submit"} disabled={z || !m.trim() || k.length < 8} className={"w-full py-3.5 bg-[var(--primary)] text-[var(--primary-foreground)] rounded-xl text-[15px] font-semibold transition-all duration-200 disabled:opacity-40 hover:brightness-110 hover:shadow-lg hover:shadow-black/10 active:scale-[0.98]"}>{e(z ? "auth.signingIn" : "auth.signInWithPassword")}</button>}{le && <button type={"button"} onClick={() => Ze("password-register")} className={"w-full mt-4 text-[13px] text-[var(--color-gray-3)] hover:text-[var(--primary)] transition-colors"}>{e("auth.needAccount")}{" "}{e("auth.createWithPassword")}</button>}</form>}{o === "password-register" && q && <form onSubmit={Ut}>{<h2 className={"text-[26px] font-bold tracking-tight text-[var(--color-gray-1)] mb-1.5"}>{e("auth.passwordRegister")}</h2>}{<p className={"text-[14px] text-[var(--color-gray-3)] mb-8 leading-relaxed"}>{e("auth.chooseUsername")}</p>}{M && <div className={"flex items-center gap-2 text-[13px] text-[var(--color-red)] mb-5 p-3 bg-[var(--err-weak)] rounded-xl border border-[var(--color-red)]/20"}>{<svg width={"14"} height={"14"} viewBox={"0 0 16 16"} fill={"var(--color-red)"}>{<circle cx={"8"} cy={"8"} r={"7"} opacity={".15"} />}{<circle cx={"8"} cy={"11"} r={".8"} />}{<rect x={"7.25"} y={"4"} width={"1.5"} height={"5"} rx={".75"} />}</svg>}{M}</div>}{<div className={"mb-4"}>{<label className={"block text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider mb-2"}>{e("auth.email")}</label>}{<input type={"email"} value={m} onChange={pe => x(pe.target.value)} placeholder={e("auth.emailPlaceholder")} className={ct} autoFocus={!0} />}</div>}{<div className={"mb-4"}>{<label className={"block text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider mb-2"}>{e("auth.username")}</label>}{<input type={"text"} value={_} onChange={pe => b(pe.target.value)} placeholder={e("auth.usernamePlaceholder")} className={ct} />}</div>}{<div className={"mb-4"}>{<label className={"block text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider mb-2"}>{e("auth.password")}</label>}{<input type={"password"} value={k} onChange={pe => D(pe.target.value)} placeholder={e("auth.passwordPlaceholder")} className={ct} />}</div>}{<div className={"mb-7"}>{<div className={"flex justify-between mb-2"}>{<label className={"text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider"}>{e("auth.inviteCode")}</label>}{<span className={"text-[11px] text-[var(--color-gray-4)]"}>{e("common.optional")}</span>}</div>}{<input type={"text"} value={y} onChange={pe => j(pe.target.value)} placeholder={e("auth.inviteCodePlaceholder")} className={`${ct} font-mono tracking-wider`} />}</div>}{<button type={"submit"} disabled={z || !m.trim() || !_.trim() || k.length < 8} className={"w-full py-3.5 bg-[var(--primary)] text-[var(--primary-foreground)] rounded-xl text-[15px] font-semibold transition-all duration-200 disabled:opacity-40 hover:brightness-110 hover:shadow-lg hover:shadow-black/10 active:scale-[0.98]"}>{e(z ? "auth.creatingAccount" : "auth.createWithPassword")}</button>}{Z && <button type={"button"} onClick={() => Ze("password-login")} className={"w-full mt-4 text-[13px] text-[var(--color-gray-3)] hover:text-[var(--primary)] transition-colors"}>{e("auth.alreadyHaveAccount")}{" "}{e("auth.signInWithPassword")}</button>}</form>}{o === "magic" && q && d === "email" && <div>{<h2 className={"text-[26px] font-bold tracking-tight text-[var(--color-gray-1)] mb-1.5"}>{e("auth.signIn")}</h2>}{<p className={"text-[14px] text-[var(--color-gray-3)] mb-8 leading-relaxed"}>{e("auth.signInDesc")}</p>}{M && <div className={"flex items-center gap-2 text-[13px] text-[var(--color-red)] mb-5 p-3 bg-[var(--err-weak)] rounded-xl border border-[var(--color-red)]/20"}>{<svg width={"14"} height={"14"} viewBox={"0 0 16 16"} fill={"var(--color-red)"}>{<circle cx={"8"} cy={"8"} r={"7"} opacity={".15"} />}{<circle cx={"8"} cy={"11"} r={".8"} />}{<rect x={"7.25"} y={"4"} width={"1.5"} height={"5"} rx={".75"} />}</svg>}{M}</div>}{<div className={"mb-6"}>{<label className={"block text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider mb-2"}>{e("auth.email")}</label>}{<input type={"email"} value={m} onChange={pe => x(pe.target.value)} placeholder={e("auth.emailPlaceholder")} className={ct} autoFocus={!0} onKeyDown={pe => pe.key === "Enter" && $e()} />}</div>}{<button onClick={$e} disabled={z || !m.trim()} className={"w-full py-3.5 bg-[var(--primary)] text-[var(--primary-foreground)] rounded-xl text-[15px] font-semibold transition-all duration-200 disabled:opacity-40 hover:brightness-110 hover:shadow-lg hover:shadow-black/10 active:scale-[0.98]"}>{z ? <span className={"flex items-center justify-center gap-2"}>{<svg className={"animate-spin h-4 w-4"} viewBox={"0 0 24 24"}>{<circle className={"opacity-25"} cx={"12"} cy={"12"} r={"10"} stroke={"currentColor"} strokeWidth={"4"} fill={"none"} />}{<path className={"opacity-75"} fill={"currentColor"} d={"M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"} />}</svg>}{e("auth.sending")}</span> : e("auth.continueWithEmail")}</button>}</div>}{o === "magic" && q && d === "verify" && <div>{<AuthEmailIcon />}{<h2 className={"text-[26px] font-bold tracking-tight text-[var(--color-gray-1)] mb-1.5 text-center"}>{e("auth.checkInbox")}</h2>}{<p className={"text-[14px] text-[var(--color-gray-3)] mb-8 text-center leading-relaxed"}>{e("auth.codeSentTo")}{" "}{<span className={"font-semibold text-[var(--color-gray-1)]"}>{m}</span>}</p>}{M && <div className={"flex items-center gap-2 text-[13px] text-[var(--color-red)] mb-5 p-3 bg-[var(--err-weak)] rounded-xl border border-[var(--color-red)]/20"}>{<svg width={"14"} height={"14"} viewBox={"0 0 16 16"} fill={"var(--color-red)"}>{<circle cx={"8"} cy={"8"} r={"7"} opacity={".15"} />}{<circle cx={"8"} cy={"11"} r={".8"} />}{<rect x={"7.25"} y={"4"} width={"1.5"} height={"5"} rx={".75"} />}</svg>}{M}</div>}{$ ? <div style={{
                                animation: "fadeSlideIn 0.35s ease-out"
                            }}>{<div className={"mb-6"}>{<label className={"block text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider mb-3 text-center"}>{e("auth.verificationCode")}</label>}{<VerificationCodeInput value={g} onChange={B} onComplete={Ct} disabled={z} />}</div>}{<button onClick={Ct} disabled={z || g.replace(/\s/g, "").length !== 6} className={"w-full py-3.5 bg-[var(--primary)] text-[var(--primary-foreground)] rounded-xl text-[15px] font-semibold transition-all duration-200 disabled:opacity-40 hover:brightness-110 hover:shadow-lg hover:shadow-black/10 active:scale-[0.98]"}>{z ? <span className={"flex items-center justify-center gap-2"}>{<svg className={"animate-spin h-4 w-4"} viewBox={"0 0 24 24"}>{<circle className={"opacity-25"} cx={"12"} cy={"12"} r={"10"} stroke={"currentColor"} strokeWidth={"4"} fill={"none"} />}{<path className={"opacity-75"} fill={"currentColor"} d={"M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"} />}</svg>}{e("auth.verifying")}</span> : e("auth.verify")}</button>}</div> : <div className={"text-center py-4"} style={{
                                animation: "fadeSlideIn 0.4s ease-out"
                            }}>{<div className={"flex items-center justify-center gap-1.5 text-[14px] text-[var(--color-gray-3)] mb-6"}>{<AuthLoadingDot />}{<span className={"ml-1"}>{e("auth.waitingVerification")}</span>}</div>}{<p className={"text-[13px] text-[var(--color-gray-4)] mb-3"}>{e("auth.clickLinkOrWait")}</p>}{<button onClick={() => Y(!0)} className={"text-[13px] font-medium text-[var(--primary)] hover:underline underline-offset-2"}>{e("auth.enterCodeManually")}</button>}</div>}{<div className={"flex items-center justify-between mt-6 pt-5 border-t border-[var(--color-gray-6)]"}>{<button onClick={() => {
                                    Ue("email"), I(!1), Y(!1), B(""), A("")
                                }} className={"text-[13px] text-[var(--color-gray-3)] hover:text-[var(--color-gray-1)] transition-colors flex items-center gap-1"}>{<svg width={"12"} height={"12"} viewBox={"0 0 16 16"} fill={"none"} stroke={"currentColor"} strokeWidth={"2"} strokeLinecap={"round"} strokeLinejoin={"round"}>{<path d={"M10 12L6 8l4-4"} />}</svg>}{e("auth.changeEmail")}</button>}{<button onClick={Qe} disabled={V > 0 || z} className={"text-[13px] font-medium text-[var(--primary)] hover:underline underline-offset-2 disabled:text-[var(--color-gray-4)] disabled:no-underline transition-colors"}>{V > 0 ? e("auth.resendIn", V) : e("auth.resendCode")}</button>}</div>}</div>}{o === "magic" && q && d === "username" && <form onSubmit={ve}>{<div className={"w-14 h-14 rounded-2xl bg-[var(--color-green)]/10 flex items-center justify-center mb-5 mx-auto"}>{<svg width={"28"} height={"28"} viewBox={"0 0 24 24"} fill={"none"} stroke={"var(--color-green)"} strokeWidth={"1.5"} strokeLinecap={"round"} strokeLinejoin={"round"}>{<path d={"M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"} />}{<circle cx={"12"} cy={"7"} r={"4"} />}</svg>}</div>}{<h2 className={"text-[26px] font-bold tracking-tight text-[var(--color-gray-1)] mb-1.5 text-center"}>{e("auth.welcomeAboard")}</h2>}{<p className={"text-[14px] text-[var(--color-gray-3)] mb-8 text-center leading-relaxed"}>{e("auth.chooseUsername")}</p>}{M && <div className={"flex items-center gap-2 text-[13px] text-[var(--color-red)] mb-5 p-3 bg-[var(--err-weak)] rounded-xl border border-[var(--color-red)]/20"}>{<svg width={"14"} height={"14"} viewBox={"0 0 16 16"} fill={"var(--color-red)"}>{<circle cx={"8"} cy={"8"} r={"7"} opacity={".15"} />}{<circle cx={"8"} cy={"11"} r={".8"} />}{<rect x={"7.25"} y={"4"} width={"1.5"} height={"5"} rx={".75"} />}</svg>}{M}</div>}{<div className={"mb-4"}>{<label className={"block text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider mb-2"}>{e("auth.username")}</label>}{<input type={"text"} value={_} onChange={pe => b(pe.target.value)} placeholder={e("auth.usernamePlaceholder")} className={ct} autoFocus={!0} />}</div>}{<div className={"mb-7"}>{<div className={"flex justify-between mb-2"}>{<label className={"text-[12px] font-semibold text-[var(--color-gray-2)] uppercase tracking-wider"}>{e("auth.inviteCode")}</label>}{<span className={"text-[11px] text-[var(--color-gray-4)]"}>{e("common.optional")}</span>}</div>}{<input type={"text"} value={y} onChange={pe => j(pe.target.value)} placeholder={e("auth.inviteCodePlaceholder")} className={`${ct} font-mono tracking-wider`} />}{<p className={"text-[11px] text-[var(--color-gray-4)] mt-1.5 leading-relaxed"}>{e("auth.inviteCodeHint")}</p>}</div>}{<button type={"submit"} disabled={z || !_.trim()} className={"w-full py-3.5 bg-[var(--primary)] text-[var(--primary-foreground)] rounded-xl text-[15px] font-semibold transition-all duration-200 disabled:opacity-40 hover:brightness-110 hover:shadow-lg hover:shadow-black/10 active:scale-[0.98]"}>{z ? <span className={"flex items-center justify-center gap-2"}>{<svg className={"animate-spin h-4 w-4"} viewBox={"0 0 24 24"}>{<circle className={"opacity-25"} cx={"12"} cy={"12"} r={"10"} stroke={"currentColor"} strokeWidth={"4"} fill={"none"} />}{<path className={"opacity-75"} fill={"currentColor"} d={"M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"} />}</svg>}{e("auth.creatingAccount")}</span> : e("auth.createAccount")}</button>}</form>}</Fragment>}</div>}</div>}{<style>{`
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
      `}</style>}</div>
}
