import type {Campaign,CampaignDraft} from './campaign-types.ts';
export function JT(e?: string | null) {
    if (!e) return "";
    const t = new Date(e);
    if (Number.isNaN(t.getTime())) return "";
    const r = t.getFullYear(),
        s = String(t.getMonth() + 1).padStart(2, "0"),
        i = String(t.getDate()).padStart(2, "0");
    return `${r}-${s}-${i}`
}
export function J0(e?: string | null) {
    if (!e) return "—";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? "—" : t.toLocaleDateString("zh-CN")
}
export function VT(e: string) {
    switch (e) {
        case "active":
            return "ok";
        case "paused":
            return "warn";
        case "ended":
            return "mute";
        default:
            return "mute"
    }
}
export function YT(): CampaignDraft {
    return {
        name: "",
        type: "invite",
        status: "active",
        start_at: "",
        end_at: "",
        max_uses: 100,
        invite_required: !0,
        code_prefix: "",
        codes_per_user: 5,
        bind_window: "5 days",
        inviter_rewards_text: "",
        invitee_rewards_text: ""
    }
}
export function ere(e: Campaign): CampaignDraft {
    return {
        name: e.name,
        type: e.type ?? "invite",
        status: e.status ?? "active",
        start_at: JT(e.start_at),
        end_at: JT(e.end_at),
        max_uses: e.max_uses ?? 0,
        invite_required: e.invite_required,
        code_prefix: e.code_prefix ?? "",
        codes_per_user: e.codes_per_user,
        bind_window: e.bind_window ?? "5 days",
        inviter_rewards_text: e.inviter_rewards ? JSON.stringify(e.inviter_rewards, null, 2) : "",
        invitee_rewards_text: e.invitee_rewards ? JSON.stringify(e.invitee_rewards, null, 2) : ""
    }
}
