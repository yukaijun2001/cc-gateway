function J4(e, t, r) {
    if (t > 0) {
        const s = e / t;
        return {
            text: `${e}/${t}`,
            tone: s >= 1 ? "err" : s >= .8 ? "warn" : "ok"
        }
    }
    return r ? null : {
        text: String(e),
        tone: "mute"
    }
}

function wV(e) {
    return e === "api_key" ? {
        authKind: "api_key",
        inferenceBackend: "native"
    } : {
        authKind: "oauth",
        inferenceBackend: e === "oauth_docker" ? "docker" : "native"
    }
}

function Gi(e) {
    return e === "docker" ? "docker" : "native"
}

function Cd(e) {
    return Gi(e) === "docker" ? "Docker" : "Native"
}

function Qp(e) {
    const t = typeof e == "number" ? e : Number(e);
    return Number.isFinite(t) ? Math.min(99, Math.max(1, Math.floor(t))) : 1
}

function jV(e) {
    return new Set(e.map(t => Gi(t.inference_backend))).size > 1
}
const Qr = {
        account_type: "max",
        weight: 10,
        max_rpm: 60,
        max_tpm: 8e6,
        max_concurrent: 5,
        max_sessions: 10,
        session_ttl_seconds: 3600,
        cooldown_seconds: 60,
        max_retries: 2,
        max_daily_req: 0,
        max_daily_tok: 0,
        max_daily_cost: 0
    },
    SV = ["pro", "max", "team", "enterprise"];

