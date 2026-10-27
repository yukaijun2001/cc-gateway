function VZ(e) {
    switch (e.status) {
        case "queued":
            return {
                label: "排队中", tone: "info"
            };
        case "running":
            return {
                label: "测试中", tone: "info"
            };
        case "cancelling":
            return {
                label: "正在停止", tone: "warn"
            };
        case "cancelled":
            return {
                label: "已停止", tone: "mute"
            };
        case "failed":
            return {
                label: "已中断", tone: "err"
            };
        default:
            return {
                label: "已完成", tone: "ok"
            }
    }
}

