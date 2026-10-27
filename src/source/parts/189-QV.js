function QV(e, t, r) {
    const s = `${e}:${t}:${r}`,
        i = ru.get(s);
    if (i) return ru.delete(s), ru.set(s, i), i;
    const a = c4(`${Du(e)}/logs/blobs/${r}?session=${encodeURIComponent(t)}`, {
        headers: {
            Accept: "text/plain"
        }
    });
    for (a.catch(() => ru.delete(s)), ru.set(s, a); ru.size > XV;) {
        const o = ru.keys().next().value;
        if (o === void 0) break;
        ru.delete(o)
    }
    return a
}
const ZV = new Set(["resBody", "resBodyB64"]);

function h3(e, t) {
    if (t && ZV.has(t)) return e;
    try {
        return JSON.stringify(JSON.parse(e), null, 2)
    } catch {
        return e
    }
}
const eY = {
        key: "level",
        kind: "select",
        placeholder: "级别",
        options: [{
            value: "",
            label: "全部级别"
        }, {
            value: "debug",
            label: "debug 起"
        }, {
            value: "info",
            label: "info 起"
        }, {
            value: "warn",
            label: "warn 起"
        }, {
            value: "error",
            label: "只看 error"
        }]
    },
    tY = {
        key: "level",
        kind: "select",
        placeholder: "级别",
        options: [{
            value: "",
            label: "全部级别"
        }, {
            value: "verbose",
            label: "verbose 起"
        }, {
            value: "debug",
            label: "debug 起"
        }, {
            value: "info",
            label: "info 起"
        }, {
            value: "warn",
            label: "warn 起"
        }, {
            value: "error",
            label: "只看 error"
        }]
    },
    mj = [{
        key: "qm",
        label: "queryModel",
        blurb: "复用 CC 请求管线跑的每次模型调用：入参（system/tools/options）与返回",
        path: "logs",
        filters: [{
            key: "status",
            kind: "text",
            placeholder: "筛状态 (ok/error…)"
        }],
        empty: "暂无调用日志"
    }, {
        key: "wire",
        label: "wire 报文",
        blurb: "claude 进程出站打给 api.anthropic.com / OTLP 的真实报文（补丁的 fetch hook 抓的）",
        path: "wire",
        filters: [{
            key: "q",
            kind: "text",
            placeholder: "筛 URL…"
        }],
        empty: "暂无 wire 报文（需在会话里发过消息）"
    }, {
        key: "srv",
        label: "logs",
        blurb: "server 自己的分级日志：DB、闸门、管线、路由出的每个错都落在这里",
        path: "srvlogs",
        filters: [eY, {
            key: "q",
            kind: "text",
            placeholder: "筛 msg / scope…"
        }],
        empty: "暂无日志"
    }, {
        key: "http",
        label: "HTTP 往返",
        blurb: "打进容器 server.js 的 /v1/messages：请求与响应的 header+body，合成一条",
        path: "httplogs",
        filters: [{
            key: "mode",
            kind: "select",
            placeholder: "驱动",
            options: [{
                value: "",
                label: "全部驱动"
            }, {
                value: "loop",
                label: "loop"
            }, {
                value: "direct",
                label: "direct"
            }]
        }, {
            key: "status",
            kind: "text",
            placeholder: "筛状态码"
        }],
        empty: "暂无 HTTP 往返（打一次 /v1/messages 就有了）"
    }, {
        key: "cc",
        label: "内部日志",
        blurb: "CC 内部的调试日志（logForDebugging 镜像）：补丁插在 CC 自己的 --debug 门控之前，故不开 --debug 也抓全量",
        path: "cclogs",
        filters: [tY, {
            key: "q",
            kind: "text",
            placeholder: "筛消息…"
        }],
        empty: "暂无内部日志（需用打了内部日志 hook 的二进制起进程）"
    }];

function Km(e) {
    return mj.find(t => t.key === e) ?? mj[0]
}

function rY(e) {
    return !!e && typeof e == "object" && typeof e.$ref == "string"
}

function Mp(e) {
    return "id" in e ? e.id : e._wid
}
const y0 = 1e3,
    nY = 3e3;

