function Rae({
    type: e,
    reducerName: t
}, r, s, i) {
    if (!i) throw new Error(Fa(18));
    const {
        payloadCreator: a,
        fulfilled: o,
        pending: u,
        rejected: d,
        settled: h,
        options: m
    } = r, x = i(e, a, m);
    s.exposeAction(t, x), o && s.addCase(x.fulfilled, o), u && s.addCase(x.pending, u), d && s.addCase(x.rejected, d), h && s.addMatcher(x.settled, h), s.exposeCaseReducer(t, {
        fulfilled: o || aB,
        pending: u || aB,
        rejected: d || aB,
        settled: h || aB
    })
}

function aB() {}
var Iae = "task",
    H$ = "listener",
    U$ = "completed",
    gN = "cancelled",
    Fae = `task-${gN}`,
    $ae = `task-${U$}`,
    DS = `${H$}-${gN}`,
    Hae = `${H$}-${U$}`,
    My = class {
        constructor(e) {
            Ye(this, "name", "TaskAbortError");
            Ye(this, "message");
            this.code = e, this.message = `${Iae} ${gN} (reason: ${e})`
        }
    },
    vN = (e, t) => {
        if (typeof e != "function") throw new TypeError(Fa(32))
    },
    b_ = () => {},
    z$ = (e, t = b_) => (e.catch(t), e),
    G$ = (e, t) => (e.addEventListener("abort", t, {
        once: !0
    }), () => e.removeEventListener("abort", t)),
    jd = e => {
        if (e.aborted) throw new My(e.reason)
    };

