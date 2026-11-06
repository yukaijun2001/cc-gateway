import * as p from 'react';
import {Fragment} from 'react';
import type {ComponentType} from 'react';
import {useNavigate as ai,NavLink as NavLink,Outlet as Outlet,Routes as _q,Route as Lt,Navigate as Ma} from 'react-router-dom';
import {ExistingRouteTreeProvider as RouteTreeProvider, PageRequestBoundary} from '../router.tsx';
import {useAuth as Or,useFeatures as u4,useSidebar as m9,useTheme as F9} from '../store/preserved-console.ts';
import {isPlatformAdministrator as yl,isVendor as si} from '../permissions/console-access.ts';
import {RequireSession as RequireSession,RequireGuest as Nbe,RequirePlatformAdministrator as Ebe,RequireVendorManager as Dbe,RequireAccountPoolAccess as Obe,RequireAdminConsole as Abe,RequireAccountOperator as Tbe,RequireUserConsole as Pbe} from '../pages/route-guards.tsx';
import {LocaleProvider as LocaleProvider,LocaleToggle as LocaleToggle} from '../locale/locale.tsx';
import {SegmentedControl as _r} from '../components/console-controls.tsx';
import {consoleNavigation as tK,consoleRoleLabel as rK} from './navigation.ts';
import {ConsoleDialogHost as D9} from './dialogs.tsx';
import {defaultAuthSupportEmail as DEFAULT_DOCUMENT_TITLE,loadAuthSupportEmail as fetchPublicConsoleTitle} from '../pages/auth/authentication.tsx';
import {settingsResources} from '../api/extended-resources.ts';
import {consoleApi} from '../api/client.ts';
function Bk(){return u4(state=>state.enabled)}
export interface ConsoleRouteComponents {dK:ComponentType;hK:ComponentType;fK:ComponentType;XK:ComponentType;IK:ComponentType;uW:ComponentType;xW:ComponentType;EW:ComponentType;$W:ComponentType;JW:ComponentType;ZW:ComponentType;oJ:ComponentType;hJ:ComponentType;QK:ComponentType;Dee:ComponentType;Kee:ComponentType;Lee:ComponentType;Sbe:ComponentType;Bbe:ComponentType;bbe:ComponentType;Wee:ComponentType;_J:ComponentType;ute:ComponentType;Ste:ComponentType;Ote:ComponentType;Mte:ComponentType;Rte:ComponentType;$te:ComponentType;Kte:ComponentType;Qte:ComponentType;tre:ComponentType;bre:ComponentType;Pre:ComponentType;Hre:ComponentType;Gre:ComponentType;Kre:ComponentType;ene:ComponentType;hne:ComponentType;vne:ComponentType;Kne:ComponentType;cbe:ComponentType;SysMonPage:ComponentType;dbe:ComponentType}
const    LightThemeIcon = () => <svg width={"13"} height={"13"} viewBox={"0 0 16 16"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.5"} strokeLinecap={"round"}>{<circle cx={"8"} cy={"8"} r={"3"} />}{<line x1={"8"} y1={"1"} x2={"8"} y2={"2.5"} />}{<line x1={"8"} y1={"13.5"} x2={"8"} y2={"15"} />}{<line x1={"1"} y1={"8"} x2={"2.5"} y2={"8"} />}{<line x1={"13.5"} y1={"8"} x2={"15"} y2={"8"} />}{<line x1={"3.05"} y1={"3.05"} x2={"4.11"} y2={"4.11"} />}{<line x1={"11.89"} y1={"11.89"} x2={"12.95"} y2={"12.95"} />}{<line x1={"12.95"} y1={"3.05"} x2={"11.89"} y2={"4.11"} />}{<line x1={"4.11"} y1={"11.89"} x2={"3.05"} y2={"12.95"} />}</svg>,
    DarkThemeIcon = () => <svg width={"13"} height={"13"} viewBox={"0 0 16 16"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.5"} strokeLinecap={"round"} strokeLinejoin={"round"}>{<path d={"M13.5 10.5A6 6 0 015.5 2.5a6 6 0 108 8z"} />}</svg>,
    SystemThemeIcon = () => <svg width={"13"} height={"13"} viewBox={"0 0 16 16"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.5"} strokeLinecap={"round"} strokeLinejoin={"round"}>{<rect x={"1"} y={"2"} width={"14"} height={"10"} rx={"1.5"} />}{<line x1={"5.5"} y1={"14"} x2={"10.5"} y2={"14"} />}{<line x1={"8"} y1={"12"} x2={"8"} y2={"14"} />}</svg>,
    themeChoices = [{
        value: "light",
        icon: LightThemeIcon,
        label: "明亮"
    }, {
        value: "system",
        icon: SystemThemeIcon,
        label: "跟随系统"
    }, {
        value: "dark",
        icon: DarkThemeIcon,
        label: "暗色"
    }];
export function ThemeToggle() {
    const {
        theme: e,
        setTheme: t
    } = F9();
    return <div className={"flex items-center gap-0.5 rounded p-0.5 bg-muted"}>{themeChoices.map(({
            value: r,
            icon: ThemeIcon,
            label: i
        }) => <button title={i} onClick={() => t(r)} className={`flex items-center justify-center w-5 h-5 rounded transition-colors ${e===r?"bg-card text-foreground shadow-[var(--shadow-elev)]":"text-muted-foreground hover:text-foreground"}`} key={r}>{<ThemeIcon />}</button>)}</div>
}
export function ConsoleLayout() {
    const {
        user: e,
        logout: t
    } = Or(), r = ai(), {
        viewAs: s,
        setViewAs: i,
        sidebarOpen: a,
        toggleSidebar: o,
        setSidebarOpen: u
    } = m9(), d = yl(e), h = Bk(), m = tK(e, s, {
        openaiFeaturesEnabled: h
    }), x = d && !si(e) && s === "admin", [g, B] = p.useState("");
    p.useEffect(() => {
        let b = !0;
        const controller = new AbortController();
        B("");
        const y = () => {
            x && settingsResources.listConsoleIdentifier(controller.signal).then(j => {
                b && B(j.value)
            }).catch(() => {})
        };
        const updated = () => { consoleApi.invalidate(); y(); };
        return y(), window.addEventListener("console-identifier-updated", updated), () => {
            b = !1, controller.abort(), window.removeEventListener("console-identifier-updated", updated)
        }
    }, [x, e == null ? void 0 : e.id]);
    const _ = () => u(!1);
    return <div className={"flex h-screen overflow-hidden bg-background text-foreground"}>{<div className={"md:hidden fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-3 bg-card border-b border-border"}>{<button onClick={o} className={"w-6 h-6 text-[18px]"}>{"☰"}</button>}{<span className={"text-[14px] font-semibold"}>{"Claude Gateway"}</span>}{<div className={"w-6"} />}</div>}{a && <div className={"fixed inset-0 bg-[var(--scrim)] z-30 md:hidden"} onClick={_} />}{<aside className={`${a?"translate-x-0":"-translate-x-full"} md:translate-x-0 md:relative fixed inset-y-0 left-0 z-40 w-[220px] transition-transform duration-200 bg-card border-r border-border flex flex-col shrink-0`}>{<div className={"px-5 pt-5 pb-3"}>{<div className={"text-[15px] font-semibold tracking-tight"}>{"Claude Gateway"}</div>}{x && g && <div className={"text-[13px] font-medium mt-1 break-all"}>{g}</div>}{<div className={"text-[11px] text-muted-foreground mt-1"}>{rK(e, s)}</div>}</div>}{d && !si(e) && <div className={"px-5 pb-3"}>{<_r value={s} options={[{
                        value: "user",
                        label: "用户视角"
                    }, {
                        value: "admin",
                        label: "管理视角"
                    }]} onChange={b => { i(b); r(b === "admin" ? "/admin" : "/", { replace: true }); }} />}</div>}{<nav className={"flex-1 overflow-y-auto pb-4"}>{m.map(b => <div className={"mb-1"} key={b.title}>{<div className={"px-5 pt-3 pb-1 text-[10px] text-muted-foreground uppercase tracking-[0.14em] font-medium"}>{b.title}</div>}{b.items.map(y => <NavLink to={y.path} end={y.path === "/" || y.path === "/admin"} onClick={_} className={({
                            isActive: j
                        }) => `block px-5 py-1.5 text-[13px] border-l-[2.5px] transition-colors ${j?"border-primary bg-secondary text-primary font-medium":"border-transparent text-muted-foreground hover:text-foreground"}`} key={y.path}>{y.label}</NavLink>)}</div>)}</nav>}{<div className={"px-5 py-4 border-t border-border"}>{<div className={"text-[13px] font-medium truncate"}>{e == null ? void 0 : e.username}</div>}{<div className={"text-[11px] text-muted-foreground truncate"}>{e == null ? void 0 : e.email}</div>}{<div className={"flex items-center gap-3 mt-2"}>{<button onClick={async () => {
                            await t(), r("/auth")
                        }} className={"text-[12px] text-muted-foreground hover:text-destructive"}>{"退出"}</button>}{<LocaleToggle />}{<ThemeToggle />}</div>}</div>}</aside>}{<main className={"min-w-0 flex-1 overflow-auto p-4 pt-16 sm:p-7 md:pt-7"}>{<PageRequestBoundary><Outlet /></PageRequestBoundary>}</main>}</div>
}
export function normalizeConsoleTitle(e:unknown) {
    return (typeof e == "string" ? e.trim() : "") || DEFAULT_DOCUMENT_TITLE
}
export function setConsoleTitle(e:unknown) {
    const t = normalizeConsoleTitle(e);
    return typeof document < "u" && (document.title = t), t
}

export function createConsoleShell({Components}:{Components:ConsoleRouteComponents}){
function ConsoleRoutes() {
    const e = Or(r => r.fetchMe),
        t = u4(r => r.load);
    return p.useEffect(() => {
        e()
    }, [e]), p.useEffect(() => {
        t()
    }, [t]), <RouteTreeProvider>{<_q>{<Lt element={<Nbe />}>{<Lt path={"/auth"} element={<Components.dK />} />}{<Lt path={"/auth/callback"} element={<Components.hK />} />}</Lt>}{<Lt path={"/admin-login"} element={<Components.fK />} />}{<Lt path={"/key-usage"} element={<Components.XK />} />}{<Lt path={"/login"} element={<Ma to={"/auth?mode=password-login"} replace={!0} />} />}{<Lt path={"/register"} element={<Ma to={"/auth?mode=password-register"} replace={!0} />} />}{<Lt element={<RequireSession />}>{<Lt element={<ConsoleLayout />}>{<Lt path={"/usage"} element={<Components.IK />} />}{<Lt element={<Pbe />}>{<Lt path={"/"} element={<Components.uW />} />}{<Lt path={"/logs"} element={<Components.xW />} />}{<Lt path={"/clients"} element={<Components.EW />} />}{<Lt path={"/billing"} element={<Components.$W />} />}{<Lt path={"/plans"} element={<Components.JW />} />}{<Lt path={"/checkout/:planId"} element={<Components.ZW />} />}{<Lt path={"/checkout/result"} element={<Components.oJ />} />}{<Lt path={"/settings"} element={<Components.hJ />} />}</Lt>}{<Lt path={"/dev/kit"} element={<Components.QK />} />}{<Lt element={<Obe />}>{<Lt path={"/admin/account"} element={<Ma to={"/admin/accounts"} replace={!0} />} />}{<Lt path={"/admin/accounts"} element={<Components.Dee />} />}</Lt>}{<Lt element={<Abe />}>{<Lt path={"/admin/proxies"} element={<Components.Kee />} />}</Lt>}{<Lt element={<Tbe />}>{<Lt path={"/admin/archived-accounts"} element={<Components.Lee />} />}{<Lt path={"/admin/vendor-usage"} element={<Components.Sbe />} />}</Lt>}{<Lt element={<Dbe />}>{<Lt path={"/admin/vendors"} element={<Components.Bbe />} />}{<Lt path={"/admin/vendors/:id"} element={<Components.bbe />} />}</Lt>}{<Lt element={<Ebe />}>{<Lt path={"/admin/proxy-errors/:proxyId"} element={<Components.Wee />} />}{<Lt path={"/admin"} element={<Components._J />} />}{<Lt path={"/admin/policy-templates"} element={<Components.ute />} />}{<Lt path={"/admin/onboarding"} element={<Components.Ste />} />}{<Lt path={"/admin/cc-disguise"} element={<Components.Ote />} />}{<Lt path={"/admin/tls-profiles"} element={<Components.Mte />} />}{<Lt path={"/admin/groups"} element={<Components.Rte />} />}{<Lt path={"/admin/claude-openai-model-mappings"} element={<Components.$te />} />}{<Lt path={"/admin/users"} element={<Components.Kte />} />}{<Lt path={"/admin/plans"} element={<Components.Qte />} />}{<Lt path={"/admin/campaigns"} element={<Components.tre />} />}{<Lt path={"/admin/logs"} element={<Components.bre />} />}{<Lt path={"/admin/log-export"} element={<Components.Pre />} />}{<Lt path={"/admin/moderation-logs"} element={<Components.Hre />} />}{<Lt path={"/admin/key-usage"} element={<Components.Gre />} />}{<Lt path={"/admin/metrics"} element={<Components.Kre />} />}{<Lt path={"/admin/account-lifecycle"} element={<Components.ene />} />}{<Lt path={"/admin/alerts"} element={<Components.hne />} />}{<Lt path={"/admin/audit"} element={<Components.vne />} />}{<Lt path={"/admin/system"} element={<Components.Kne />} />}{<Lt path={"/admin/host-monitor"} element={<Components.cbe />} />}{<Lt path={"/admin/system-monitor"} element={<Components.SysMonPage />} />}{<Lt path={"/admin/kibana"} element={<Components.dbe />} />}</Lt>}{<Lt path={"*"} element={<Ma to={"/"} replace={!0} />} />}</Lt>}</Lt>}</_q>}</RouteTreeProvider>
}
function ConsoleRoot() {
    return p.useEffect(() => {
        let e = !0;
        const t = () => {
            fetchPublicConsoleTitle().then(r => {
                e && setConsoleTitle(r)
            })
        };
        const updated = () => { consoleApi.invalidate(); t(); };
        return t(), window.addEventListener("console-identifier-updated", updated), () => {
            e = !1, window.removeEventListener("console-identifier-updated", updated)
        }
    }, []), <LocaleProvider>{<ConsoleRoutes />}{<D9 />}</LocaleProvider>
}
return {ConsoleRoutes,ConsoleRoot};
}
