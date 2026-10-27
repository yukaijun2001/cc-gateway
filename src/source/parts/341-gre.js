function gre(e, t, r) {
    const s = new URLSearchParams;
    s.set("mode", "cursor"), s.set("limit", String(t)), r && (s.set("cursor_at", r.createdAt), s.set("cursor_id", r.id));
    const i = e.search.trim(),
        a = hre(i),
        o = xre(i);
    if (a ? s.set("created_at", a) : i && s.set("search", i), e.user_email.trim() && s.set("user_email", e.user_email.trim()), e.client_name.trim() && s.set("client_name", e.client_name.trim()), e.oauth_account_name.trim() && s.set("oauth_account_name", e.oauth_account_name.trim()), e.group_id && s.set("group_id", e.group_id), e.model.trim() && s.set("model", e.model.trim()), e.status !== "all" && s.set("status", e.status), e.block_source && s.set("block_source", e.block_source), e.streaming && s.set("streaming", e.streaming), e.block_reason.length > 0 && s.set("block_reason", e.block_reason.join(",")), !a && !o) {
        const u = eP(e.since);
        u && s.set("since", u);
        const d = eP(e.until);
        d && s.set("until", d)
    }
    return s.toString()
}

