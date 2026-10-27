function BV(e) {
    if (e.some(r => !r)) return null;
    const t = {
        today: {
            opus: 0,
            fable: 0
        },
        five_hour: {
            opus: 0,
            fable: 0
        },
        seven_day: {
            opus: 0,
            fable: 0
        },
        thirty_day: {
            opus: 0,
            fable: 0
        }
    };
    for (const r of e)
        for (const s of ["today", "five_hour", "seven_day", "thirty_day"])
            for (const i of ["opus", "fable"]) t[s][i] += r[s][i];
    return t
}

function K4(e) {
    return e ? `统计更新于 ${new Date(e).toLocaleString()}` : "统计暂不可用"
}

