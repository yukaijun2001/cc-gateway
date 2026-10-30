function Cte(e) {
    const t = (o, u, d) => {
            if (!/^\d+$/.test(o.trim())) return !1;
            const h = Number(o);
            return Number.isSafeInteger(h) && h >= u && h <= d
        },
        r = e.name.trim(),
        s = e.min_available_accounts.trim(),
        i = e.min_rpm.trim(),
        a = e.request_concurrency.trim();
    return !r || r.length > 80 || !s && !i && !a || !t(e.check_interval_seconds, 10, 86400) || s && !t(s, 0, Number.MAX_SAFE_INTEGER) || i && !t(i, 0, Number.MAX_SAFE_INTEGER) || a && !t(a, 0, Number.MAX_SAFE_INTEGER) || !t(e.batch_size, 1, 500) ? !1 : e.proxy_mode !== "manual" || e.manual_proxy_id.length > 0
}

