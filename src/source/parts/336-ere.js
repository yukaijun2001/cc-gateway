function ere(e) {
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

