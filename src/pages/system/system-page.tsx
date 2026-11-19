import * as p from 'react';
import {useConsoleHydration} from '../../api/use-console-read.ts';
import { DataPanelSkeleton, LoadError } from '../../components/skeleton.tsx';
import { Fragment } from 'react';
import { licenseResources, systemResources } from '../../api/resources.ts';
import { settingsResources, monitoringResources } from '../../api/extended-resources.ts';
import type { LicenseStatus, LicenseConfiguration } from '../../api/license.ts';
import type { GatewayConfiguration, GatewayWorkers } from '../../api/system.ts';
import { ConsoleButton, ConsoleCheckbox } from '../../components/console-buttons.tsx';
import { ConsoleInput, ConsoleSelect, ConsoleBadge, FieldLabel, MetricGrid } from '../../components/console-controls.tsx';

export function SystemToastView({ toast, onClose }: { toast: SystemToast | null; onClose(): void }) {
  p.useEffect(() => { if (!toast) return; const timer = setTimeout(onClose, 3500); return () => clearTimeout(timer); }, [toast, onClose]);
  if (!toast) return null;
  const color = toast.tone === "err" ? "var(--err)" : "var(--ok)";
  return <div className="fixed top-6 right-6 z-[60]"><div className="flex items-center gap-3 bg-[var(--surface)] border px-4 py-2.5 rounded text-[13px]" style={{ borderColor: color, color }}><span>{toast.message}</span><button onClick={onClose} className="text-[var(--ink-3)] hover:text-[var(--ink)]">×</button></div></div>;
}
import type { SystemPageDependencies, ValidatedLicenseConfiguration, SystemLicenseStatus, SystemRuntimeInfo, SystemComponents, ReloadResult, SystemToast, SettingRecord, LicenseDraft, LicenseFieldTuple } from './system-types.ts';
const { status: l9, refresh: o9, offline: c9, online: u9 } = licenseResources;
const { workers: d9, setWorkers: h9 } = systemResources;
export function createSystemPage(dependencies: SystemPageDependencies) {
const { Components, AB, AP, Ane, DP, EP, Ene, Fne, Gne, Hne, IP, Ine, L6, LP, Lne, M6, Mne, NP, Nne, OP, PP, Pne, R6, Rne, SP, TB, TP, Tf, Tne, Une, Zv, a1, c1, cS, cu, dS, eB, fS, fp, fs, gp, hp, i1, kP, l1, mS, mp, o1, oS, ou, pp, s1, sf, uS, vx, xp, zne, $ne } = dependencies;
function SystemPage() {
    var lt, Vt, Bs, rn, Ca, Ka, Xf;
    const [settingsLoaded, setSettingsLoaded] = p.useState(false), [settingsLoading, setSettingsLoading] = p.useState(true), [settingsError, setSettingsError] = p.useState<string|null>(null);
    const [workerLoading, setWorkerLoading] = p.useState(true), [workerError, setWorkerError] = p.useState<string|null>(null);
    const [licenseServerUrl, setLicenseServerUrl] = p.useState("");
    const [licenseWarning, setLicenseWarning] = p.useState<string | null>(null);
    const emptyLicenseConfig = { public_key: "", issuer: "", audience: "", server_url: "", api_key: "", clear_api_key: false, timeout_ms: "8000", clock_skew_sec: "60" };
    const [licenseConfig, setLicenseConfig] = p.useState<ValidatedLicenseConfiguration | null>(null),
        [licenseConfigDraft, setLicenseConfigDraft] = p.useState(emptyLicenseConfig),
        [licenseConfigLoading, setLicenseConfigLoading] = p.useState(true),
        [licenseConfigSaving, setLicenseConfigSaving] = p.useState(false),
        [licenseConfigError, setLicenseConfigError] = p.useState<string | null>(null);
    const licenseText = (value: unknown, fallback = "—"): string => {
        if (typeof value === "string" && value.trim()) return value;
        if (typeof value === "number" && Number.isFinite(value)) return String(value);
        if (value && typeof value === "object") {
            for (const key of ["message", "error", "code"]) if (typeof (value as Record<string, unknown>)[key] === "string" && (value as Record<string, string>)[key]!.trim()) return (value as Record<string, string>)[key]!
        }
        return fallback
    }, licenseDto = (value: LicenseStatus): SystemLicenseStatus => {
        if (!value || typeof value !== "object" || Array.isArray(value)) throw Error("授权状态响应无效");
        return { ...value, status: licenseText(value.status, "not_configured"), error: value.error ? licenseText(value.error, "授权检查失败") : null,
            lease: value.lease && typeof value.lease === "object" && !Array.isArray(value.lease) ? value.lease as SystemLicenseStatus['lease'] : null }
    }, licenseProblem = (value: unknown, fallback: string) => licenseText(value && ((value as {message?: unknown}).message || (value as {error?: unknown}).error || (value as {code?: unknown}).code), fallback),
        licenseValid = (value: SystemLicenseStatus | null | undefined) => Boolean(value && value.ok === true && ["active", "valid", "ok", "refreshed"].includes(value.status ?? "")),
        licenseLabel = (value: SystemLicenseStatus | null | undefined) => !value || value.status === "not_configured" ? "未配置" : value.status === "pending_init" ? "待初始化" : value.status === "expired" ? "已过期" : licenseValid(value) ? "有效" : "无效",
        licenseAccess = (value: SystemLicenseStatus | null | undefined) => {
            if (!value) return { label: "限制状态待读取", tone: "warn", detail: "授权状态加载完成后显示实际服务端限制状态。" };
            if (value.access?.blocked === true || value.access?.allowed === false || value.enforcement === "blocked" || licenseValid(value) && (value.access?.reason === "license_limit_exceeded" || value.overage?.users === true || value.overage?.accounts === true))
                return { label: "服务已受限", tone: "err", detail: "当前授权无效或超出许可额度，受保护的业务请求已被服务端限制。平台管理员仍可在本页修复配置或重新激活授权。" };
            if (value.enforcement === "enforced" && licenseValid(value))
                return { label: "授权有效（授权控制已启用）", tone: "ok", detail: "授权有效，服务端正在按此授权及其额度限制业务访问。" };
            if (value.enforcement === "enforced" && !licenseValid(value))
                return { label: "服务已受限", tone: "err", detail: "当前授权未通过验证，服务端已限制受保护的业务请求。平台管理员仍可在本页修复配置或重新激活授权。" };
            if (value.enforcement === "status_only")
                return { label: licenseValid(value) ? "仅显示状态（未强制）" : "授权未通过（限制状态未确认）", tone: "warn", detail: "服务端报告仅展示授权状态，尚未确认业务请求限制已生效。" };
            return { label: licenseValid(value) ? "限制状态待确认" : "授权未通过（限制状态待确认）", tone: "warn", detail: "服务端未返回可确认的强制状态；不要将此状态视为已实施访问限制。" }
        },
        checkedLicense = (value: LicenseStatus, fallback: string) => {
            if (!licenseValid(value)) throw Error(licenseProblem(value, fallback));
            return licenseDto(value)
        };
    const licenseConfigDto = (value: LicenseConfiguration): ValidatedLicenseConfiguration => {
        if (!value || typeof value !== "object" || Array.isArray(value)
            || ["public_key", "issuer", "audience", "server_url"].some(key => typeof (value as Record<string, unknown>)[key] !== "string")
            || !Number.isInteger(value.timeout_ms) || value.timeout_ms! < 100 || value.timeout_ms! > 120000
            || !Number.isInteger(value.clock_skew_sec) || value.clock_skew_sec! < 0 || value.clock_skew_sec! > 300
            || !["environment", "database"].includes(value.source ?? "")) throw Error("授权配置响应无效");
        return { ...value, public_key: value.public_key!, issuer: value.issuer!, audience: value.audience!, server_url: value.server_url!, timeout_ms: value.timeout_ms!, clock_skew_sec: value.clock_skew_sec!, source: value.source!, api_key: "", api_key_configured: value.api_key_configured === true,
            credentials_readable: value.credentials_readable !== false, verifier_configured: value.verifier_configured === true,
            locked: value.locked === true,
            warnings: Array.isArray(value.warnings) ? value.warnings.filter(item => typeof item === "string") : [] }
    }, licenseConfigFields = (value: ValidatedLicenseConfiguration) => ({
        public_key: value.public_key, issuer: value.issuer, audience: value.audience, server_url: value.server_url,
        api_key: "", clear_api_key: false, timeout_ms: String(value.timeout_ms), clock_skew_sec: String(value.clock_skew_sec)
    }), licenseConfigChanged = licenseConfig && JSON.stringify(licenseConfigDraft) !== JSON.stringify(licenseConfigFields(licenseConfig)),
        updateLicenseConfigField = (key: string, value: string) => setLicenseConfigDraft(previous => ({ ...previous, [key]: value }));
    const [e, t] = p.useState<SystemRuntimeInfo | null>(null), [r, s] = p.useState(!0), [i, a] = p.useState<string | null>(null), [o, u] = p.useState<GatewayConfiguration | null>(null), [d, h] = p.useState<GatewayWorkers | null>(null), [m, x] = p.useState(!0), [g, B] = p.useState<string | null>(null), [_, b] = p.useState<SystemComponents | null>(null), [y, j] = p.useState(!0), [k, D] = p.useState<string | null>(null), [O, N] = p.useState<SystemLicenseStatus | null>(null), [S, E] = p.useState(!0), [M, A] = p.useState<string | null>(null), [z, G] = p.useState(!1), [R, K] = p.useState(!1), [P, I] = p.useState(""), [$, Y] = p.useState(!1), [V, W] = p.useState(""), [X, L] = p.useState(!1), [H, re] = p.useState(!1), [ue, ye] = p.useState(!1), [Me, Re] = p.useState<number | null>(null), [We, _e] = p.useState<ReloadResult | null>(null), [Te, De] = p.useState<SystemToast | null>(null), [Z, le] = p.useState(""), [Ue, Ze] = p.useState(""), [$e, Qe] = p.useState<string | null>(null), [Ct, ve] = p.useState(!1), [dt, Ut] = p.useState(""), [ct, mt] = p.useState(""), [q, pe] = p.useState<string | null>(null), [ke, wt] = p.useState(!1), [kt, it] = p.useState(gp), [Cn, xt] = p.useState(gp), [Hr, ht] = p.useState<string | null>(null), [zt, Wt] = p.useState(!1), [Ne, rt] = p.useState(cS), [jt, Yt] = p.useState(cS), [Bt, at] = p.useState<string | null>(null), [Yr, Tt] = p.useState(!1), [mr, Nt] = p.useState(hp), [Xn, Fr] = p.useState(hp), [on, br] = p.useState<string | null>(null), [cr, gr] = p.useState(!1), [Zt, En] = p.useState(s1), [Ar, vr] = p.useState(s1), [kr, mn] = p.useState(fp), [Xt, Cr] = p.useState(fp), [Qt, se] = p.useState<string | null>(null), [st, yt] = p.useState(!1), [pr, os] = p.useState(mp), [Tr, Qn] = p.useState(mp), [Ur, zr] = p.useState<string | null>(null), [Jt, er] = p.useState(!1), [Rt, pn] = p.useState(pp), [Be, pt] = p.useState(pp), [Et, gt] = p.useState("switch_account"), [ne, je] = p.useState("switch_account"), [Je, tr] = p.useState(l1), [sr, xr] = p.useState(l1), [lr, Zn] = p.useState(xp), [Ps, di] = p.useState(xp), [wn, Zr] = p.useState(sf), [Pr, Nr] = p.useState(sf), [xn, Ms] = p.useState(dS), [ps, Si] = p.useState(dS), [Zi, xs] = p.useState<string | null>(null), [Ls, _a] = p.useState(!1), [ea, ki] = p.useState(eB), [gs, ta] = p.useState(eB), [Vs, Gt] = p.useState(ou), [Dn, Ni] = p.useState(ou), [hi, Mi] = p.useState<string | null>(null), [ar, ce] = p.useState(!1), [Ot, Ft] = p.useState(Zv), [Ht, In] = p.useState(Zv), [ya, Rs] = p.useState<string | null>(null), [jn, fi] = p.useState(!1), [Li, jl] = p.useState(["magic_code"]), [Fn, Ri] = p.useState(["magic_code"]), [jo, cs] = p.useState<string | null>(null), [hr, ur] = p.useState(!1), configValue = (row: SettingRecord | undefined, fallback: string | boolean | undefined) => {
        const value = row == null ? void 0 : row.value;
        return value == null || typeof value === "object" ? fallback : value
    }, configText = (row: SettingRecord | undefined, fallback: string | boolean) => String(configValue(row, fallback)), ra = p.useCallback(async () => {
        var fe, Ke;
        setSettingsLoading(true); setSettingsError(null);
        try {
            const ut = await settingsResources.list(),
                sn = ut.find(rr => rr.key === "cny_to_usd_rate"),
                Ys = configText(sn, "1.0");
            le(Ys), Ze(Ys), Qe((sn == null ? void 0 : sn.updated_at) ?? null);
            const Is = ut.find(rr => rr.key === "prebill_usd"),
                Nc = configText(Is, "0.025");
            Ut(Nc), mt(Nc), pe((Is == null ? void 0 : Is.updated_at) ?? null);
            const wa = ut.find(rr => rr.key === "client_quota_5h_limit_percent"),
                Wa = configText(wa, gp);
            it(Wa), xt(Wa), ht((wa == null ? void 0 : wa.updated_at) ?? null);
            const Ii = ut.find(rr => rr.key === "request_log_detail_mode"),
                Pu = Ii ? OP(configText(Ii, "basic")) : cS;
            rt(Pu), Yt(Pu), at((Ii == null ? void 0 : Ii.updated_at) ?? null);
            const Fi = ut.find(rr => rr.key === "request_log_retention_days"),
                Ec = configText(Fi, hp);
            Nt(Ec), Fr(Ec), br((Fi == null ? void 0 : Fi.updated_at) ?? null);
            const Dc = ut.find(rr => rr.key === "usage_refresh_enabled"),
                ko = cu(configText(Dc, s1), s1);
            En(ko), vr(ko);
            const zl = ut.find(rr => rr.key === "usage_refresh_interval_minutes"),
                Qf = configText(zl, fp);
            mn(Qf), Cr(Qf), se((zl == null ? void 0 : zl.updated_at) ?? null);
            const No = ut.find(rr => rr.key === "network_error_max_retries"),
                Zf = configText(No, mp);
            os(Zf), Qn(Zf), zr((No == null ? void 0 : No.updated_at) ?? null);
            const em = ut.find(rr => rr.key === "network_error_same_account_retries"),
                hg = configText(em, pp);
            pn(hg), pt(hg);
            const tm = ut.find(rr => rr.key === "network_error_after_same_account_policy"),
                fg = TP(configText(tm, "switch_account"));
            gt(fg), je(fg);
            const Mu = ut.find(rr => rr.key === "messages_missing_stream_policy"),
                _s = ut.find(rr => rr.key === "messages_require_explicit_stream_false"),
                Oc = Mu ? AP(configText(Mu, dS)) : cu(configText(_s, "false"), !1) ? "reject" : "passthrough";
            Ms(Oc), Si(Oc), xs((Mu == null ? void 0 : Mu.updated_at) ?? (_s == null ? void 0 : _s.updated_at) ?? null);
            const Eo = ut.find(rr => rr.key === "force_cache_ttl_5m_all"),
                rm = cu(configText(Eo, Zv), Zv);
            Ft(rm), In(rm), Rs((Eo == null ? void 0 : Eo.updated_at) ?? null);
            const Do = ut.find(rr => rr.key === "server_web_search_side_query_normalize_enabled"),
                nm = cu(configText(Do, eB), eB);
            ki(nm), ta(nm);
            const Gl = ut.find(rr => rr.key === "server_web_search_side_query_model"),
                mg = configText(Gl, ou).trim() || ou;
            Gt(mg), Ni(mg), Mi((Do == null ? void 0 : Do.updated_at) ?? (Gl == null ? void 0 : Gl.updated_at) ?? null);
            const Oo = configText(ut.find(rr => rr.key === "network_error_first_token_timeout_seconds"), l1);
            tr(Oo), xr(Oo);
            const Lu = ut.find(rr => rr.key === "network_error_header_timeout_seconds"),
                Ac = configText(Lu, xp);
            Zn(Ac), di(Ac);
            const Ru = ut.find(rr => rr.key === "selection_detached_fallback_enabled"),
                pg = cu(configText(Ru, NP), NP),
                kl = ut.find(rr => rr.key === "selection_detached_fallback_attempts"),
                Ao = PP(configValue(kl, void 0), pg);
            Zr(Ao), Nr(Ao);
            const ql = ut.find(rr => rr.key === "auth_enabled_methods"),
                sm = DP(configText(ql, JSON.stringify(["magic_code"])));
            jl(sm), Ri(sm), cs((ql == null ? void 0 : ql.updated_at) ?? null), setSettingsLoaded(true)
        } catch (cause) { setSettingsError(cause instanceof Error ? cause.message : '系统配置读取失败'); }
        finally { setSettingsLoading(false); }
    }, []);
    p.useEffect(() => {
        ra()
    }, [ra]);
    const jc = async () => {
        const fe = Number(Z);
        if (!Number.isFinite(fe) || fe <= 0) {
            De({
                message: "汇率必须是大于 0 的数字",
                tone: "err"
            });
            return
        }
        ve(!0);
        try {
            const Ke = await settingsResources.setCnyToUsdRate({
                    value: String(fe)
                });
            Ze(String(Ke.value ?? "")), le(String(Ke.value ?? "")), Qe(Ke.updated_at ?? null), De({
                message: `汇率已更新为 1 CNY = ${fe} USD`,
                tone: "ok"
            })
        } catch (Ke) {
            De({
                message: Ke instanceof Error ? Ke.message : "保存失败",
                tone: "err"
            })
        } finally {
            ve(!1)
        }
    }, vs = async () => {
        Tt(!0);
        try {
            const fe = await settingsResources.setRequestLogDetailMode({
                        value: Ne
                    }),
                Ke = OP(fe.value);
            Yt(Ke), rt(Ke), at(fe.updated_at ?? null), De({
                message: `请求日志详情已更新为：${SP[Ke]}`,
                tone: "ok"
            })
        } catch (fe) {
            De({
                message: fe instanceof Error ? fe.message : "保存失败",
                tone: "err"
            })
        } finally {
            Tt(!1)
        }
    }, Ei = async () => {
        const fe = Ine(mr);
        if (fe === null) {
            De({
                message: `日志保留天数必须是 0-${uS} 的整数`,
                tone: "err"
            });
            return
        }
        gr(!0);
        try {
            const Ke = await settingsResources.setRequestLogRetentionDays({
                    value: String(fe)
                });
            Fr(Ke.value), Nt(Ke.value), br(Ke.updated_at ?? null), De({
                message: fe === 0 ? "请求日志自动清理已关闭" : `请求日志将保留 ${fe} 天`,
                tone: "ok"
            })
        } catch (Ke) {
            De({
                message: Ke instanceof Error ? Ke.message : "保存失败",
                tone: "err"
            })
        } finally {
            gr(!1)
        }
    }, ee = async () => {
        const fe = Fne(kr);
        if (fe === null) {
            De({
                message: "刷新间隔必须是 1-1440 的整数",
                tone: "err"
            });
            return
        }
        yt(!0);
        try {
            let Ke = null,
                ut = null;
            Zt !== Ar && (Ke = await settingsResources.setUsageRefreshEnabled({
                    value: Zt ? "true" : "false"
                })), String(fe) !== Xt && (ut = await settingsResources.setUsageRefreshIntervalMinutes({
                    value: String(fe)
                })), vr(Zt), mn(String(fe)), Cr(String(fe)), se((ut == null ? void 0 : ut.updated_at) ?? (Ke == null ? void 0 : Ke.updated_at) ?? Qt), De({
                message: Zt ? `已开启，每 ${fe} 分钟刷新一次` : "已关闭定期刷新",
                tone: "ok"
            })
        } catch (Ke) {
            De({
                message: Ke instanceof Error ? Ke.message : "保存失败",
                tone: "err"
            })
        } finally {
            yt(!1)
        }
    }, Ae = async () => {
        const fe = Number(Rt);
        if (!Number.isInteger(fe) || fe < 0 || fe > a1) {
            De({
                message: `当前账号重试次数必须是 0-${a1} 的整数`,
                tone: "err"
            });
            return
        }
        const Ke = Number(pr);
        if (!Number.isInteger(Ke) || Ke < 0 || Ke > i1) {
            De({
                message: `换号重试次数必须是 0-${i1} 的整数`,
                tone: "err"
            });
            return
        }
        const ut = Number(Je);
        if (!Je.trim() || !Number.isInteger(ut) || ut < 0 || ut > 1190) {
            De({
                message: "等待上游响应必须是 0–1190 的整数秒",
                tone: "err"
            });
            return
        }
        const sn = Number(lr);
        if (!Number.isInteger(sn) || sn < 0 || sn > o1) {
            De({
                message: `上游响应头超时必须是 0-${o1} 的整数秒`,
                tone: "err"
            });
            return
        }
        const Ys = Number(wn);
        if (!Number.isInteger(Ys) || Ys < 0 || Ys > TB) {
            De({
                message: `临时脱离次数必须是 0-${TB} 的整数`,
                tone: "err"
            });
            return
        }
        er(!0);
        try {
            const [Is, Nc, wa, Wa, Ii, Pu, Fi] = await Promise.all([settingsResources.setNetworkErrorSameAccountRetries({
                    value: String(fe)
                }), settingsResources.setNetworkErrorAfterSameAccountPolicy({
                    value: Et
                }), settingsResources.setNetworkErrorMaxRetries({
                    value: String(Ke)
                }), settingsResources.setNetworkErrorHeaderTimeoutSeconds({
                    value: String(sn)
                }), settingsResources.setSelectionDetachedFallbackEnabled({
                    value: Ys > 0 ? "true" : "false"
                }), settingsResources.setSelectionDetachedFallbackAttempts({
                    value: String(Ys)
                }), settingsResources.setNetworkErrorFirstTokenTimeoutSeconds({
                    value: String(ut)
                })]);
            pt(Is.value), pn(Is.value);
            const Ec = TP(Nc.value);
            je(Ec), gt(Ec), Qn(wa.value), os(wa.value), tr(Fi.value), xr(Fi.value), di(Wa.value), Zn(Wa.value);
            const Dc = cu(Ii.value, NP),
                ko = PP(Pu.value, Dc);
            Nr(ko), Zr(ko), zr(Fi.updated_at ?? Pu.updated_at ?? Ii.updated_at ?? Wa.updated_at ?? wa.updated_at ?? Nc.updated_at ?? Is.updated_at ?? null), De({
                message: "网络错误重试策略已更新",
                tone: "ok"
            })
        } catch (Is) {
            De({
                message: Is instanceof Error ? Is.message : "保存失败",
                tone: "err"
            })
        } finally {
            er(!1)
        }
    }, Xe = async () => {
        _a(!0);
        try {
            const fe = await settingsResources.setMessagesMissingStreamPolicy({
                        value: xn
                    }),
                Ke = AP(fe.value);
            Si(Ke), Ms(Ke), xs(fe.updated_at ?? null), De({
                message: `缺省 stream 策略已更新为：${EP[Ke]}`,
                tone: "ok"
            })
        } catch (fe) {
            De({
                message: fe instanceof Error ? fe.message : "保存失败",
                tone: "err"
            })
        } finally {
            _a(!1)
        }
    }, Ve = async () => {
        fi(!0);
        try {
            const fe = await settingsResources.setForceCacheTtl5mAll({
                        value: Ot ? "true" : "false"
                    }),
                Ke = cu(fe.value, Zv);
            Ft(Ke), In(Ke), Rs(fe.updated_at ?? null), De({
                message: Ke ? "已开启：全段强制 5m 缓存" : "已关闭强制 5m 缓存",
                tone: "ok"
            })
        } catch (fe) {
            De({
                message: fe instanceof Error ? fe.message : "保存失败",
                tone: "err"
            })
        } finally {
            fi(!1)
        }
    }, nn = async () => {
        var Ke;
        const fe = String(Vs).trim() || ou;
        ce(!0);
        try {
            const [ut, sn] = await Promise.all([settingsResources.setServerWebSearchSideQueryNormalizeEnabled({
                    value: ea ? "true" : "false"
                }), settingsResources.setServerWebSearchSideQueryModel({
                    value: fe
                })]), Ys = cu(ut.value, eB), Is = ((Ke = sn.value) == null ? void 0 : String(Ke).trim()) || ou;
            ki(Ys), ta(Ys), Gt(Is), Ni(Is), Mi(sn.updated_at ?? ut.updated_at ?? null), De({
                message: Ys ? `web_search side-query 将替换为 ${Is}` : "web_search side-query 模型替换已关闭",
                tone: "ok"
            })
        } catch (ut) {
            De({
                message: ut instanceof Error ? ut.message : "保存失败",
                tone: "err"
            })
        } finally {
            ce(!1)
        }
    }, en = (fe: string, Ke: boolean) => {
        jl(ut => {
            const sn = Ke ? [...ut, fe] : ut.filter(Ys => Ys !== fe);
            return oS.filter(Ys => sn.includes(Ys))
        })
    }, qt = async () => {
        if (Li.length === 0) {
            De({
                message: "至少启用一种认证方式",
                tone: "err"
            });
            return
        }
        ur(!0);
        try {
            const fe = await settingsResources.setAuthEnabledMethods({
                        value: JSON.stringify(Li)
                    }),
                Ke = DP(fe.value);
            jl(Ke), Ri(Ke), cs(fe.updated_at ?? null), De({
                message: "认证方式已更新",
                tone: "ok"
            })
        } catch (fe) {
            De({
                message: fe instanceof Error ? fe.message : "保存失败",
                tone: "err"
            })
        } finally {
            ur(!1)
        }
    }, $n = async () => {
        const fe = Number(dt);
        if (!Number.isFinite(fe) || fe < 0) {
            De({
                message: "预扣金额必须是 ≥ 0 的数字",
                tone: "err"
            });
            return
        }
        wt(!0);
        try {
            const Ke = await settingsResources.setPrebillUsd({
                    value: String(fe)
                });
            mt(String(Ke.value ?? "")), Ut(String(Ke.value ?? "")), pe(Ke.updated_at ?? null), De({
                message: `预扣金额已更新为 $${fe}`,
                tone: "ok"
            })
        } catch (Ke) {
            De({
                message: Ke instanceof Error ? Ke.message : "保存失败",
                tone: "err"
            })
        } finally {
            wt(!1)
        }
    }, mi = async () => {
        const fe = Number(kt);
        if (!Number.isInteger(fe) || fe < 1 || fe > 100) {
            De({
                message: "5小时额度使用上限必须是 1-100 的整数",
                tone: "err"
            });
            return
        }
        Wt(!0);
        try {
            const Ke = await settingsResources.setClientQuota5hLimitPercent({
                    value: String(fe)
                });
            xt(Ke.value), it(Ke.value), ht(Ke.updated_at ?? null), De({
                message: `5小时额度使用上限已更新为 ${fe}%`,
                tone: "ok"
            })
        } catch (Ke) {
            De({
                message: Ke instanceof Error ? Ke.message : "保存失败",
                tone: "err"
            })
        } finally {
            Wt(!1)
        }
    }, qa = p.useCallback(async () => {
        s(true); a(null);
        try {
            const fe = await monitoringResources.systemInfo();
            t(fe), a(null)
        } catch (fe) {
            a(fe instanceof Error ? fe.message : "加载失败")
        } finally {
            s(!1)
        }
    }, []);
    p.useEffect(() => {
        qa()
    }, [qa]);
    const tn = p.useCallback(async () => {
        j(true); D(null);
        try {
            const fe = await monitoringResources.systemComponents();
            b(fe), D(null)
        } catch (fe) {
            D(fe instanceof Error ? fe.message : "加载失败")
        } finally {
            j(!1)
        }
    }, []);
    p.useEffect(() => {
        tn()
    }, [tn]);
    const na = p.useCallback(async () => {
        E(true); A(null);
        try {
            const fe = licenseDto(await l9());
            N(fe), A(null), setLicenseServerUrl(current => current || (typeof fe.licenseServerUrl === "string" ? fe.licenseServerUrl : ""))
        } catch (fe) {
            A(c1(fe))
        } finally {
            E(!1)
        }
    }, []);
    p.useEffect(() => {
        na()
    }, [na]);
    const readLicenseConfig = p.useCallback(async () => {
        setLicenseConfigLoading(true);
        try {
            const value = licenseConfigDto(await licenseResources.configuration());
            setLicenseConfig(value), setLicenseConfigDraft(licenseConfigFields(value)), setLicenseConfigError(null);
            setLicenseServerUrl(current => current || value.server_url);
            return value
        } catch (cause) {
            setLicenseConfigError(licenseText(cause, "授权配置读取失败"));
            return null
        } finally {
            setLicenseConfigLoading(false)
        }
    }, []);
    p.useEffect(() => {
        readLicenseConfig()
    }, [readLicenseConfig]);
    const saveLicenseConfig = async () => {
        if (!licenseConfig || licenseConfigLoading || licenseConfigSaving || licenseConfigError) return;
        const draft = licenseConfigDraft;
        let saved = false;
        setLicenseConfigSaving(true);
        try {
            const publicKey = draft.public_key.trim(), endpoint = draft.server_url.trim();
            if (publicKey && (/PRIVATE KEY/.test(publicKey) || !/^-----BEGIN (RSA )?PUBLIC KEY-----\s+[A-Za-z0-9+/=\s]+\s+-----END (RSA )?PUBLIC KEY-----$/.test(publicKey))) throw Error("请填写 PEM 验证公钥，不能使用私钥");
            if (endpoint) {
                const url = new URL(endpoint);
                if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw Error("默认授权服务 URL 必须是无内嵌凭证、查询参数和片段的 HTTP(S) 地址")
            }
            const timeout = Number(draft.timeout_ms), skew = Number(draft.clock_skew_sec);
            if (!draft.timeout_ms.trim() || !Number.isInteger(timeout) || timeout < 100 || timeout > 120000) throw Error("授权请求超时必须是 100–120000 毫秒的整数");
            if (!draft.clock_skew_sec.trim() || !Number.isInteger(skew) || skew < 0 || skew > 300) throw Error("时钟容差必须是 0–300 秒的整数");
            if (draft.clear_api_key && draft.api_key) throw Error("不能同时填写和清除 API Key");
            await licenseResources.updateConfiguration({
                public_key: publicKey, issuer: draft.issuer.trim(), audience: draft.audience.trim(), server_url: endpoint,
                api_key: draft.api_key, clear_api_key: draft.clear_api_key, timeout_ms: timeout, clock_skew_sec: skew
            });
            saved = true;
            // A successful PUT is not read-back verification. Keep the draft
            // until the authoritative configuration can actually be read.
            let canonical;
            try { canonical = licenseConfigDto(await licenseResources.configuration()); }
            catch (cause) {
                const detail = `配置已提交，但重新读取失败：${licenseText(cause, "请重试")}`;
                setLicenseConfigError(detail);
                throw Error(detail)
            }
            setLicenseConfig(canonical), setLicenseConfigDraft(licenseConfigFields(canonical)), setLicenseConfigError(null);
            setLicenseServerUrl(canonical.server_url), setLicenseWarning(null);
            let status;
            try { status = licenseDto(await l9()); }
            catch (cause) {
                N(null), A(licenseText(cause, "授权状态重新验证失败"));
                throw cause
            }
            N(status), A(null);
            De({ message: "授权验证配置已保存并重新读取；保存配置不等于授权生效", tone: "ok" })
        } catch (cause) {
            De({ message: licenseText(cause, saved ? "配置已提交，但重新读取或授权状态检查失败" : "授权配置保存失败"), tone: "err" })
        } finally {
            setLicenseConfigSaving(false)
        }
    };
    const Jd = async () => {
        G(!0);
        try {
            const fe = licenseDto(await o9());
            N(fe), A(null);
            const reloadFailed = fe.gatewayReload?.required !== false && fe.gatewayReload?.ok === false;
            if (!licenseValid(fe) || reloadFailed) throw Error(licenseProblem(fe, fe.status === "not_configured" ? "授权尚未配置" : fe.status === "expired" ? "授权已过期" : "授权验证未通过"));
            De({ message: fe.mode === "online" ? "在线授权已续期" : "离线授权已重新验证", tone: "ok" })
        } catch (fe) {
            De({ message: licenseText(fe, "授权检查失败"), tone: "err" });
            await na()
        } finally {
            G(!1)
        }
    }, Tu = async (fe: string, Ke: string) => {
        if (!fe.trim()) {
            De({
                message: `${Ke}为空，无法复制`,
                tone: "err"
            });
            return
        }
        try {
            await Tf(fe), De({
                message: `${Ke}已复制`,
                tone: "ok"
            })
        } catch (ut) {
            De({
                message: ut instanceof Error ? ut.message : "复制失败",
                tone: "err"
            })
        }
    }, Wf = async () => {
        const fe = P.trim();
        if (!fe) {
            De({ message: "请填写 compact JWS 或包含 signed_license 字符串的 JSON", tone: "err" });
            return
        }
        Y(!0);
        try {
            let signed = fe;
            if (fe.startsWith("{")) {
                const parsed = JSON.parse(fe);
                if (typeof parsed.signed_license !== "string") throw Error("JSON 必须包含 signed_license 字符串");
                signed = parsed.signed_license.trim()
            }
            if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(signed)) throw Error("请填写三段式 compact JWS 签名授权");
            const ut = checkedLicense(await c9({ signed_license: signed }), "离线授权验证失败");
            N(ut), I(""), setLicenseWarning(null);
            const reloadFailed = ut.gatewayReload?.required !== false && ut.gatewayReload?.ok === false;
            De({ message: reloadFailed ? "离线授权已保存，Gateway 重载失败" : "离线授权已验证并保存", tone: reloadFailed ? "err" : "ok" });
            await na()
        } catch (Ke) {
            De({ message: licenseText(Ke, "离线授权验证失败"), tone: "err" })
        } finally {
            Y(!1)
        }
    }, Jf = async () => {
        const fe = V.trim(), endpoint = licenseServerUrl.trim();
        if (!fe) {
            De({ message: "请填写授权码", tone: "err" });
            return
        }
        L(!0);
        try {
            if (endpoint) {
                const parsed = new URL(endpoint);
                if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash) throw Error("授权服务 URL 必须是无内嵌凭证、查询参数和片段的 HTTP(S) 地址")
            }
            const Ke = checkedLicense(await u9({ authorization_code: fe, ...(endpoint ? { license_server_url: endpoint } : {}) }), "在线授权更新失败");
            N(Ke), W(""), setLicenseWarning(Ke.warning ? licenseText(Ke.warning, "授权已保存，请检查续期配置") : null);
            const reloadFailed = Ke.gatewayReload?.required !== false && Ke.gatewayReload?.ok === false;
            De({ message: reloadFailed ? "在线授权已保存，Gateway 重载失败" : "在线授权已验证并保存", tone: reloadFailed ? "err" : "ok" });
            await na()
        } catch (Ke) {
            De({ message: licenseText(Ke, "在线授权更新失败"), tone: "err" })
        } finally {
            L(!1)
        }
    }, So = p.useCallback(async () => {
        x(true); B(null);
        try {
            const fe = await systemResources.gateway();
            u(fe), B(null)
        } catch (fe) {
            B(fe instanceof Error ? fe.message : "加载失败")
        } finally {
            x(!1)
        }
    }, []), Sl = p.useCallback(async () => {
        setWorkerLoading(true); setWorkerError(null);
        try {
            h(await d9())
        } catch (cause) { setWorkerError(cause instanceof Error ? cause.message : 'Gateway worker 配置读取失败'); }
        finally { setWorkerLoading(false); }
    }, []);
    p.useEffect(() => {
        So(), Sl(), tn()
    }, [So, Sl, tn]);
    const Vf = async () => {
        ye(!0);
        try {
            await Promise.all([So(), Sl(), tn()])
        } finally {
            ye(!1)
        }
    }, Yf = async (fe: number) => {
        Re(fe);
        try {
            const Ke = await h9(fe);
            h(Ke), De({
                message: `Gateway worker 已调整为 ${Ke.workers??fe}`,
                tone: "ok"
            }), await Sl()
        } catch (Ke) {
            De({
                message: Ke instanceof Error ? Ke.message : "Gateway worker 调整失败",
                tone: "err"
            })
        } finally {
            Re(null)
        }
    }, ba = licenseValid(O), accessState = licenseAccess(O), Vd = typeof O?.counts?.users === "number" ? O.counts.users : null, Yd = typeof O?.counts?.accounts === "number" ? O.counts.accounts : null, Xd = O ? vx(O, "users") : null, Qd = O ? vx(O, "accounts") : null, Sc = O ? LP(O, "users") : !1, kc = O ? LP(O, "accounts") : !1, U = Sc || kc, be = IP(O), qe = async () => {
        re(!0);
        try {
            const fe = await monitoringResources.reload();
            _e({
                at: new Date().toISOString(),
                report: fe
            });
            if (!fe || fe.ok !== true) throw Error(licenseProblem(fe, "配置重载失败"));
            const Ke = fe != null && fe.elapsed_ms ? ` (${fe.elapsed_ms}ms)` : "";
            De({
                message: ((fe == null ? void 0 : fe.message) ?? "已重载") + Ke,
                tone: "ok"
            }), await qa(), await So(), await Sl(), await tn()
        } catch (fe) {
            _e({
                at: new Date().toISOString(),
                report: {
                    ok: !1,
                    error: fe instanceof Error ? fe.message : "重载失败"
                }
            }), De({
                message: fe instanceof Error ? fe.message : "重载失败",
                tone: "err"
            })
        } finally {
            re(!1)
        }
    };
    useConsoleHydration(['/admin/system/info', '/admin/system/components', '/admin/system/gateway', '/admin/system/gateway/workers'], ([info, components, gateway, workers]) => {
        t(info as SystemRuntimeInfo); b(components as SystemComponents); u(gateway as GatewayConfiguration); h(workers as GatewayWorkers); s(false); j(false); x(false); setWorkerLoading(false);
    });
    const initialPending = !settingsLoaded || !e || !_ || !o || !O || !licenseConfig || !d;
    const initialLoading = !settingsLoaded && settingsLoading || !e && r || !_ && y || !o && m || !O && S || !licenseConfig && licenseConfigLoading || !d && workerLoading;
    const initialError = !settingsLoaded && settingsError || !e && i || !_ && k || !o && g || !O && M || !licenseConfig && licenseConfigError || !d && workerError;
    if (initialPending && e && _ && o && d) return <div className="max-w-[1200px] mx-auto space-y-6">
      <header><h1 className="text-[26px] font-semibold">系统</h1><p className="mt-1 text-[14px] text-[var(--mute)]">运行信息 · 授权状态 · 系统配置</p></header>
      <section className="space-y-3"><h2 className="font-semibold text-[18px]">运行信息</h2><MetricGrid cols={5} items={[
        { label: 'Version', value: licenseText(e.version) }, { label: 'Commit', value: e.commit?.slice(0, 8) || '—' },
        { label: 'Node', value: licenseText(e.nodeVersion) }, { label: 'Uptime', value: $ne(e.uptimeSec) },
        { label: 'Worker', value: String(d.workers ?? d.configuredWorkers ?? '—') },
      ]} /></section>
      <section className="space-y-3"><h2 className="font-semibold text-[18px]">运行组件</h2><div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">{_.components.map(component =>
        <div key={component.key} className="border border-[var(--rule)] p-3 bg-[var(--surface)] rounded-2xl shadow-[var(--shadow-xs)]">
          <div className="flex items-center justify-between gap-3"><span>{component.label}</span><ConsoleBadge tone={Une(component.status)}>{zne(component.status)}</ConsoleBadge></div>
          {component.latency_ms !== null && <div className="mt-2 text-[12.5px] text-[var(--ink-3)]">{component.latency_ms}ms</div>}
          {(component.detail || component.error) && <div className="mt-2 text-[13px] break-all">{component.error || component.detail}</div>}
        </div>)}</div></section>
      {initialError && !initialLoading ? <LoadError title="系统配置加载失败" message={initialError} onRetry={() => void Promise.all([ra(), na(), readLicenseConfig()])} />
        : <DataPanelSkeleton label="正在读取系统配置" cards={0} columns={0} rows={0} formFields={8} />}
    </div>;
    if (initialPending && !(e && _ && o && d)) return <div className="max-w-[1200px] mx-auto space-y-6"><header><h1 className="text-[26px] font-semibold">系统</h1><p className="mt-1 text-[14px] text-[var(--mute)]">运行信息 · 授权状态 · 系统配置</p></header>{initialError && !initialLoading ? <LoadError title="系统信息加载失败" message={initialError} onRetry={() => void Promise.all([ra(), qa(), tn(), So(), Sl(), na(), readLicenseConfig()])} /> : <DataPanelSkeleton label="正在读取系统配置" cards={5} columns={4} rows={0} formFields={8} />}</div>;
    return <div className={"max-w-[1200px] mx-auto space-y-10"}>{<SystemToastView toast={Te} onClose={() => De(null)} />}{<header>{<h1 className={"font-semibold tracking-tight text-[26px] text-[var(--ink)]"}>{"系统"}</h1>}{<p className={"text-[14px] text-[var(--mute)] mt-1"}>{"运行信息 · 授权状态 · 系统配置"}</p>}</header>}{<section className={"space-y-3"}>{<div className={"flex items-center justify-between"}>{<div className={"flex items-center gap-2"}>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"运行信息"}</h2>}{e && <ConsoleBadge tone={e.deployment === "gwbk" ? "warn" : "info"}>{e.deployment}</ConsoleBadge>}</div>}{<ConsoleButton variant={"primary"} disabled={H} onClick={qe}>{H ? "重载中…" : "重载配置"}</ConsoleButton>}</div>}{r && <div className={"text-[13px] text-[var(--ink-3)]"}>{"加载中…"}</div>}{i && <div className={"border border-[color-mix(in_oklab,var(--err)_18%,transparent)] bg-[var(--err-weak)] rounded-[10px] p-3 text-[13px] text-[var(--err)]"}>{i}</div>}{e && <MetricGrid cols={5} items={[{
                    label: "Version",
                    value: <span className={"text-[20px]"}>{licenseText(e.version)}</span>
                }, {
                    label: "Commit",
                    value: <span className={"text-[20px]"}>{((lt = e.commit) == null ? void 0 : lt.slice(0, 8)) || "—"}</span>
                }, {
                    label: "Deployed",
                    value: <span className={"text-[16px]"}>{fs(e.deployedAt)}</span>
                }, {
                    label: "Node",
                    value: <span className={"text-[18px]"}>{licenseText(e.nodeVersion)}</span>
                }, {
                    label: "Uptime",
                    value: <span className={"text-[20px]"}>{$ne(e.uptimeSec)}</span>
                }, {
                    label: "Started",
                    value: <span className={"text-[16px]"}>{fs(e.startedAt)}</span>
                }, {
                    label: "Built",
                    value: <span className={"text-[16px]"}>{fs(e.builtAt)}</span>
                }]} />}</section>}{<section className={"space-y-3"}>{<div className={"flex items-center justify-between gap-4"}>{<div className={"flex items-center gap-2"}>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"授权状态"}</h2>}{O && <ConsoleBadge tone={accessState.tone}>{U || O.access?.reason === "license_limit_exceeded" ? "超限 · 服务已受限" : accessState.label}</ConsoleBadge>}</div>}{<div className={"flex shrink-0 items-center gap-2"}>{<ConsoleButton variant={"default"} disabled={z} onClick={Jd}>{z ? "检查中…" : O?.mode === "online" ? "续期在线授权" : O?.mode === "offline" && O?.status !== "not_configured" ? "重新验证离线授权" : "检查授权状态"}</ConsoleButton>}{<ConsoleButton variant={"ghost"} onClick={() => K(!0)}>{"查看 / 编辑已同步模型"}</ConsoleButton>}</div>}</div>}{be && <div className={`rounded border p-3 text-[13px] ${be.status==="error"?"border-[var(--err)] text-[var(--err)]":"border-[var(--rule)] text-[var(--ink-2)]"}`}>{"模型价格：revision "}{be.revision}{" · "}{be.status}{be.lastSyncedAt ? ` · ${fs(be.lastSyncedAt)}` : ""}{be.lastError ? ` · ${be.lastError}` : ""}</div>}{<Components.kne open={R} onClose={() => K(!1)} revision={(be == null ? void 0 : be.revision) ?? null} />}{S && <div className={"text-[13px] text-[var(--ink-3)]"}>{"加载中…"}</div>}{M && <div className={"border border-[color-mix(in_oklab,var(--err)_18%,transparent)] bg-[var(--err-weak)] rounded-[10px] p-3 text-[13px] text-[var(--err)]"}>{M}</div>}{!S && !M && !O && <div className={"border border-[var(--rule)] p-3 text-[13px] text-[var(--ink-3)] rounded-2xl shadow-[var(--shadow-xs)]"}>{"暂无授权状态"}</div>}{<div className={"border border-[var(--rule)] p-4 bg-[var(--surface)] space-y-3 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex flex-wrap items-center justify-between gap-2"}>{<h3 className={"text-[14px] font-medium text-[var(--ink)]"}>{"授权验证配置"}</h3>}{<ConsoleBadge tone={licenseConfig?.verifier_configured ? "ok" : "warn"}>{licenseConfigLoading ? "加载中…" : !licenseConfig ? "配置待读取" : licenseConfig.verifier_configured ? "可信公钥已配置" : "尚未配置可信公钥"}</ConsoleBadge>}</div>}{<p className={"text-[13px] text-[var(--ink-3)]"}>{licenseConfig?.locked
                        ? "生产环境的验证公钥、签发方、受众、服务地址及 API Key 由部署环境 / Docker Secret 管理。此处只读；修改后需由运维更新部署配置并重建 Gateway。"
                        : "填写签发方提供的验证公钥及匹配条件，不要上传签名私钥。保存配置不等于授权生效，仍须导入有效签名或在线激活。"}</p>}{!licenseConfig?.locked && <p className={"text-[13px] text-[var(--ink-3)]"}>{"配置保存在服务端数据库（Docker 部署使用 PostgreSQL），下次验签直接读取，无需重启；容器重建需保留数据库卷和原部署加密密钥。"}</p>}{licenseConfigError && <div role={"alert"} className={"border border-[var(--err)] rounded p-3 text-[13px] text-[var(--err)]"}>{licenseConfigError}</div>}{licenseConfig?.credentials_readable === false && <div role={"alert"} className={"text-[13px] text-[var(--err)]"}>{"已保存的 API Key 无法解密。请恢复原部署加密密钥，或重新填写/明确清除 API Key；不要自动生成新密钥覆盖原配置。"}</div>}{licenseConfig?.warnings?.map((warning, index) => <div className={"text-[13px] text-[var(--ink-2)]"} key={`license-warning-${index}`}>{warning}</div>)}{<label className={"block space-y-1 text-[13px] text-[var(--ink-2)]"}>{<span>{"可信公钥 PEM"}</span>}{<textarea aria-label={"可信公钥 PEM"} rows={6} value={licenseConfigDraft.public_key} disabled={licenseConfigLoading || licenseConfigSaving || !licenseConfig || licenseConfig.locked} onChange={event => updateLicenseConfigField("public_key", event.target.value)} spellCheck={false} placeholder={"-----BEGIN PUBLIC KEY-----\n签发方验证公钥\n-----END PUBLIC KEY-----"} className={"w-full rounded-[10px] border border-[var(--input)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--ink)] shadow-[var(--shadow-xs)] focus:outline-none focus:border-[var(--accent)] focus:shadow-[0_0_0_4px_var(--accent-ring)] disabled:opacity-60 disabled:bg-[var(--muted)]"} />}</label>}{<div className={"grid grid-cols-1 md:grid-cols-2 gap-3"}>{([
                        ["issuer", "签发方 Issuer", "text"], ["audience", "受众 Audience", "text"],
                        ["server_url", "默认授权服务 URL", "url"], ["api_key", "授权服务 API Key", "password"],
                        ["timeout_ms", "授权请求超时（毫秒）", "number", 100, 120000],
                        ["clock_skew_sec", "时钟容差（秒）", "number", 0, 300]
                    ] as LicenseFieldTuple[]).map(([key, label, type, min, max]) => <label className={"block space-y-1 text-[13px] text-[var(--ink-2)]"} key={key}>{<span>{label}</span>}{<input aria-label={label} type={type} value={licenseConfigDraft[key as keyof LicenseDraft] as string} min={min} max={max} step={type === "number" ? 1 : undefined} autoComplete={key === "api_key" ? "new-password" : "off"} spellCheck={false} disabled={licenseConfigLoading || licenseConfigSaving || !licenseConfig || licenseConfig.locked || key === "api_key" && licenseConfigDraft.clear_api_key} placeholder={key === "api_key" ? licenseConfig?.api_key_configured ? "已配置；留空保留原密钥" : "未配置；仅授权服务要求时填写" : undefined} onChange={event => updateLicenseConfigField(key, event.target.value)} className={"w-full rounded-[10px] border border-[var(--input)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--ink)] shadow-[var(--shadow-xs)] focus:outline-none focus:border-[var(--accent)] focus:shadow-[0_0_0_4px_var(--accent-ring)] disabled:opacity-60 disabled:bg-[var(--muted)]"} />}</label>)}</div>}{<label className={"flex items-center gap-2 text-[13px] text-[var(--ink-2)]"}>{<input type={"checkbox"} aria-label={"清除授权服务 API Key"} checked={licenseConfigDraft.clear_api_key} disabled={licenseConfigLoading || licenseConfigSaving || !licenseConfig || licenseConfig.locked} onChange={event => setLicenseConfigDraft(previous => ({ ...previous, clear_api_key: event.target.checked, ...(event.target.checked ? { api_key: "" } : {}) }))} />}{"清除授权服务 API Key（不勾选且留空时保留原值）"}</label>}{<p className={"text-[13px] text-[var(--ink-3)]"}>{"更换服务地址时须重新填写或明确清除 API Key，并重新激活在线授权；不会将旧续期凭据发送到新地址。公钥和默认 URL 留空保存表示清除该项。此页用于查看授权状态和修复授权配置；未授权时仍保留平台管理员访问本页的能力。"}</p>}{<div className={"flex flex-wrap items-center gap-3"}>{!licenseConfig?.locked && <ConsoleButton variant={"primary"} onClick={saveLicenseConfig} disabled={licenseConfigLoading || licenseConfigSaving || !licenseConfig || !!licenseConfigError || !licenseConfigChanged}>{licenseConfigSaving ? "保存中…" : "保存授权验证配置"}</ConsoleButton>}{<ConsoleButton variant={"default"} onClick={readLicenseConfig} disabled={licenseConfigLoading || licenseConfigSaving}>{"重新读取配置"}</ConsoleButton>}{licenseConfig && <span className={"text-[12.5px] text-[var(--ink-3)]"}>{`当前来源：${licenseConfig.source === "database" ? "数据库" : "部署环境 / Secret 默认值"}${licenseConfig.locked ? " · 生产只读" : ` · 最近保存：${licenseConfig.updated_at ? fs(licenseConfig.updated_at) : "—"}`}`}</span>}</div>}</div>}{O && <Fragment>{<div className={"grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-2.5"}>{<Components.vp label={"Mode"} tone={O.mode === "offline" || O.mode === "online" ? "ok" : "warn"} value={<span className={"text-[18px]"}>{fS(O.mode)}</span>} sub={mS(O.licenseType)} />}{<Components.vp label={"License"} tone={ba ? U ? "warn" : "ok" : O.status === "pending_init" ? "warn" : "err"} value={<span className={"text-[18px]"}>{ba && U ? "超限" : licenseLabel(O)}</span>} sub={licenseText(((Vt = O.lease) == null ? void 0 : Vt.status) ?? O.status ?? O.error)} />}{<Components.vp label={"Access"} tone={accessState.tone} value={<span className={"text-[16px]"}>{accessState.label}</span>} sub={O.access?.reason || (O.enforcement === "enforced" ? "enforcement active" : O.enforcement || "enforcement pending")} />}{<Components.vp label={"Users"} tone={Sc ? "err" : ""} value={<span className={"text-[20px]"}>{`${Vd ?? "—"} / ${Xd ?? "—"}`}</span>} sub={Sc ? "超出授权上限" : "current / limit"} />}{<Components.vp label={"Accounts"} tone={kc ? "err" : ""} value={<span className={"text-[20px]"}>{`${Yd ?? "—"} / ${Qd ?? "—"}`}</span>} sub={kc ? "超出授权上限" : "current / limit"} />}{<Components.vp label={"Expires"} tone={ba ? "" : "err"} value={<span className={"text-[16px]"}>{fs(((Bs = O.lease) == null ? void 0 : Bs.expires_at) ?? null)}</span>} sub={(rn = O.lease) != null && rn.issued_at ? `Issued ${fs(O.lease!.issued_at)}` : "—"} />}</div>}{<div className={`border rounded p-4 bg-[var(--surface)] space-y-3 ${accessState.tone === "err" ? "border-[var(--err)]" : "border-[var(--rule)]"}`}>{(!ba || U) && <div className={"text-[13px] text-[var(--err)]"}>{ba ? "当前用量已超过授权限制。受保护的业务请求已由服务端限制；平台管理员仍可访问本页处理授权。" : O.status === "pending_init" ? "授权服务尚待初始化，请检查下方验证配置及服务状态。初始化完成前不视为有效授权。" : O.status === "not_configured" ? "尚未配置授权。受保护的业务请求将被服务端限制；平台管理员可在本页配置授权。请使用授权服务签发的材料，并配置可信公钥进行验证。" : O.status === "expired" ? "授权已过期，受保护的业务请求已由服务端限制。请续期或更换有效的签名授权。" : "授权验证未通过，受保护的业务请求已由服务端限制。请检查签名材料、公钥和有效期。"}</div>}{<div role={accessState.tone === "err" ? "alert" : undefined} className={`rounded border p-3 text-[13px] ${accessState.tone === "err" ? "border-[var(--err)] text-[var(--err)]" : "border-[var(--rule)] text-[var(--ink-2)]"}`}>{<div className={"font-medium"}>{accessState.label}</div>}{<div className={"mt-1"}>{accessState.detail}</div>}</div>}{<div className={"flex flex-wrap gap-2"}>{O.instanceId && <ConsoleButton size={"sm"} variant={"default"} onClick={() => Tu(O.instanceId!, "实例 ID")}>{"复制实例 ID"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"default"} disabled={typeof O.signature !== "string" || !O.signature} onClick={() => Tu(O.signature ?? "", "签名")}>{"复制签名"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"default"} onClick={() => Tu(AB(O), "机器码")}>{"复制机器码"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"default"} onClick={() => Tu(Hne(O), "授权信息")}>{"复制授权信息"}</ConsoleButton>}</div>}{<div className={"grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px]"}>{<div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"授权方式"}</div>}{<div className={"font-mono text-[var(--ink)] break-all"}>{fS(O.mode)}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"签名类型"}</div>}{<div className={"font-mono text-[var(--ink)] break-all"}>{mS(O.licenseType)}{" · V"}{O.licenseVersion ?? "—"}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"实例 ID"}</div>}{<div className={"font-mono text-[var(--ink)] break-all"}>{licenseText(((Ca = O.lease) == null ? void 0 : Ca.instance_id) || O.instanceId)}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"客户 ID"}</div>}{<div className={"font-mono text-[var(--ink)] break-all"}>{licenseText(((Ka = O.lease) == null ? void 0 : Ka.customer_id))}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"应用"}</div>}{<div className={"font-mono text-[var(--ink)] break-all"}>{licenseText(O.applicationId)}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"Key ID"}</div>}{<div className={"font-mono text-[var(--ink)] break-all"}>{licenseText(O.keyId)}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"机器码"}</div>}{<div className={"font-mono text-[var(--ink)] break-all"}>{AB(O) || "—"}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"机器指纹"}</div>}{<div className={"font-mono text-[var(--ink)] break-all"}>{licenseText(O.machineFingerprint)}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"授权来源"}</div>}{<div className={"font-mono text-[var(--ink)] break-all"}>{R6(O)}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"最近续签/加载"}</div>}{<div className={"font-mono text-[var(--ink)]"}>{fs(O.lastRenewedAt ?? null)}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"检查时间"}</div>}{<div className={"font-mono text-[var(--ink)]"}>{fs(O.timestamp ?? null)}</div>}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"签名"}</div>}{<div className={"font-mono text-[12.5px] text-[var(--ink)] break-all max-h-[72px] overflow-auto rounded border border-[var(--rule)] p-2 bg-[var(--surface)]"}>{O.signature_present ? "已配置签名授权（完整签名不回显）" : licenseText(O.signature)}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"机器码 / 授权申请码"}</div>}{<pre className={"font-mono text-[12px] text-[var(--ink)] whitespace-pre-wrap break-all max-h-[180px] overflow-auto rounded border border-[var(--rule)] p-2 bg-[var(--surface)]"}>{AB(O) || "—"}</pre>}</div>}{<div className={"border-t border-[var(--rule)] pt-3 space-y-2"}>{<div className={"flex items-center justify-between gap-3"}>{<div>{<div className={"text-[13px] font-medium text-[var(--ink)]"}>{"切换/更新在线授权"}</div>}{<div className={"text-[12.5px] text-[var(--ink-3)]"}>{"填写授权服务 URL 和授权码；只有服务返回的签名授权通过本机可信公钥验证后才会保存。URL 留空时使用后端已配置的地址。"}</div>}</div>}{<ConsoleButton size={"sm"} variant={"primary"} disabled={X} onClick={Jf}>{X ? "更新中…" : "更新在线授权"}</ConsoleButton>}</div>}{<input type={"url"} aria-label={"授权服务 URL"} value={licenseServerUrl} onChange={fe => setLicenseServerUrl(fe.target.value)} placeholder={"http://PUBLIC_IP:PORT/v1/license"} autoComplete={"off"} className={"w-full h-9 rounded-[10px] border border-[var(--input)] bg-[var(--surface)] px-3 text-[13px] text-[var(--ink)] shadow-[var(--shadow-xs)] focus:outline-none focus:border-[var(--accent)] focus:shadow-[0_0_0_4px_var(--accent-ring)]"} />}{<textarea aria-label={"在线授权码"} value={V} onChange={fe => W(fe.target.value)} spellCheck={!1} placeholder={"填写授权服务提供的 authorization_code"} className={"w-full min-h-[96px] resize-y rounded-[10px] border border-[var(--input)] bg-[var(--surface)] px-3 py-2 font-mono text-[12.5px] text-[var(--ink)] shadow-[var(--shadow-xs)] transition-shadow focus:outline-none focus:border-[var(--accent)] focus:shadow-[0_0_0_4px_var(--accent-ring)] disabled:bg-[var(--rule-2)] disabled:text-[var(--ink-3)]"} />}</div>}{<div className={"border-t border-[var(--rule)] pt-3 space-y-2"}>{<div className={"flex items-center justify-between gap-3"}>{<div>{<div className={"text-[13px] font-medium text-[var(--ink)]"}>{"应急：切换/更新离线授权"}</div>}{<div className={"text-[12.5px] text-[var(--ink-3)]"}>{"填写三段式 compact JWS，或 JSON {\"signed_license\":\"...\"}。使用后端已配置的可信公钥验证；验证成功后切换为离线授权。"}</div>}</div>}{<ConsoleButton size={"sm"} variant={"default"} disabled={$} onClick={Wf}>{$ ? "更新中…" : "更新离线授权"}</ConsoleButton>}</div>}{<textarea aria-label={"离线签名授权"} value={P} onChange={fe => I(fe.target.value)} spellCheck={!1} placeholder={'header.payload.signature 或 {"signed_license":"header.payload.signature"}'} className={"w-full min-h-[96px] resize-y rounded-[10px] border border-[var(--input)] bg-[var(--surface)] px-3 py-2 font-mono text-[12.5px] text-[var(--ink)] shadow-[var(--shadow-xs)] transition-shadow focus:outline-none focus:border-[var(--accent)] focus:shadow-[0_0_0_4px_var(--accent-ring)] disabled:bg-[var(--rule-2)] disabled:text-[var(--ink-3)]"} />}</div>}{(O.renewal_warning || licenseWarning || O.warning || O.mode === "online" && O.signature_present && O.capabilities?.can_refresh === false) && <div className={"border border-[var(--rule)] p-3 text-[13px] text-[var(--ink-2)] rounded-2xl shadow-[var(--shadow-xs)]"} role={"alert"}>{O.renewal_warning ? licenseText(O.renewal_warning, "当前续期配置不可用，请检查授权服务地址和凭据。") : licenseWarning || licenseText(O.warning, "当前在线授权没有可用的续期凭证，请重新激活在线授权。")}</div>}{O.lastRefreshError && <div className={"rounded border border-[var(--err)] p-3 text-[13px] text-[var(--err)]"}>{"最近续期失败："}{licenseText(O.lastRefreshError, "授权续期失败")}{O.lastRefreshError.at ? ` · ${fs(O.lastRefreshError.at)}` : ""}</div>}{O.error && <div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"错误"}</div>}{<div className={"font-mono text-[12.5px] text-[var(--err)] break-all"}>{licenseText(O.error, "授权检查失败")}</div>}</div>}</div>}</Fragment>}</section>}{<section className={"space-y-3"}>{<div className={"flex items-center justify-between gap-4"}>{<div>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"运行组件"}</h2>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"检查 API、Gateway、TLS Sidecar、PostgreSQL、Redis 和 TLS 指纹配置状态。"}</p>}</div>}{(_ == null ? void 0 : _.generated_at) && <div className={"text-[12.5px] text-[var(--ink-3)]"}>{fs(_!.generated_at)}</div>}</div>}{y && <div className={"text-[13px] text-[var(--ink-3)]"}>{"加载中…"}</div>}{k && <div className={"border border-[color-mix(in_oklab,var(--err)_18%,transparent)] bg-[var(--err-weak)] rounded-[10px] p-3 text-[13px] text-[var(--err)]"}>{k}</div>}{_ && <div className={"grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5"}>{_.components.map(fe => {
                    const Ke = Gne(fe);
                    return <div className={"border border-[var(--rule)] p-3 bg-[var(--surface)] min-w-0 rounded-2xl shadow-[var(--shadow-xs)]"} key={fe.key}>{<div className={"flex items-center justify-between gap-3"}>{<div className={"text-[14px] font-medium text-[var(--ink)]"}>{fe.label}</div>}{<ConsoleBadge tone={Une(fe.status)}>{zne(fe.status)}</ConsoleBadge>}</div>}{<div className={"mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[var(--ink-3)]"}>{fe.latency_ms !== null && <span className={"font-mono"}>{fe.latency_ms}{"ms"}</span>}{Ke && <span className={"font-mono break-all"}>{Ke}</span>}</div>}{(fe.detail || fe.error) && <div className={`mt-2 text-[13px] break-all ${fe.error?"text-[var(--err)]":"text-[var(--ink-2)]"}`}>{fe.error || fe.detail}</div>}</div>
                })}</div>}</section>}{<section className={"space-y-3"}>{<div className={"flex items-center justify-between gap-4"}>{<div>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"网关状态"}</h2>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"读取 gateway 的 "}{<span className={"font-mono"}>{"/_health"}</span>}{" 返回，显示账号池和上游可用性。"}</p>}</div>}{<div className={"flex items-center gap-2"}>{<ConsoleButton variant={"default"} disabled={ue} onClick={Vf}>{ue ? "刷新中…" : "刷新状态"}</ConsoleButton>}{<ConsoleButton variant={"primary"} disabled={H} onClick={qe}>{H ? "重载中…" : "重载 Gateway"}</ConsoleButton>}</div>}</div>}{m && <div className={"text-[13px] text-[var(--ink-3)]"}>{"加载中…"}</div>}{g && <div className={"border border-[color-mix(in_oklab,var(--err)_18%,transparent)] bg-[var(--err-weak)] rounded-[10px] p-3 text-[13px] text-[var(--err)]"}>{g}</div>}{o && <Fragment>{<MetricGrid cols={5} items={[{
                        label: "Gateway",
                        value: <div className={"flex items-center gap-2"}>{<span className={`inline-block h-2.5 w-2.5 rounded-full ${o.status==="ok"?"bg-[var(--ok)]":"bg-[var(--warn)]"}`} />}{<span className={"text-[18px]"}>{o.status === "ok" ? "正常" : o.status || "—"}</span>}</div>
                    }, {
                        label: "OAuth",
                        value: <span className={"text-[18px]"}>{o.oauth || "—"}</span>
                    }, {
                        label: "Pool",
                        value: <span className={"text-[18px]"}>{o.pool || "—"}</span>
                    }, {
                        label: "Default Profile",
                        value: <span className={"text-[14px]"}>{o.default_profile || "—"}</span>
                    }, {
                        label: "Clients",
                        value: <span className={"text-[18px]"}>{((Xf = o.clients) == null ? void 0 : Xf.length) ?? 0}</span>
                    }]} />}{<div className={"border border-[var(--rule)] p-4 bg-[var(--surface)] space-y-3 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex items-center justify-between gap-3"}>{<div>{<h3 className={"text-[14px] font-medium text-[var(--ink)]"}>{"Worker"}</h3>}{<div className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"当前 "}{(d == null ? void 0 : d.configuredWorkers) ?? (d == null ? void 0 : d.workers) ?? "—"}{" · 命中 "}{(d == null ? void 0 : d.role) ?? "—"}{" #"}{(d == null ? void 0 : d.workerIndex) ?? "—"}</div>}</div>}{<div className={"flex flex-wrap gap-2 justify-end"}>{Nne.map(fe => {
                                const Ke = ((d == null ? void 0 : d.workers) ?? (d == null ? void 0 : d.configuredWorkers)) === fe;
                                return <ConsoleButton variant={Ke ? "primary" : "default"} disabled={Me !== null || Ke} onClick={() => Yf(fe)} key={fe}>{Me === fe ? "调整中…" : `${fe}`}</ConsoleButton>
                            })}</div>}</div>}{(d == null ? void 0 : d.error) && <div className={"text-[13px] text-[var(--err)] break-all"}>{d!.error}</div>}</div>}{<div className={"border border-[var(--rule)] p-4 bg-[var(--surface)] space-y-3 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"Detail"}</div>}{<div className={"text-[14px] text-[var(--ink)]"}>{o.detail || o.error || "—"}</div>}</div>}{o.upstream && <div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"Upstream"}</div>}{<div className={"font-mono text-[12.5px] text-[var(--ink)] break-all"}>{o.upstream}</div>}</div>}{o.clients && o.clients.length > 0 && <div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"Authorized Clients"}</div>}{<div className={"flex flex-wrap gap-2"}>{o.clients.map(fe => <ConsoleBadge tone={"info"} key={fe}>{fe}</ConsoleBadge>)}</div>}</div>}</div>}</Fragment>}{We && <div className={"border border-[var(--rule)] p-4 bg-[var(--surface)] space-y-2 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex items-center justify-between gap-3"}>{<h3 className={"text-[14px] font-medium text-[var(--ink)]"}>{"最近一次重载"}</h3>}{<div className={"text-[12.5px] text-[var(--ink-3)]"}>{fs(We.at)}</div>}</div>}{We.report.ok === !1 ? <div className={"text-[14px] text-[var(--err)]"}>{We.report.error || "重载失败"}</div> : <div className={"grid grid-cols-1 md:grid-cols-3 gap-3 text-[13px]"}>{<div className={"rounded bg-[var(--surface-2)] px-3 py-2"}>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"Mode"}</div>}{<div className={"mt-1 text-[var(--ink)]"}>{We.report.mode || "—"}</div>}</div>}{<div className={"rounded bg-[var(--surface-2)] px-3 py-2"}>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"Elapsed"}</div>}{<div className={"mt-1 text-[var(--ink)]"}>{We.report.elapsed_ms ? `${We.report.elapsed_ms}ms` : "—"}</div>}</div>}{<div className={"rounded bg-[var(--surface-2)] px-3 py-2"}>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"Pool"}</div>}{<div className={"mt-1 text-[var(--ink)]"}>{We.report.pool_transition || "—"}</div>}</div>}</div>}</div>}</section>}{<Components.twoFactor onToast={De} />}{<section className={"space-y-3"}>{<div>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"认证设置"}</h2>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"控制用户端可用的注册和登录方式。"}</p>}</div>}{<div className={"border border-[var(--rule)] p-4 flex flex-wrap items-end gap-4 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex-1 min-w-[260px]"}>{<div className={"text-[12px] text-[var(--ink-3)] mb-2"}>{"启用方式"}</div>}{<div className={"flex flex-wrap gap-3"}>{oS.map(fe => <ConsoleCheckbox label={kP[fe]} checked={Li.includes(fe)} disabled={hr} onChange={Ke => en(fe, Ke.target.checked)} key={fe} />)}</div>}{jo && <div className={"text-[12.5px] text-[var(--ink-3)] mt-2"}>{"上次更新 "}{fs(jo)}</div>}</div>}{<div className={"min-w-[220px]"}>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"当前生效"}</div>}{<div className={"text-[14px] text-[var(--ink)]"}>{Fn.map(fe => kP[fe]).join("、")}</div>}</div>}{<ConsoleButton variant={"primary"} disabled={hr || Li.join(",") === Fn.join(",")} onClick={qt}>{hr ? "保存中…" : "保存"}</ConsoleButton>}</div>}</section>}{<Components.Bne onToast={De} />}{<section className={"space-y-3"}>{<div>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"日志设置"}</h2>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"控制请求日志中的 headers 和 body 保存策略。"}</p>}</div>}{<Components._ne onToast={De} />}{<div className={"border border-[var(--rule)] p-4 flex flex-wrap items-end gap-4 rounded-2xl shadow-[var(--shadow-xs)]"}>{<FieldLabel label={"请求日志详情"} className={"w-[240px]"}>{<ConsoleSelect value={Ne} onChange={fe => rt(fe.target.value)} disabled={Yr}>{<option value={"always"}>{"始终详细"}</option>}{<option value={"errors_only"}>{"仅错误详细"}</option>}{<option value={"errors_only_no_success"}>{"仅错误详细且不记录成功日志"}</option>}{<option value={"basic"}>{"仅基础"}</option>}{<option value={"full"}>{"完全详细（开发者模式，慎选）"}</option>}</ConsoleSelect>}</FieldLabel>}{Ne === "full" && <div className={"basis-full border border-[var(--err)] bg-[var(--err-weak)] rounded p-3 text-[13px] text-[var(--err)]"}>{"⚠️ 完全详细模式会明文记录完整的请求/响应体与请求头（含 token、api key 等敏感数据），且不截断长度、成功请求也完整入库，磁盘占用增长快。仅用于临时排障，请配合较短的日志保留天数。"}</div>}{<div className={"flex-1 min-w-[180px]"}>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"当前生效"}</div>}{<div className={"text-[14px] text-[var(--ink)]"}>{SP[jt]}</div>}{Bt && <div className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"上次更新 "}{fs(Bt)}</div>}</div>}{<ConsoleButton variant={"primary"} disabled={Yr || Ne === jt} onClick={vs}>{Yr ? "保存中…" : "保存"}</ConsoleButton>}</div>}{<div className={"border border-[var(--rule)] p-4 flex flex-wrap items-end gap-4 rounded-2xl shadow-[var(--shadow-xs)]"}>{<FieldLabel label={"日志保留天数"} className={"w-[200px]"}>{<ConsoleInput type={"number"} step={"1"} min={"0"} max={uS} value={mr} onChange={fe => Nt(fe.target.value)} disabled={cr} placeholder={hp} />}</FieldLabel>}{<div className={"flex-1 min-w-[180px]"}>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"当前生效"}</div>}{<div className={"text-[14px] tabular-nums text-[var(--ink)]"}>{Xn === "0" ? "已关闭" : `${Xn||hp} 天`}</div>}{on && <div className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"上次更新 "}{fs(on)}</div>}</div>}{<ConsoleButton variant={"primary"} disabled={cr || mr === Xn} onClick={Ei}>{cr ? "保存中…" : "保存"}</ConsoleButton>}</div>}</section>}{<section className={"space-y-3"}>{<div>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"官方用量"}</h2>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"控制定期从官方拉取账号用量的开关与间隔。"}</p>}</div>}{<div className={"border border-[var(--rule)] p-4 flex flex-wrap items-end gap-4 rounded-2xl shadow-[var(--shadow-xs)]"}>{<FieldLabel label={"定期刷新官方用量"} className={"w-[160px]"}>{<ConsoleSelect value={Zt ? "true" : "false"} onChange={fe => En(fe.target.value === "true")} disabled={st}>{<option value={"true"}>{"开启"}</option>}{<option value={"false"}>{"关闭"}</option>}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"刷新间隔（分钟）"} className={"w-[200px]"}>{<ConsoleInput type={"number"} step={"1"} min={M6} max={L6} value={kr} onChange={fe => mn(fe.target.value)} disabled={st || !Zt} placeholder={fp} />}</FieldLabel>}{<div className={"flex-1 min-w-[180px]"}>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"当前生效"}</div>}{<div className={"text-[14px] tabular-nums text-[var(--ink)]"}>{Ar ? `每 ${Xt||fp} 分钟` : "已关闭"}</div>}{Qt && <div className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"上次更新 "}{fs(Qt)}</div>}</div>}{<ConsoleButton variant={"primary"} disabled={st || Zt === Ar && kr === Xt} onClick={ee}>{st ? "保存中…" : "保存"}</ConsoleButton>}</div>}</section>}{<Components.yne />}{<section className={"space-y-3"}>{<div>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"稳定性设置"}</h2>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"控制上游网络瞬断时的当前账号重试和本次请求临时换号重试，不修改既有粘性会话。"}</p>}</div>}{<div className={"border border-[var(--rule)] p-4 space-y-4 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[160px_minmax(230px,1.3fr)_160px_minmax(220px,1fr)_160px] gap-4 items-start"}>{<FieldLabel label={"当前账号重试次数"}>{<ConsoleInput className={"w-full"} type={"number"} step={"1"} min={"0"} max={a1} value={Rt} onChange={fe => pn(fe.target.value)} disabled={Jt} placeholder={pp} />}</FieldLabel>}{<FieldLabel label={"当前账号失败后"}>{<ConsoleSelect value={Et} onChange={fe => gt(fe.target.value)} disabled={Jt}>{<option value={"switch_account"}>{"本次请求临时换号重试"}</option>}{<option value={"fail_fast"}>{"直接抛出异常"}</option>}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"换号重试次数"}>{<ConsoleInput className={"w-full"} type={"number"} step={"1"} min={"0"} max={i1} value={pr} onChange={fe => os(fe.target.value)} disabled={Jt} placeholder={mp} />}</FieldLabel>}{<FieldLabel label={"等待上游响应 (秒)"} hint={"流式请求等到 HTTP 200 的墙钟上限。默认 120 秒，0 为关闭。2xx 即视为成功并立即转发给客户端。换号共用剩余时间，不按次数均分。超时跳过原号重试，按换号策略处理。同一账号 5 分钟内 3 个独立请求超时才冷却 60 秒。"}>{<ConsoleInput type={"number"} min={"0"} max={"1190"} step={"1"} value={Je} onChange={fe => tr(fe.target.value)} disabled={Jt} />}</FieldLabel>}{<FieldLabel label={"上游响应头超时 (秒)"} hint={"非流式推理不受此限制。0 为关闭；其他请求超过该时间仍未收到上游响应头时，按上游网络错误处理，可触发当前账号重试或本次请求临时换号。"}>{<ConsoleInput className={"w-full"} type={"number"} step={"1"} min={"0"} max={o1} value={lr} onChange={fe => Zn(fe.target.value)} disabled={Jt} placeholder={xp} />}</FieldLabel>}{<FieldLabel label={"临时脱离次数"} hint={"0 为关闭；sticky 账号不可用时，本次请求最多临时选 N 个其他账号，不改原绑定。"}>{<ConsoleInput className={"w-full"} type={"number"} step={"1"} min={"0"} max={TB} value={wn} onChange={fe => Zr(fe.target.value)} disabled={Jt} placeholder={sf} />}</FieldLabel>}</div>}{<div className={"grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto] gap-4 items-end"}>{<div className={"min-w-0"}>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"当前生效"}</div>}{<div className={"text-[14px] tabular-nums text-[var(--ink)] leading-6 break-words"}>{"当前账号 "}{Be || pp}{" 次 · "}{Ene[ne]}{" · 换号 "}{Tr || mp}{" 次 · 上游响应 "}{sr}{"s · 响应头 "}{Ps || xp}{"s · 选号失败临时脱离 "}{Pr || sf}{" 次"}</div>}{Ur && <div className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"上次更新 "}{fs(Ur)}</div>}</div>}{<ConsoleButton variant={"primary"} disabled={Jt || Rt === Be && Et === ne && pr === Tr && Je === sr && lr === Ps && wn === Pr} onClick={Ae}>{Jt ? "保存中…" : "保存"}</ConsoleButton>}</div>}</div>}</section>}{<Components.wne onToast={De} />}{<Components.jne onToast={De} />}{<section className={"space-y-3"}>{<div>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"请求校验设置"}</h2>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"控制网关在转发前对 Messages 请求形态的快速拒绝策略。"}</p>}</div>}{<div className={"border border-[var(--rule)] p-4 flex flex-wrap items-end gap-4 rounded-2xl shadow-[var(--shadow-xs)]"}>{<FieldLabel label={"缺省 stream 处理策略"} className={"w-[240px]"}>{<ConsoleSelect value={xn} onChange={fe => Ms(fe.target.value)} disabled={Ls}>{<option value={"reject"}>{"拒绝"}</option>}{<option value={"fill_false"}>{"自动补 stream=false"}</option>}{<option value={"passthrough"}>{"原样放行"}</option>}</ConsoleSelect>}</FieldLabel>}{<div className={"flex-1 min-w-[180px]"}>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"当前生效"}</div>}{<div className={"text-[14px] text-[var(--ink)]"}>{EP[ps]}</div>}{Zi && <div className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"上次更新 "}{fs(Zi)}</div>}</div>}{<ConsoleButton variant={"primary"} disabled={Ls || xn === ps} onClick={Xe}>{Ls ? "保存中…" : "保存"}</ConsoleButton>}</div>}{<div className={"border border-[var(--rule)] p-4 flex flex-wrap items-end gap-4 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex-1 min-w-[260px]"}>{<ConsoleCheckbox label={"强制全部 cache_control 降为 5m 缓存"} checked={Ot} disabled={jn} onChange={fe => Ft(fe.target.checked)} />}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-2"}>{"开启后，网关对 Anthropic 协议请求在模板注入之后的最终阶段，把 tools、system、 messages 所有 cache_control 的 ttl='1h' 全部拍平为 '5m'（包括模板注入的 system 1h 与客户端自带的 tools/system/messages 1h）。全段统一 5m 后无排序冲突。"}</p>}{ya && <div className={"text-[12.5px] text-[var(--ink-3)] mt-1"}>{"上次更新 "}{fs(ya)}</div>}</div>}{<ConsoleButton variant={"primary"} disabled={jn || Ot === Ht} onClick={Ve}>{jn ? "保存中…" : "保存"}</ConsoleButton>}</div>}{<div className={"border border-[var(--rule)] p-4 flex flex-wrap items-end gap-4 rounded-2xl shadow-[var(--shadow-xs)]"}>{<FieldLabel label={"服务端 web_search side-query"} className={"w-[240px]"}>{<ConsoleSelect value={ea ? "true" : "false"} onChange={fe => ki(fe.target.value === "true")} disabled={ar}>{<option value={"false"}>{"不替换"}</option>}{<option value={"true"}>{"替换为指定模型"}</option>}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"替换目标模型"} hint={"仅在开启替换时生效"} className={"w-[280px]"}>{<ConsoleInput value={Vs} onChange={fe => Gt(fe.target.value)} disabled={ar} placeholder={ou} />}</FieldLabel>}{<div className={"flex-1 min-w-[220px]"}>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"当前生效"}</div>}{<div className={"text-[14px] tabular-nums text-[var(--ink)] break-all"}>{gs ? `替换为 ${Dn||ou}` : "不替换"}</div>}{hi && <div className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"上次更新 "}{fs(hi)}</div>}</div>}{<ConsoleButton variant={"primary"} disabled={ar || ea === gs && (Vs.trim() || ou) === Dn} onClick={nn}>{ar ? "保存中…" : "保存"}</ConsoleButton>}</div>}</section>}{<section className={"space-y-3"}>{<div>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"计费设置"}</h2>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"人民币与美元的换算比例，用于套餐入账、降级差价退款等场景。"}</p>}</div>}{<div className={"border border-[var(--rule)] p-4 flex flex-wrap items-end gap-4 rounded-2xl shadow-[var(--shadow-xs)]"}>{<FieldLabel label={"1 CNY 兑 USD"} className={"w-[200px]"}>{<ConsoleInput type={"number"} step={"0.0001"} min={"0"} value={Z} onChange={fe => le(fe.target.value)} disabled={Ct} />}</FieldLabel>}{<div className={"flex-1 min-w-[140px]"}>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"当前生效"}</div>}{<div className={"text-[14px] tabular-nums text-[var(--ink)]"}>{"1 CNY = "}{Ue || "—"}{" USD"}</div>}{$e && <div className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"上次更新 "}{fs($e)}</div>}</div>}{<ConsoleButton variant={"primary"} disabled={Ct || Z === Ue} onClick={jc}>{Ct ? "保存中…" : "保存"}</ConsoleButton>}</div>}{<div>{<h3 className={"text-[14px] text-[var(--ink)] font-medium"}>{"扣费设置"}</h3>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"每次请求的默认预扣金额（USD），待真实账单回写后按差额结算。"}</p>}</div>}{<div className={"border border-[var(--rule)] p-4 flex flex-wrap items-end gap-4 rounded-2xl shadow-[var(--shadow-xs)]"}>{<FieldLabel label={"预扣金额 (USD)"} className={"w-[200px]"}>{<ConsoleInput type={"number"} step={"0.001"} min={"0"} value={dt} onChange={fe => Ut(fe.target.value)} disabled={ke} placeholder={"0.025"} />}</FieldLabel>}{<div className={"flex-1 min-w-[140px]"}>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"当前生效"}</div>}{<div className={"text-[14px] tabular-nums text-[var(--ink)]"}>{"$"}{ct || "—"}{" / 请求"}</div>}{q && <div className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"上次更新 "}{fs(q)}</div>}</div>}{<ConsoleButton variant={"primary"} disabled={ke || dt === ct} onClick={$n}>{ke ? "保存中…" : "保存"}</ConsoleButton>}{<FieldLabel label={"5小时额度使用上限 (%)"} className={"w-[220px]"}>{<ConsoleInput type={"number"} step={"1"} min={"1"} max={"100"} value={kt} onChange={fe => it(fe.target.value)} disabled={zt} placeholder={gp} />}</FieldLabel>}{<div className={"flex-1 min-w-[160px]"}>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"5h Admission Cap"}</div>}{<div className={"text-[14px] tabular-nums text-[var(--ink)]"}>{Cn || gp}{"% / 客户端"}</div>}{Hr && <div className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"上次更新 "}{fs(Hr)}</div>}</div>}{<ConsoleButton variant={"primary"} disabled={zt || kt === Cn} onClick={mi}>{zt ? "保存中…" : "保存"}</ConsoleButton>}</div>}</section>}{<section className={"space-y-3"}>{<div>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"支付设置 (易支付)"}</h2>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"易支付对接参数,用于套餐订阅下单。仅存于数据库,保存后即时生效。"}</p>}</div>}{<Components.$h fields={Ane()} onToast={De} />}</section>}{<section className={"space-y-3"}>{<div>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"Claude 订阅准入"}</h2>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"“不限”和“不支持 Pro，RT 导入不限制”允许 RT / SI 导入 Pro 或套餐待识别的账号；其他授权方式仍须识别套餐，后者还会拒绝 Pro。 选择“支持 Pro，不强制获取套餐”后，所有授权方式都允许 Pro 和套餐待识别的账号，仍须通过凭据、账号身份等校验。 “不支持 Pro 订阅”对所有授权方式均要求识别套餐且拒绝 Pro。 保存后对后续授权生效，现有账号不会被批量修改。"}</p>}</div>}{<Components.$h fields={Lne} onToast={De} />}</section>}{<section className={"space-y-3"}>{<div>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"供应商账号策略"}</h2>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"分三档：不可见（看不到也改不了策略字段，新建账号按模板或系统默认带入）、只能查看、可查看和调整（RPM/TPM/并发/会话上限）。 这里是全局默认；「供应商」页可以给每个供应商管理员或独立供应商单独设档位，并授权供应商管理员给自己的子供应商配置。 子供应商默认跟随上级，且永远不超过上级。服务端每次请求现算档位并拒绝越权修改；分组、出口代理与启停不受影响， 管理员与只读查看账号不受影响。保存即生效，已打开页面的供应商刷新后同步。"}</p>}</div>}{<Components.$h fields={Rne} onToast={De} />}</section>}{<section className={"space-y-3"}>{<div>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"Docker 机器码"}</h2>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"启用机器码闸门时，所有托管容器默认注入此码（在授权中心做共享额度限流）。 改动后 reconcile 会自动重建容器；账号可在其设置里单独覆盖。仅存于数据库，保存即生效。"}</p>}</div>}{<Components.$h fields={Pne} onToast={De} />}</section>}{<section className={"space-y-3"}>{<div>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"Docker 凭证模式"}</h2>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"网关托管：网关每次请求下发 access token，并负责刷新与轮换。容器自持：建容器时用账号库里的 token 种一次凭证文件，之后由容器内 Claude 自行刷新，网关不再刷新这些账号的 token，只转发 /v1/messages。 切换会重建全部 Docker 后端容器；切回网关托管时会先从容器收回最新凭证。仅存于数据库，保存即生效。"}</p>}</div>}{<Components.$h fields={Mne} onToast={De} />}</section>}{<section className={"space-y-3"}>{<div>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"邮件服务 (SMTP)"}</h2>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"发送登录验证码 / 魔法链接的 SMTP 服务器参数。登录链接基址使用网关地址。"}</p>}</div>}{<Components.$h fields={Tne} onToast={De} />}</section>}</div>
}
return SystemPage;
}
