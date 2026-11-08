import type { AccountWindow, AccountStats, AccountSubscription } from './account-types.ts';
import type { ProviderArtwork } from './account-display-types.ts';
import { accountFiniteNumber, accountCompactMoney } from './account-helpers.ts';
export function isExpiredAccessOnly(e?: string | null) {
    const t = (e ?? "").toLowerCase();
    return (t.includes("access-only") || t.includes("no refresh_token")) && (t.includes("expired") || t.includes("cannot refresh") || t.includes("auto-recovery skipped") || t.includes("not replaced") || t.includes("rejected"))
}

export function accountCreatedDate(e?: string | number | null) {
    if (!e) return "-";
    const t = new Date(e);
    if (Number.isNaN(t.getTime())) return "-";
    const r = t.getFullYear(),
        s = String(t.getMonth() + 1).padStart(2, "0"),
        i = String(t.getDate()).padStart(2, "0");
    return `${r}-${s}-${i}`
}

export function accountResetLabel(e?: string | number | null) {
    if (!e) return "";
    const raw = typeof e === "number" || /^\d+(?:\.\d+)?$/.test(String(e)) ? Number(e) : Date.parse(String(e));
    if (!Number.isFinite(raw)) return "";
    const timestamp = raw > 0 && raw < 1e12 ? raw * 1000 : raw;
    const t = timestamp - Date.now();
    if (t <= 0) return "已重置";
    const r = Math.floor(t / 36e5),
        s = Math.floor(t % 36e5 / 6e4);
    return r >= 24 ? `${Math.floor(r/24)}天${r%24}时后重置` : r > 0 ? `${r}时${s}分后重置` : `${s}分钟后重置`
}

export function accountUsagePercent(e?: AccountWindow | null) {
    return !e || e.utilization === null || e.utilization === void 0 ? 0 : Math.min(100, Math.max(0, e.utilization))
}

export function accountFableAccess(e?: AccountStats | null, t?: AccountSubscription | null) {
    if (e != null && e.fable5_cooldown) {
        const r = Math.max(1, Math.ceil((e.fable5_cooldown_remaining_seconds ?? 0) / 60));
        return `${/credits/i.test(e.fable5_cooldown_reason??"")?"需 Usage credits":"冷却中"} · ${r} 分钟`
    }
    return (t == null ? void 0 : t.fable_access) === "credits_required" ? t!.extra_usage_enabled === !1 ? "需 Usage credits · 未启用" : "需 Usage credits" : (t == null ? void 0 : t.fable_access) === "unknown" ? "权限待确认" : null
}

export function accountFableWindowLabel(e?: AccountWindow | null) {
    return e ? e.is_active ? "独立周额度" : e.is_active === !1 ? "当前未限额" : "额度状态未知" : "无数据"
}

export const accountModelMoney = accountCompactMoney;

export function accountModelGeneratedAt(e?: string | number | null) {
    return e ? `统计更新于 ${new Date(e).toLocaleString()}` : "统计暂不可用"
}

export function accountCostRequestLabel(e: unknown, t: unknown) {
    const r = accountFiniteNumber(e),
        s = typeof t == "number" && Number.isFinite(t) ? Math.max(0, Math.floor(t)) : 0;
    return r === null ? "—" : `${accountCompactMoney(r)} / ${s.toLocaleString()}次`
}

export function accountAvatarColor(e?: string | null) {
    switch (e) {
        case "max":
            return "var(--accent)";
        case "team":
            return "var(--ok)";
        case "enterprise":
            return "var(--ink)";
        case "pro":
        default:
            return "var(--info)"
    }
}

export function accountUsageColor(e: number, t: string) {
    return e >= 90 ? "var(--err)" : e >= 70 ? "var(--warn)" : t
}

export const accountWindowColors = {
    five_hour: "var(--info)",
    seven_day: "var(--ink)",
    fable: "var(--chart-fable)",
    sonnet: "var(--ok)"
};

export const accountProviderArtwork: Record<string, ProviderArtwork> = {
    openai: {
        label: "Codex",
        logoColor: "#2563eb",
        cornerColor: "#111111",
        fillRule: "evenodd",
        path: "M8.086.457a6.105 6.105 0 013.046-.415c1.333.153 2.521.72 3.564 1.7a.117.117 0 00.107.029c1.408-.346 2.762-.224 4.061.366l.063.03.154.076c1.357.703 2.33 1.77 2.918 3.198.278.679.418 1.388.421 2.126a5.655 5.655 0 01-.18 1.631.167.167 0 00.04.155 5.982 5.982 0 011.578 2.891c.385 1.901-.01 3.615-1.183 5.14l-.182.22a6.063 6.063 0 01-2.934 1.851.162.162 0 00-.108.102c-.255.736-.511 1.364-.987 1.992-1.199 1.582-2.962 2.462-4.948 2.451-1.583-.008-2.986-.587-4.21-1.736a.145.145 0 00-.14-.032c-.518.167-1.04.191-1.604.185a5.924 5.924 0 01-2.595-.622 6.058 6.058 0 01-2.146-1.781c-.203-.269-.404-.522-.551-.821a7.74 7.74 0 01-.495-1.283 6.11 6.11 0 01-.017-3.064.166.166 0 00.008-.074.115.115 0 00-.037-.064 5.958 5.958 0 01-1.38-2.202 5.196 5.196 0 01-.333-1.589 6.915 6.915 0 01.188-2.132c.45-1.484 1.309-2.648 2.577-3.493.282-.188.55-.334.802-.438.286-.12.573-.22.861-.304a.129.129 0 00.087-.087A6.016 6.016 0 015.635 2.31C6.315 1.464 7.132.846 8.086.457zm-.804 7.85a.848.848 0 00-1.473.842l1.694 2.965-1.688 2.848a.849.849 0 001.46.864l1.94-3.272a.849.849 0 00.007-.854l-1.94-3.393zm5.446 6.24a.849.849 0 000 1.695h4.848a.849.849 0 000-1.696h-4.848z"
    },
    anthropic: {
        label: "Claude",
        logoColor: "#d97757",
        cornerColor: "#d94b3d",
        fillRule: "nonzero",
        path: "M4.709 15.955l4.72-2.647.08-.23-.08-.128H9.2l-.79-.048-2.698-.073-2.339-.097-2.266-.122-.571-.121L0 11.784l.055-.352.48-.321.686.06 1.52.103 2.278.158 1.652.097 2.449.255h.389l.055-.157-.134-.098-.103-.097-2.358-1.596-2.552-1.688-1.336-.972-.724-.491-.364-.462-.158-1.008.656-.722.881.06.225.061.893.686 1.908 1.476 2.491 1.833.365.304.145-.103.019-.073-.164-.274-1.355-2.446-1.446-2.49-.644-1.032-.17-.619a2.97 2.97 0 01-.104-.729L6.283.134 6.696 0l.996.134.42.364.62 1.414 1.002 2.229 1.555 3.03.456.898.243.832.091.255h.158V9.01l.128-1.706.237-2.095.23-2.695.08-.76.376-.91.747-.492.584.28.48.685-.067.444-.286 1.851-.559 2.903-.364 1.942h.212l.243-.242.985-1.306 1.652-2.064.73-.82.85-.904.547-.431h1.033l.76 1.129-.34 1.166-1.064 1.347-.881 1.142-1.264 1.7-.79 1.36.073.11.188-.02 2.856-.606 1.543-.28 1.841-.315.833.388.091.395-.328.807-1.969.486-2.309.462-3.439.813-.042.03.049.061 1.549.146.662.036h1.622l3.02.225.79.522.474.638-.079.485-1.215.62-1.64-.389-3.829-.91-1.312-.329h-.182v.11l1.093 1.068 2.006 1.81 2.509 2.33.127.578-.322.455-.34-.049-2.205-1.657-.851-.747-1.926-1.62h-.128v.17l.444.649 2.345 3.521.122 1.08-.17.353-.608.213-.668-.122-1.374-1.925-1.415-2.167-1.143-1.943-.14.08-.674 7.254-.316.37-.729.28-.607-.461-.322-.747.322-1.476.389-1.924.315-1.53.286-1.9.17-.632-.012-.042-.14.018-1.434 1.967-2.18 2.945-1.726 1.845-.414.164-.717-.37.067-.662.401-.589 2.388-3.036 1.44-1.882.93-1.086-.006-.158h-.055L4.132 18.56l-1.13.146-.487-.456.061-.746.231-.243 1.908-1.312-.006.006z"
    }
};

export const dockerArtworkColor = "#2496ED",
    dockerArtworkPath = "M13.983 11.078h2.119a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.119a.185.185 0 00-.185.185v1.888c0 .102.083.185.185.185m-2.954-5.43h2.118a.186.186 0 00.186-.186V3.574a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m0 2.716h2.118a.187.187 0 00.186-.186V6.29a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.887c0 .102.082.185.185.186m-2.93 0h2.12a.186.186 0 00.184-.186V6.29a.185.185 0 00-.185-.185H8.1a.185.185 0 00-.185.185v1.887c0 .102.083.185.185.186m-2.964 0h2.119a.186.186 0 00.185-.186V6.29a.185.185 0 00-.185-.185H5.136a.186.186 0 00-.186.185v1.887c0 .102.084.185.186.186m5.893 2.715h2.118a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m-2.93 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.083.185.185.185m-2.964 0h2.119a.185.185 0 00.185-.185V9.006a.185.185 0 00-.185-.186h-2.119a.186.186 0 00-.186.185v1.888c0 .102.084.185.186.185m-2.92 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.082.185.185.185M23.763 9.89c-.065-.051-.672-.51-1.954-.51-.338.001-.676.03-1.01.087-.248-1.7-1.653-2.53-1.716-2.566l-.344-.199-.226.327c-.284.438-.49.922-.612 1.43-.23.97-.09 1.882.403 2.661-.595.332-1.55.413-1.744.42H.751a.751.751 0 00-.75.748 11.376 11.376 0 00.692 4.062c.545 1.428 1.355 2.48 2.41 3.124 1.18.723 3.1 1.137 5.275 1.137.983.003 1.963-.086 2.93-.266a12.248 12.248 0 003.823-1.389c.98-.567 1.86-1.288 2.61-2.136 1.252-1.418 1.998-2.997 2.553-4.4h.221c1.372 0 2.215-.549 2.68-1.009.309-.293.55-.65.707-1.046l.098-.288z";
