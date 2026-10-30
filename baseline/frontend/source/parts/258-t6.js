function t6(e, t) {
    return e === "openai" ? [{
        value: "new",
        label: "新登录"
    }] : [{
        value: "new",
        label: "新登录"
    }, ...t === "native" ? [{
        value: "setup_token",
        label: "自动 OAT"
    }, {
        value: "access_token",
        label: "手动 OAT"
    }, {
        value: "si_token",
        label: "SI 会话 Token"
    }] : [], {
        value: "import",
        label: "导入 RT / AT"
    }, {
        value: "session_key",
        label: "导入 SK"
    }, ...t === "native" ? [{
        value: "session_key_si",
        label: "SK → SI"
    }] : []]
}
const cT = {
    new: "浏览器 OAuth",
    setup_token: "浏览器长期 Token",
    import: "RT / AT",
    access_token: "手动 OAT",
    session_key: "SK",
    si_token: "SI Token",
    session_key_si: "SK → SI"
};

