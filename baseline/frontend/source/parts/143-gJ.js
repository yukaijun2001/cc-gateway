function gJ({
    top: e
}) {
    return n.jsxs("div", {
        className: "grid md:grid-cols-2 gap-4",
        children: [n.jsx(jv, {
            title: "Top 用户",
            rows: e.users ?? [],
            emptyLabel: "无用户数据"
        }), n.jsx(jv, {
            title: "Top 模型",
            rows: e.models ?? [],
            emptyLabel: "无模型数据"
        }), n.jsx(jv, {
            title: "Top 客户端",
            rows: e.clients ?? [],
            emptyLabel: "无客户端数据"
        }), n.jsx(jv, {
            title: "Top 拦截原因",
            rows: e.blocks ?? [],
            emptyLabel: "没有被拦截的请求"
        })]
    })
}
const vJ = [{
        value: "time",
        label: "时间"
    }, {
        value: "group",
        label: "账号组"
    }, {
        value: "account",
        label: "OAuth 账号"
    }, {
        value: "user",
        label: "用户"
    }, {
        value: "model",
        label: "模型"
    }],
    BJ = [{
        value: "day",
        label: "按天"
    }, {
        value: "hour",
        label: "按小时"
    }];

function _J() {
    const e = Or(t => t.user);
    return n.jsx(yJ, {}, `${e==null?void 0:e.id}:${e==null?void 0:e.role}:${e==null?void 0:e.vendor_role}`)
}

