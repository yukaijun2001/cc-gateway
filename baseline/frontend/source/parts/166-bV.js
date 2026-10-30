function bV(e) {
    const t = {
        outbound_proxy_id: e.outboundProxyId || null
    };
    return e.policyVisible ? {
        max_rpm: e.policy.max_rpm,
        max_tpm: e.policy.max_tpm,
        max_concurrent: e.policy.max_concurrent,
        max_sessions: e.policy.max_sessions,
        ...t
    } : t
}

function CV(e, t) {
    return e && t.policy ? t.policy : null
}

