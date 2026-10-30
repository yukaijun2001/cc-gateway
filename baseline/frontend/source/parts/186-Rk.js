function Rk(e) {
    switch (e) {
        case "imported":
            return {
                label: "导入", tone: "ok"
            };
        case "manual":
            return {
                label: "手动", tone: "info"
            };
        case "cloned":
            return {
                label: "克隆", tone: "accent"
            };
        default:
            return {
                label: String(e), tone: "info"
            }
    }
}

