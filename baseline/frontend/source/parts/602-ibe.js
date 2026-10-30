function ibe(e, t) {
    var h;
    const r = [];
    if (!e) return r;
    const s = gB(t, "oom");
    s > 0 ? r.push({
        key: "oom",
        tone: "err",
        text: `窗口内发生 ${s} 次 OOM kill —— 有进程被内核杀掉`
    }) : (((h = e.vm) == null ? void 0 : h.oomKillTotal) ?? 0) > 0 && r.push({
        key: "oom-total",
        tone: "warn",
        text: `开机以来累计 ${e.vm.oomKillTotal} 次 OOM kill（当前窗口内没有新增）`
    }), gB(t, "tcpOverflow") > 0 && r.push({
        key: "overflow",
        tone: "err",
        text: "accept 队列有溢出/丢弃 —— 新连接被内核直接丢掉，用户侧表现为连接超时"
    });
    const i = Dp(t, "cpuSteal");
    i >= 5 && r.push({
        key: "steal",
        tone: "warn",
        text: `CPU steal 峰值 ${i.toFixed(1)}% —— 宿主被同物理机的邻居抢占，本机使用率不涨也会变慢`
    });
    const a = Dp(t, "psiIo");
    a >= 20 && r.push({
        key: "psi-io",
        tone: "warn",
        text: `IO 压力峰值 ${a.toFixed(0)}% —— 有任务在等磁盘`
    });
    const o = Dp(t, "psiMem");
    o >= 10 && r.push({
        key: "psi-mem",
        tone: "warn",
        text: `内存压力峰值 ${o.toFixed(0)}% —— 内核在回收内存上花了可观时间`
    });
    const u = Dp(t, "swapOut");
    u >= 100 && r.push({
        key: "swapout",
        tone: "warn",
        text: `换出峰值 ${ga(u)} 页/秒 —— 内存不足，正在往 swap 写`
    }), gB(t, "netErr") + gB(t, "netDrop") > 0 && r.push({
        key: "neterr",
        tone: "warn",
        text: "网卡有 errs/drop 计数增长 —— 存在丢包"
    });
    const d = Dp(t, "procBlock");
    return d >= 5 && r.push({
        key: "blocked",
        tone: "warn",
        text: `D 状态进程峰值 ${d} —— 大量进程卡在不可中断的 IO 上`
    }), r
}
const wI = [{
        value: "1",
        label: "1秒"
    }, {
        value: "3",
        label: "3秒"
    }, {
        value: "5",
        label: "5秒"
    }, {
        value: "10",
        label: "10秒"
    }],
    jI = [{
        value: "overview",
        label: "概览"
    }, {
        value: "cpu",
        label: "CPU"
    }, {
        value: "memory",
        label: "内存"
    }, {
        value: "disk",
        label: "磁盘"
    }, {
        value: "network",
        label: "网络 / TCP"
    }, {
        value: "containers",
        label: "容器"
    }],
    abe = "3",
    SI = "cc.hostMonitor.refresh",
    kI = "cc.hostMonitor.tab",
    NI = [{
        value: "10m",
        label: "10分钟"
    }, {
        value: "30m",
        label: "30分钟"
    }, {
        value: "2h",
        label: "2小时"
    }],
    lbe = {
        "10m": 600 * 1e3,
        "30m": 1800 * 1e3,
        "2h": 7200 * 1e3
    },
    obe = "10m",
    EI = "cc.hostMonitor.window";

function zw(e, t, r) {
    const s = window.localStorage.getItem(e);
    return t.some(i => i.value === s) ? s : r
}

