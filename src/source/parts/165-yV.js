function yV(e) {
    const t = {
        group_ids: e.groupIds,
        policy_template_id: e.policyTemplateId || void 0
    };
    return e.policyVisible ? {
        max_rpm: e.policy.max_rpm,
        max_tpm: e.policy.max_tpm,
        max_concurrent: e.policy.max_concurrent,
        max_sessions: e.maxSessions,
        ...t
    } : t
}

