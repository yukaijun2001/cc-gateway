import * as p from 'react';
import { Fragment } from 'react';
import type { SubmitEvent } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useTranslation, LocaleToggle } from '../../locale/locale.tsx';
import { useAuth } from '../../store/preserved-console.ts';
import { resolveAuthMode } from './auth-mode.ts';
import type { AuthMode } from './auth-mode.ts';
import { consoleApi } from '../../api/client.ts';
import { AuthProgress, AuthEmailIcon, AuthLoadingDot } from './auth-controls.tsx';
import { DataPanelSkeleton, LoadError } from '../../components/skeleton.tsx';
import { OtpCapsule } from './otp-capsule.tsx';
import { AuthScene, AuthCard, AuthBubbles, AuthGo, authActionClass, authPrimaryButtonClass, authInputClass, authErrorClass } from './auth-scene.tsx';
export const defaultAuthSupportEmail = "Claude";
export async function loadAuthSupportEmail() {
    try {
        const t = await consoleApi.requestJson<{value?: unknown}>("/public/console-identifier");
        return typeof t.value == "string" ? t.value : "";
    } catch {return "";}
}
export function AuthenticationPage() {
    const [methodsError, setMethodsError] = p.useState<string | null>(null);
    const [methodsRevision, setMethodsRevision] = p.useState(0);
    const e = useTranslation(),
        [t] = useSearchParams(),
        r = t.get("step"),
        s = resolveAuthMode(t.get("mode")),
        i = t.get("verified_token") ?? t.get("verifiedToken"),
        a = t.get("email"),
        [o, u] = p.useState(s),
        [d, h] = p.useState(r === "username" ? "username" : "email"),
        [m, x] = p.useState(a ?? ""),
        magicResult = p.useRef<{ needsUsername?: boolean; verifiedToken?: string } | null>(null),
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
        [twoFactorVerified, setTwoFactorVerified] = p.useState(!1),
        twoFactorResult = p.useRef<{access_token:string;user:Record<string,unknown>}|null>(null),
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
            L(ke => ke + 1), u(pe), A(""), h("email"), I(!1), Y(!1), setTwoFactor(null), setTwoFactorVerified(!1)
        }, []);
    p.useEffect(() => {
        let pe = !0;
        N(!1); setMethodsError(null);
        return re().then(ke => {
            if (!pe) return;
            s === "magic" && ke.includes("magic_code") || s === "password-login" && ke.includes("password_login") || s === "password-register" && ke.includes("password_register") || (ke.includes("magic_code") ? u("magic") : ke.includes("password_login") ? u("password-login") : ke.includes("password_register") && u("password-register")), N(!0)
        }).catch(cause => {
            if (pe) setMethodsError(cause instanceof Error ? cause.message : '登录方式读取失败');
        }), () => {
            pe = !1
        }
    }, [re, s, methodsRevision]), p.useEffect(() => {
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
                await ue(m.trim()), W(60)
            } catch (pe) {
                A((pe as Error).message)
            } finally {
                G(!1)
            }
        }
    }, Ct = async (code: string): Promise<true | string> => {
        A(""), G(!0);
        try {
            const ke = await ye(m.trim(), code);
            magicResult.current = ke;
            return !0
        } catch (ke) {
            return (ke as Error).message
        } finally {
            G(!1)
        }
    }, finishMagic = () => {
        const ke = magicResult.current;
        ke?.needsUsername && (E(ke.verifiedToken!), Ue("username"))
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
    }, verifyTwoFactor = async (code: string): Promise<true | string> => {
        if (!twoFactor) return '请重新登录';
        A(''); G(!0);
        try { const result = await consoleApi.requestJson<{access_token?:string;user?:Record<string,unknown>}>('/auth/2fa/verify', { method:'POST', body:JSON.stringify({challenge_token:twoFactor.challenge_token, code}) }); if (!result.access_token || !result.user) throw Error('二次验证响应无效'); twoFactorResult.current = { access_token: result.access_token, user: result.user }; return !0; }
        catch (ke) { return (ke as Error).message; } finally { G(!1); }
    }, finishTwoFactor = () => {
        const result = twoFactorResult.current;
        if (!result) return;
        consoleApi.setToken(result.access_token); useAuth.setState({ user: result.user as never, loading:false }); _e('/');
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
    }, ct = authInputClass, mt: {mode: AuthMode; label: string}[] = [...De ? [{
        mode: "magic" as const,
        label: e("auth.magicCode")
    }] : [], ...Z ? [{
        mode: "password-login" as const,
        label: e("auth.passwordLogin")
    }] : [], ...le ? [{
        mode: "password-register" as const,
        label: e("auth.passwordRegister")
    }] : []], q = o === "magic" && De || o === "password-login" && Z || o === "password-register" && le;
    const errorBox = M && <div className={`${authErrorClass} mb-5`}><svg width={"14"} height={"14"} viewBox={"0 0 16 16"} fill={"var(--err)"} className={"shrink-0"}><circle cx={"8"} cy={"8"} r={"7"} opacity={".15"} /><circle cx={"8"} cy={"11"} r={".8"} /><rect x={"7.25"} y={"4"} width={"1.5"} height={"5"} rx={".75"} /></svg>{M}</div>,
        label = (text: string) => <label className={"block text-[13px] font-semibold text-[var(--ink-2)] mb-2"}>{text}</label>,
        heading = (title: string, desc: p.ReactNode, centered = false) => <><h2 className={`text-[24px] font-semibold tracking-tight text-[var(--ink)] mb-1.5 ${centered ? "text-center" : ""}`}>{title}</h2><p className={`text-[14px] text-[var(--ink-3)] mb-7 leading-relaxed ${centered ? "text-center" : ""}`}>{desc}</p></>,
        actions = <><button onClick={() => _e("/admin-login")} className={authActionClass} title={e("auth.adminLogin")}><svg width={"14"} height={"14"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2"} strokeLinecap={"round"} strokeLinejoin={"round"}><rect x={"4"} y={"10"} width={"16"} height={"11"} rx={"2.5"} /><path d={"M8 10V7a4 4 0 0 1 8 0v3"} /></svg>{e("auth.adminLogin")}</button><LocaleToggle className={authActionClass} /></>;
    if (twoFactor) return <AuthScene brand={R} actions={actions}><AuthCard error={M} busy={z} celebrateKey={twoFactorVerified ? "2fa-ok" : "2fa"} shakeOnError={!1}><div className={"auth-step space-y-5"}><div><h1 className={"text-[22px] font-semibold tracking-tight text-[var(--ink)] mb-1.5"}>{twoFactor.setup ? '绑定 Authenticator' : '二次验证'}</h1>{twoFactor.setup ? <p className={"text-[14px] text-[var(--ink-2)]"}>首次登录请扫描二维码，然后输入手机 Authenticator 显示的 6 位验证码。</p> : <p className={"text-[14px] text-[var(--ink-2)]"}>请输入 Authenticator 当前显示的 6 位验证码。</p>}</div>{twoFactor.setup && twoFactor.qr_code && <img src={twoFactor.qr_code} alt={"Authenticator 绑定二维码"} className={"w-[240px] h-[240px] mx-auto rounded-[12px] bg-white p-2"} />}{twoFactor.setup && twoFactor.secret && <p className={"text-[12px] font-mono break-all text-[var(--ink-3)]"}>手动密钥：{twoFactor.secret}</p>}<OtpCapsule onVerify={verifyTwoFactor} onAccepted={() => setTwoFactorVerified(!0)} onVerified={finishTwoFactor} onError={A} />{M && <p className={authErrorClass}>{M}</p>}<button type={"button"} disabled={z || twoFactorVerified} onClick={() => { setTwoFactor(null); A(''); }} className={"w-full text-[13px] text-[var(--ink-3)] hover:text-[var(--ink)] transition-colors disabled:opacity-40"}>返回密码登录</button></div></AuthCard></AuthScene>;
    return <AuthScene brand={R} actions={actions} footer={e("brand.poweredBy")}><AuthCard error={M} busy={z} celebrateKey={o === "magic" && d !== "email" ? d : ""} shakeOnError={!(o === "magic" && d === "verify" && $)}><div className={"auth-step"} key={X}>
        {!O && (methodsError ? <LoadError message={methodsError} onRetry={() => setMethodsRevision(value => value + 1)} /> : <DataPanelSkeleton label={e("common.loading")} formFields={2} rows={0} />)}
        {O && mt.length === 0 && <div className={`${authErrorClass} p-4`}>{e("auth.noAuthMethods")}</div>}
        {O && mt.length > 0 && <Fragment>
            {mt.length > 1 && <div className={"grid gap-0.5 mb-7 p-[3px] bg-[var(--muted)] border border-[var(--rule)] rounded-full"} style={{ gridTemplateColumns: `repeat(${mt.length}, minmax(0, 1fr))` }}>{mt.map(pe => <button type={"button"} onClick={() => Ze(pe.mode)} className={`h-8 rounded-full text-[13px] transition-[color,background-color,box-shadow,transform] active:scale-95 ${o === pe.mode ? "bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-[var(--shadow-sm)]" : "text-[var(--ink-3)] font-medium hover:text-[var(--ink)]"}`} key={pe.mode}>{pe.label}</button>)}</div>}
            {o === "magic" && q && <AuthProgress current={d} />}
            {o === "password-login" && q && <form onSubmit={dt}>
                {heading(e("auth.passwordLogin"), e("auth.signInDesc"))}{errorBox}
                <div className={"mb-4"}>{label(e("auth.email"))}<input type={"email"} value={m} onChange={pe => x(pe.target.value)} placeholder={e("auth.emailPlaceholder")} className={ct} autoFocus={!0} /></div>
                <div className={"mb-7"}>{label(e("auth.password"))}<input type={"password"} value={k} onChange={pe => D(pe.target.value)} placeholder={e("auth.passwordPlaceholder")} className={ct} /></div>
                <button type={"submit"} data-splash disabled={z || !m.trim() || k.length < 8} className={authPrimaryButtonClass}>{z ? <AuthBubbles label={e("auth.signingIn")} /> : <AuthGo label={e("auth.signInWithPassword")} />}</button>
                {le && <button type={"button"} onClick={() => Ze("password-register")} className={"w-full mt-4 text-[14px] text-[var(--ink-3)] hover:text-[var(--accent)] transition-colors"}>{e("auth.needAccount")}{" "}{e("auth.createWithPassword")}</button>}
            </form>}
            {o === "password-register" && q && <form onSubmit={Ut}>
                {heading(e("auth.passwordRegister"), e("auth.chooseUsername"))}{errorBox}
                <div className={"mb-4"}>{label(e("auth.email"))}<input type={"email"} value={m} onChange={pe => x(pe.target.value)} placeholder={e("auth.emailPlaceholder")} className={ct} autoFocus={!0} /></div>
                <div className={"mb-4"}>{label(e("auth.username"))}<input type={"text"} value={_} onChange={pe => b(pe.target.value)} placeholder={e("auth.usernamePlaceholder")} className={ct} /></div>
                <div className={"mb-4"}>{label(e("auth.password"))}<input type={"password"} value={k} onChange={pe => D(pe.target.value)} placeholder={e("auth.passwordPlaceholder")} className={ct} /></div>
                <div className={"mb-7"}><div className={"flex justify-between mb-2"}><label className={"text-[13px] font-semibold text-[var(--ink-2)]"}>{e("auth.inviteCode")}</label><span className={"text-[12.5px] text-[var(--ink-3)]"}>{e("common.optional")}</span></div><input type={"text"} value={y} onChange={pe => j(pe.target.value)} placeholder={e("auth.inviteCodePlaceholder")} className={ct} /></div>
                <button type={"submit"} data-splash disabled={z || !m.trim() || !_.trim() || k.length < 8} className={authPrimaryButtonClass}>{z ? <AuthBubbles label={e("auth.creatingAccount")} /> : <AuthGo label={e("auth.createWithPassword")} />}</button>
                {Z && <button type={"button"} onClick={() => Ze("password-login")} className={"w-full mt-4 text-[14px] text-[var(--ink-3)] hover:text-[var(--accent)] transition-colors"}>{e("auth.alreadyHaveAccount")}{" "}{e("auth.signInWithPassword")}</button>}
            </form>}
            {o === "magic" && q && d === "email" && <div>
                {heading(e("auth.signIn"), e("auth.signInDesc"))}{errorBox}
                <div className={"mb-6"}>{label(e("auth.email"))}<input type={"email"} value={m} onChange={pe => x(pe.target.value)} placeholder={e("auth.emailPlaceholder")} className={ct} autoFocus={!0} onKeyDown={pe => pe.key === "Enter" && $e()} /></div>
                <button onClick={$e} data-splash disabled={z || !m.trim()} className={authPrimaryButtonClass}>{z ? <AuthBubbles label={e("auth.sending")} /> : <AuthGo label={e("auth.continueWithEmail")} />}</button>
            </div>}
            {o === "magic" && q && d === "verify" && <div>
                <AuthEmailIcon />
                {heading(e("auth.checkInbox"), <>{e("auth.codeSentTo")}{" "}<span className={"font-semibold text-[var(--ink)]"}>{m}</span></>, true)}{errorBox}
                {$ ? <div className={"auth-step"}>
                    <div className={"mb-2"}><label className={"block text-[13px] font-semibold text-[var(--ink-2)] mb-3 text-center"}>{e("auth.verificationCode")}</label><OtpCapsule onVerify={Ct} onVerified={finishMagic} onError={A} /></div>
                </div> : <div className={"auth-step text-center py-4"}>
                    <div className={"flex items-center justify-center gap-1.5 text-[14px] text-[var(--ink-3)] mb-6"}><AuthLoadingDot /><span className={"ml-1"}>{e("auth.waitingVerification")}</span></div>
                    <p className={"text-[14px] text-[var(--ink-3)] mb-3"}>{e("auth.clickLinkOrWait")}</p>
                    <button onClick={() => Y(!0)} className={"text-[14px] font-medium text-[var(--accent)] hover:underline underline-offset-2"}>{e("auth.enterCodeManually")}</button>
                </div>}
                <div className={"flex items-center justify-between mt-6 pt-5 border-t border-[var(--rule)]"}>
                    <button onClick={() => { Ue("email"), I(!1), Y(!1), A("") }} className={"group text-[14px] text-[var(--ink-3)] hover:text-[var(--ink)] transition-colors flex items-center gap-1"}><svg className={"transition-transform group-hover:-translate-x-0.5"} width={"12"} height={"12"} viewBox={"0 0 16 16"} fill={"none"} stroke={"currentColor"} strokeWidth={"2"} strokeLinecap={"round"} strokeLinejoin={"round"}><path d={"M10 12L6 8l4-4"} /></svg>{e("auth.changeEmail")}</button>
                    <button onClick={Qe} disabled={V > 0 || z} className={"text-[14px] font-medium text-[var(--accent)] hover:underline underline-offset-2 disabled:text-[var(--ink-3)] disabled:no-underline transition-colors"}>{V > 0 ? e("auth.resendIn", V) : e("auth.resendCode")}</button>
                </div>
            </div>}
            {o === "magic" && q && d === "username" && <form onSubmit={ve}>
                <div className={"w-14 h-14 rounded-2xl bg-[var(--ok-weak)] flex items-center justify-center mb-5 mx-auto"}><svg width={"28"} height={"28"} viewBox={"0 0 24 24"} fill={"none"} stroke={"var(--ok)"} strokeWidth={"1.5"} strokeLinecap={"round"} strokeLinejoin={"round"}><path d={"M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"} /><circle cx={"12"} cy={"7"} r={"4"} /></svg></div>
                {heading(e("auth.welcomeAboard"), e("auth.chooseUsername"), true)}{errorBox}
                <div className={"mb-4"}>{label(e("auth.username"))}<input type={"text"} value={_} onChange={pe => b(pe.target.value)} placeholder={e("auth.usernamePlaceholder")} className={ct} autoFocus={!0} /></div>
                <div className={"mb-7"}><div className={"flex justify-between mb-2"}><label className={"text-[13px] font-semibold text-[var(--ink-2)]"}>{e("auth.inviteCode")}</label><span className={"text-[12.5px] text-[var(--ink-3)]"}>{e("common.optional")}</span></div><input type={"text"} value={y} onChange={pe => j(pe.target.value)} placeholder={e("auth.inviteCodePlaceholder")} className={ct} /><p className={"text-[12.5px] text-[var(--ink-3)] mt-1.5 leading-relaxed"}>{e("auth.inviteCodeHint")}</p></div>
                <button type={"submit"} data-splash disabled={z || !_.trim()} className={authPrimaryButtonClass}>{z ? <AuthBubbles label={e("auth.creatingAccount")} /> : <AuthGo label={e("auth.createAccount")} />}</button>
            </form>}
        </Fragment>}
    </div></AuthCard></AuthScene>;
}
