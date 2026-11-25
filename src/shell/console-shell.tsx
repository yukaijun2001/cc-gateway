import * as p from 'react';
import {Fragment} from 'react';
import type {ComponentType} from 'react';
import {useNavigate as ai,useLocation,NavLink as NavLink,Outlet as Outlet,Routes as _q,Route as Lt,Navigate as Ma} from 'react-router-dom';
import {ExistingRouteTreeProvider as RouteTreeProvider, PageRequestBoundary as RequestBoundary} from '../router.tsx';
import {useAuth as Or,useFeatures as u4,useSidebar as m9} from '../store/preserved-console.ts';
import {isPlatformAdministrator as yl,isVendor as si} from '../permissions/console-access.ts';
import {RequireSession as RequireSession,RequireGuest as Nbe,RequirePlatformAdministrator as Ebe,RequireVendorManager as Dbe,RequireAccountPoolAccess as Obe,RequireAdminConsole as Abe,RequireAccountOperator as Tbe,RequireUserConsole as Pbe} from '../pages/route-guards.tsx';
import {LocaleProvider as LocaleProvider} from '../locale/locale.tsx';
import {SegmentedControl as _r} from '../components/console-controls.tsx';
import {consoleNavigation as tK,consoleRoleLabel as rK,navigationIcon} from './navigation.ts';
import {ArrowLeftRight,Menu,PanelLeftClose,PanelLeftOpen} from 'lucide-react';
import claudeLogo from '../assets/claude-logo.png';
import {AccountMenu} from './account-menu.tsx';
import {useRailTip,useSidebarCollapse} from './side-rail.tsx';
import {ConsoleDialogHost as D9} from './dialogs.tsx';
import {defaultAuthSupportEmail as DEFAULT_DOCUMENT_TITLE,loadAuthSupportEmail as fetchPublicConsoleTitle} from '../pages/auth/authentication.tsx';
import {settingsResources} from '../api/extended-resources.ts';
import {consoleApi} from '../api/client.ts';
import {PageSkeleton} from './shell-skeleton.tsx';
import {startBootReads} from '../api/console-boot-reads.ts';
import {connectConsoleUpdates} from '../api/console-updates.ts';
import {prefetchConsoleRoutes} from '../api/console-prefetch.ts';
import {consolePrincipalScope} from '../api/console-read-paths.ts';
function Bk(){return u4(state=>state.enabled)}
function isGuestRoute(pathname: string) {
    return pathname === '/auth' || pathname.startsWith('/auth/') || pathname === '/login' || pathname === '/register' || pathname === '/admin-login';
}
function PageRequestBoundary({children}: {children:p.ReactNode}) {
    const user = Or(state => state.user);
    const principalKey = consolePrincipalScope(user);
    return <RequestBoundary key={principalKey}>{children}</RequestBoundary>;
}
export interface ConsoleRouteComponents {dK:ComponentType;hK:ComponentType;fK:ComponentType;XK:ComponentType;IK:ComponentType;uW:ComponentType;xW:ComponentType;EW:ComponentType;$W:ComponentType;JW:ComponentType;ZW:ComponentType;oJ:ComponentType;hJ:ComponentType;QK:ComponentType;Dee:ComponentType;Kee:ComponentType;Lee:ComponentType;Sbe:ComponentType;Bbe:ComponentType;bbe:ComponentType;Wee:ComponentType;_J:ComponentType;ute:ComponentType;Ste:ComponentType;Ote:ComponentType;Mte:ComponentType;Rte:ComponentType;$te:ComponentType;Kte:ComponentType;Qte:ComponentType;tre:ComponentType;bre:ComponentType;Pre:ComponentType;Hre:ComponentType;Gre:ComponentType;Kre:ComponentType;ene:ComponentType;hne:ComponentType;vne:ComponentType;Kne:ComponentType;cbe:ComponentType;SysMonPage:ComponentType;dbe:ComponentType}
export function ConsoleLayout() {
    const {
        user: e,
        logout: t
    } = Or(), r = ai(), {pathname} = useLocation(), {
        viewAs: s,
        setViewAs: i,
        sidebarOpen: a,
        toggleSidebar: o,
        setSidebarOpen: u
    } = m9(), d = yl(e), h = Bk(), m = tK(e, s, {
        openaiFeaturesEnabled: h
    }), x = d && !si(e) && s === "admin", [g, B] = p.useState("");
    p.useEffect(() => e ? connectConsoleUpdates(() => Or.getState().fetchMe()) : undefined, [e?.id]);
    const readRoutes = m.flatMap(section => section.items.map(item => item.path)).join('|');
    p.useEffect(() => e ? prefetchConsoleRoutes(readRoutes.split('|')) : undefined, [e?.id, readRoutes]);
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
    const {collapsed: k, toggle: toggleRail} = useSidebarCollapse(), railTip = useRailTip(k);
    const switchView = (b: string) => { i(b); r(b === "admin" ? "/admin" : "/", { replace: true }); };
    const accountMenu = <AccountMenu username={e == null ? void 0 : e.username} email={e == null ? void 0 : e.email} onLogout={async () => {
        await t(), r("/auth")
    }} />;
    return <div className={"flex h-screen overflow-hidden bg-[var(--canvas)] text-foreground"}>{<div className={"md:hidden fixed top-0 left-0 right-0 z-50 flex items-center gap-3 px-4 h-14 bg-[var(--card)] border-b border-[var(--rule)]"}>{<button onClick={o} aria-label={"打开导航"} className={"grid place-items-center w-9 h-9 -ml-1 rounded-[10px] text-[var(--ink-2)] hover:bg-[var(--muted)]"}>{<Menu size={18} />}</button>}{<span className={"flex items-center gap-2 text-[15px] font-semibold tracking-tight"}>{<img src={claudeLogo} alt={""} width={28} height={28} className={"w-7 h-7 shrink-0 object-contain"} />}{"Claude Gateway"}</span>}<div className={"ml-auto"}>{accountMenu}</div></div>}{a &&<div className={"fixed inset-x-0 top-14 bottom-0 bg-[var(--scrim)] z-30 md:hidden"} onClick={_} />}{<aside className={`${a?"translate-x-0":"-translate-x-full"} md:translate-x-0 md:relative fixed top-14 bottom-0 md:top-0 left-0 z-40 ${k?"w-[72px]":"w-[248px]"} overflow-x-hidden transition-[transform,width] duration-200 ease-out motion-reduce:transition-none bg-[var(--canvas)] max-md:bg-[var(--card)] max-md:shadow-[var(--shadow-xl)] flex flex-col shrink-0`}>{<div className={"px-4 pt-5 pb-3"}>{<div className={`flex items-center gap-3 ${k ? "px-0.5" : "px-1"}`}>{k ? <button type="button" onClick={toggleRail} aria-label={"展开侧栏"} aria-expanded={false} {...railTip.bind(["Claude Gateway", rK(e, s), x ? g : ""].filter(Boolean).join("\n") + "\n展开侧栏 (Ctrl/⌘ \\)")} className={"group/logo relative grid place-items-center w-9 h-9 shrink-0 rounded-[10px] focus-visible:outline-2 focus-visible:outline-[var(--ring)] focus-visible:outline-offset-2"}>{<img src={claudeLogo} alt={""} width={36} height={36} className={"w-9 h-9 object-contain shadow-[var(--shadow-sm)] transition-opacity group-hover/logo:opacity-0 group-focus-visible/logo:opacity-0"} />}{<span className={"absolute inset-0 grid place-items-center rounded-[10px] bg-[var(--card)] border border-[var(--rule)] text-[var(--ink-2)] opacity-0 transition-opacity group-hover/logo:opacity-100 group-focus-visible/logo:opacity-100"}>{<PanelLeftOpen size={18} strokeWidth={1.8} />}</span>}</button> : <Fragment>{<img src={claudeLogo} alt={""} width={36} height={36} className={"w-9 h-9 shrink-0 object-contain shadow-[var(--shadow-sm)]"} />}{<div className={"min-w-0 flex-1"}>{<div className={"text-[15px] font-semibold tracking-tight leading-tight whitespace-nowrap"}>{"Claude Gateway"}</div>}{<div className={"text-[12.5px] text-[var(--ink-3)] mt-0.5 truncate"}>{rK(e, s)}</div>}</div>}{<button type="button" onClick={toggleRail} aria-label={"收起侧栏"} aria-expanded={true} title={"收起侧栏 (Ctrl/⌘ \\)"} className={"max-md:hidden grid place-items-center w-8 h-8 -mr-1 shrink-0 rounded-[9px] text-[var(--ink-3)] hover:text-[var(--ink)] hover:bg-[color-mix(in_oklab,var(--card)_70%,transparent)] transition-colors"}>{<PanelLeftClose size={18} strokeWidth={1.8} />}</button>}</Fragment>}</div>}{!k && x && g && <div className={"mt-3 px-3 py-2 rounded-[10px] bg-[var(--card)] border border-[var(--rule)] text-[12.5px] font-medium break-all shadow-[var(--shadow-xs)]"}>{g}</div>}</div>}{d && !si(e) && <div className={"px-4 pb-2"}>{k ? <button type="button" onClick={() => switchView(s === "admin" ? "user" : "admin")} aria-label={s === "admin" ? "切换到用户视角" : "切换到管理视角"} {...railTip.bind(s === "admin" ? "当前：管理视角\n点击切换到用户视角" : "当前：用户视角\n点击切换到管理视角")} className={"grid place-items-center w-10 h-9 rounded-[10px] border border-[var(--rule)] bg-[var(--muted)] text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"}>{<ArrowLeftRight size={16} strokeWidth={1.8} />}</button> : <_r className={"w-full [&>button]:flex-1 [&>button]:whitespace-nowrap"} value={s} options={[{
                        value: "user",
                        label: "用户视角"
                    }, {
                        value: "admin",
                        label: "管理视角"
                    }]} onChange={switchView} />}</div>}{<nav className={`cg-nav flex-1 overflow-y-auto overflow-x-hidden ${k ? "px-4" : "px-3"} pb-4`} onScroll={railTip.hide}>{m.map((b, bi) => <div className={"mb-1"} key={b.title}>{k ? <div className={`mx-auto ${bi ? "my-3" : "mt-2 mb-3"} h-px w-6 bg-[var(--rule)]`} aria-hidden={true} /> : <div className={"px-3 pt-4 pb-1.5 text-[12px] text-[var(--ink-3)] font-medium whitespace-nowrap"}>{b.title}</div>}{b.items.map(y => {
                        const NavIcon = navigationIcon(y.path);
                        return <NavLink to={y.path} end={y.path === "/" || y.path === "/admin"} onClick={_} {...railTip.bind(y.label)} className={({
                            isActive: j
                        }) => `group flex items-center gap-2.5 h-9 ${k ? "w-10" : ""} px-2.5 my-px rounded-[10px] border text-[14px] overflow-hidden transition-colors ${j?"bg-[var(--card)] border-[var(--rule)] shadow-[var(--shadow-sm)] text-[var(--ink)] font-medium":"border-transparent text-[var(--ink-2)] hover:bg-[color-mix(in_oklab,var(--card)_60%,transparent)] hover:text-[var(--ink)]"}`} key={y.path}>{({
                            isActive: j
                        }) => <Fragment>{<NavIcon size={17} strokeWidth={1.8} className={`shrink-0 ${j ? "text-[var(--accent)]" : "text-[var(--ink-3)] group-hover:text-[var(--ink-2)]"}`} />}{<span className={`truncate whitespace-nowrap transition-opacity duration-150 ${k ? "opacity-0" : "opacity-100"}`}>{y.label}</span>}</Fragment>}</NavLink>
                    })}</div>)}</nav>}</aside>}{railTip.node}{<main className={"min-w-0 flex-1 overflow-auto bg-[var(--background)] pt-14 md:pt-0 md:my-2 md:mr-2 md:rounded-[20px] md:border md:border-[var(--rule)] md:shadow-[var(--shadow-sm)]"}>{/* Desktop account menu floats in the top-right corner: a zero-height sticky anchor, so it takes no row and stays put while the page scrolls under it. */}{<div className={"hidden md:block sticky top-0 z-30 h-0"}>{<div className={"absolute top-[22px] right-6"}>{accountMenu}</div>}</div>}{<div key={pathname} className={"cg-fade-in p-4 sm:p-8 md:pt-6"}>{/* Float spacer under the corner menu: block-formatting boxes beside it (the page title row is a flex container) narrow to clear the menu, and everything below 40px gets the full width again. */}{<div aria-hidden={true} className={"hidden md:block float-right w-11 h-10"} />}{<PageRequestBoundary><p.Suspense fallback={<PageSkeleton />}><Outlet /></p.Suspense></PageRequestBoundary>}</div>}</main>}</div>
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
        if (typeof window !== 'undefined' && isGuestRoute(window.location.pathname)) {
            Or.setState({ loading: false });
            return;
        }
        // fetchMe issues /auth/me and the bootstrap synchronously; the current
        // page's first reads go out right behind them (console-boot-reads.ts), so on
        // HTTP/1.1's six connections the session check is never queued behind them.
        e(), startBootReads()
    }, [e]), p.useEffect(() => {
        t()
    }, [t]), <RouteTreeProvider>{<_q>{<Lt element={<Nbe />}>{<Lt path={"/auth"} element={<Components.dK />} />}{<Lt path={"/auth/callback"} element={<Components.hK />} />}</Lt>}{<Lt path={"/admin-login"} element={<Components.fK />} />}{<Lt path={"/key-usage"} element={<p.Suspense fallback={<div className={"p-4 sm:p-8"}><PageSkeleton /></div>}><Components.XK /></p.Suspense>} />}{<Lt path={"/login"} element={<Ma to={"/auth?mode=password-login"} replace={!0} />} />}{<Lt path={"/register"} element={<Ma to={"/auth?mode=password-register"} replace={!0} />} />}{<Lt element={<RequireSession />}>{<Lt element={<ConsoleLayout />}>{<Lt path={"/usage"} element={<Components.IK />} />}{<Lt element={<Pbe />}>{<Lt path={"/"} element={<Components.uW />} />}{<Lt path={"/logs"} element={<Components.xW />} />}{<Lt path={"/clients"} element={<Components.EW />} />}{<Lt path={"/billing"} element={<Components.$W />} />}{<Lt path={"/plans"} element={<Components.JW />} />}{<Lt path={"/checkout/:planId"} element={<Components.ZW />} />}{<Lt path={"/checkout/result"} element={<Components.oJ />} />}{<Lt path={"/settings"} element={<Components.hJ />} />}</Lt>}{<Lt path={"/dev/kit"} element={<Components.QK />} />}{<Lt element={<Obe />}>{<Lt path={"/admin/account"} element={<Ma to={"/admin/accounts"} replace={!0} />} />}{<Lt path={"/admin/accounts"} element={<Components.Dee />} />}</Lt>}{<Lt element={<Abe />}>{<Lt path={"/admin/proxies"} element={<Components.Kee />} />}</Lt>}{<Lt element={<Tbe />}>{<Lt path={"/admin/archived-accounts"} element={<Components.Lee />} />}{<Lt path={"/admin/vendor-usage"} element={<Components.Sbe />} />}</Lt>}{<Lt element={<Dbe />}>{<Lt path={"/admin/vendors"} element={<Components.Bbe />} />}{<Lt path={"/admin/vendors/:id"} element={<Components.bbe />} />}</Lt>}{<Lt element={<Ebe />}>{<Lt path={"/admin/proxy-errors/:proxyId"} element={<Components.Wee />} />}{<Lt path={"/admin"} element={<Components._J />} />}{<Lt path={"/admin/policy-templates"} element={<Components.ute />} />}{<Lt path={"/admin/onboarding"} element={<Components.Ste />} />}{<Lt path={"/admin/cc-disguise"} element={<Components.Ote />} />}{<Lt path={"/admin/tls-profiles"} element={<Components.Mte />} />}{<Lt path={"/admin/groups"} element={<Components.Rte />} />}{<Lt path={"/admin/claude-openai-model-mappings"} element={<Components.$te />} />}{<Lt path={"/admin/users"} element={<Components.Kte />} />}{<Lt path={"/admin/plans"} element={<Components.Qte />} />}{<Lt path={"/admin/campaigns"} element={<Components.tre />} />}{<Lt path={"/admin/logs"} element={<Components.bre />} />}{<Lt path={"/admin/log-export"} element={<Components.Pre />} />}{<Lt path={"/admin/moderation-logs"} element={<Components.Hre />} />}{<Lt path={"/admin/key-usage"} element={<Components.Gre />} />}{<Lt path={"/admin/metrics"} element={<Components.Kre />} />}{<Lt path={"/admin/account-lifecycle"} element={<Components.ene />} />}{<Lt path={"/admin/alerts"} element={<Components.hne />} />}{<Lt path={"/admin/audit"} element={<Components.vne />} />}{<Lt path={"/admin/system"} element={<Components.Kne />} />}{<Lt path={"/admin/host-monitor"} element={<Components.cbe />} />}{<Lt path={"/admin/system-monitor"} element={<Components.SysMonPage />} />}{<Lt path={"/admin/kibana"} element={<Components.dbe />} />}</Lt>}{<Lt path={"*"} element={<Ma to={"/"} replace={!0} />} />}</Lt>}</Lt>}</_q>}</RouteTreeProvider>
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
