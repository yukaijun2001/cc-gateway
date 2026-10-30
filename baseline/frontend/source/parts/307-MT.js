function MT(e) {
    const t = [{
        label: "状态",
        value: df(e.status)
    }, {
        label: "规则",
        value: e.task_name ?? "未关联规则"
    }, {
        label: "绑定",
        value: Up(e)
    }, {
        label: "尝试次数",
        value: String(e.attempt_count)
    }, {
        label: "创建时间",
        value: Ml(e.created_at)
    }, {
        label: "更新时间",
        value: Ml(e.updated_at)
    }, {
        label: "队列 ID",
        value: e.id
    }];
    return e.last_error && t.push({
        label: "最近错误",
        value: e.last_error,
        tone: "error"
    }), t
}

function bte(e) {
    return e.metadata.simulated === !0
}

function aS(e) {
    return bte(e) && e.outcome === "success" ? "模拟成功" : e.outcome === "failed" ? "失败" : e.outcome === "success" ? "成功" : "信息"
}

