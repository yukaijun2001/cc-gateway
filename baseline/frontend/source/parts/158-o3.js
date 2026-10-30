function o3(e, t) {
    var r, s, i, a, o, u, d, h, m, x, g, B;
    switch (t) {
        case "name":
            return e.name.toLowerCase();
        case "status":
            return e.status;
        case "rpm":
            return ((r = e.stats) == null ? void 0 : r.rpm) ?? 0;
        case "concurrent":
            return ((s = e.stats) == null ? void 0 : s.concurrent) ?? 0;
        case "today_cost":
            return ((i = e.stats) == null ? void 0 : i.daily_cost) ?? 0;
        case "req_24h":
            return e.req_24h ?? 0;
        case "success":
            return mV(e);
        case "limited_24h":
            return e.limited_24h ?? 0;
        case "slots":
            return ((o = (a = e.stats) == null ? void 0 : a.session_slots) == null ? void 0 : o.used) ?? ((u = e.stats) == null ? void 0 : u.active_sessions) ?? 0;
        case "five_hour_reset":
            return Dd((m = (h = (d = e.stats) == null ? void 0 : d.claude_utilization) == null ? void 0 : h.five_hour) == null ? void 0 : m.resets_at);
        case "seven_day_reset":
            return Dd((B = (g = (x = e.stats) == null ? void 0 : x.claude_utilization) == null ? void 0 : g.seven_day) == null ? void 0 : B.resets_at);
        case "fable5_reset":
            return G4(e);
        case "created_at":
            return l3(e.created_at);
        case "last_used":
            return l3(e.last_used_at)
    }
}

