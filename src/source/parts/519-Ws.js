function Ws(e, t, r, s) {
    function i(a) {
        return e(a = arguments.length === 0 ? new Date : new Date(+a)), a
    }
    return i.floor = a => (e(a = new Date(+a)), a), i.ceil = a => (e(a = new Date(a - 1)), t(a, 1), e(a), a), i.round = a => {
        const o = i(a),
            u = i.ceil(a);
        return a - o < u - a ? o : u
    }, i.offset = (a, o) => (t(a = new Date(+a), o == null ? 1 : Math.floor(o)), a), i.range = (a, o, u) => {
        const d = [];
        if (a = i.ceil(a), u = u == null ? 1 : Math.floor(u), !(a < o) || !(u > 0)) return d;
        let h;
        do d.push(h = new Date(+a)), t(a, u), e(a); while (h < a && a < o);
        return d
    }, i.filter = a => Ws(o => {
        if (o >= o)
            for (; e(o), !a(o);) o.setTime(o - 1)
    }, (o, u) => {
        if (o >= o)
            if (u < 0)
                for (; ++u <= 0;)
                    for (; t(o, -1), !a(o););
            else
                for (; --u >= 0;)
                    for (; t(o, 1), !a(o););
    }), r && (i.count = (a, o) => (kw.setTime(+a), Nw.setTime(+o), e(kw), e(Nw), Math.floor(r(kw, Nw))), i.every = a => (a = Math.floor(a), !isFinite(a) || !(a > 0) ? null : a > 1 ? i.filter(s ? o => s(o) % a === 0 : o => i.count(0, o) % a === 0) : i)), i
}
const z_ = Ws(() => {}, (e, t) => {
    e.setTime(+e + t)
}, (e, t) => t - e);
z_.every = e => (e = Math.floor(e), !isFinite(e) || !(e > 0) ? null : e > 1 ? Ws(t => {
    t.setTime(Math.floor(t / e) * e)
}, (t, r) => {
    t.setTime(+t + r * e)
}, (t, r) => (r - t) / e) : z_);
z_.range;
const nc = 1e3,
    vl = nc * 60,
    sc = vl * 60,
    dc = sc * 24,
    VN = dc * 7,
    VR = dc * 30,
    Ew = dc * 365,
    vd = Ws(e => {
        e.setTime(e - e.getMilliseconds())
    }, (e, t) => {
        e.setTime(+e + t * nc)
    }, (e, t) => (t - e) / nc, e => e.getUTCSeconds());
vd.range;
const YN = Ws(e => {
    e.setTime(e - e.getMilliseconds() - e.getSeconds() * nc)
}, (e, t) => {
    e.setTime(+e + t * vl)
}, (e, t) => (t - e) / vl, e => e.getMinutes());
YN.range;
const XN = Ws(e => {
    e.setUTCSeconds(0, 0)
}, (e, t) => {
    e.setTime(+e + t * vl)
}, (e, t) => (t - e) / vl, e => e.getUTCMinutes());
XN.range;
const QN = Ws(e => {
    e.setTime(e - e.getMilliseconds() - e.getSeconds() * nc - e.getMinutes() * vl)
}, (e, t) => {
    e.setTime(+e + t * sc)
}, (e, t) => (t - e) / sc, e => e.getHours());
QN.range;
const ZN = Ws(e => {
    e.setUTCMinutes(0, 0, 0)
}, (e, t) => {
    e.setTime(+e + t * sc)
}, (e, t) => (t - e) / sc, e => e.getUTCHours());
ZN.range;
const ig = Ws(e => e.setHours(0, 0, 0, 0), (e, t) => e.setDate(e.getDate() + t), (e, t) => (t - e - (t.getTimezoneOffset() - e.getTimezoneOffset()) * vl) / dc, e => e.getDate() - 1);
ig.range;
const eb = Ws(e => {
    e.setUTCHours(0, 0, 0, 0)
}, (e, t) => {
    e.setUTCDate(e.getUTCDate() + t)
}, (e, t) => (t - e) / dc, e => e.getUTCDate() - 1);
eb.range;
const xH = Ws(e => {
    e.setUTCHours(0, 0, 0, 0)
}, (e, t) => {
    e.setUTCDate(e.getUTCDate() + t)
}, (e, t) => (t - e) / dc, e => Math.floor(e / dc));
xH.range;

function qd(e) {
    return Ws(t => {
        t.setDate(t.getDate() - (t.getDay() + 7 - e) % 7), t.setHours(0, 0, 0, 0)
    }, (t, r) => {
        t.setDate(t.getDate() + r * 7)
    }, (t, r) => (r - t - (r.getTimezoneOffset() - t.getTimezoneOffset()) * vl) / VN)
}
const tb = qd(0),
    G_ = qd(1),
    Cde = qd(2),
    wde = qd(3),
    jf = qd(4),
    jde = qd(5),
    Sde = qd(6);
tb.range;
G_.range;
Cde.range;
wde.range;
jf.range;
jde.range;
Sde.range;

function Kd(e) {
    return Ws(t => {
        t.setUTCDate(t.getUTCDate() - (t.getUTCDay() + 7 - e) % 7), t.setUTCHours(0, 0, 0, 0)
    }, (t, r) => {
        t.setUTCDate(t.getUTCDate() + r * 7)
    }, (t, r) => (r - t) / VN)
}
const rb = Kd(0),
    q_ = Kd(1),
    kde = Kd(2),
    Nde = Kd(3),
    Sf = Kd(4),
    Ede = Kd(5),
    Dde = Kd(6);
rb.range;
q_.range;
kde.range;
Nde.range;
Sf.range;
Ede.range;
Dde.range;
const eE = Ws(e => {
    e.setDate(1), e.setHours(0, 0, 0, 0)
}, (e, t) => {
    e.setMonth(e.getMonth() + t)
}, (e, t) => t.getMonth() - e.getMonth() + (t.getFullYear() - e.getFullYear()) * 12, e => e.getMonth());
eE.range;
const tE = Ws(e => {
    e.setUTCDate(1), e.setUTCHours(0, 0, 0, 0)
}, (e, t) => {
    e.setUTCMonth(e.getUTCMonth() + t)
}, (e, t) => t.getUTCMonth() - e.getUTCMonth() + (t.getUTCFullYear() - e.getUTCFullYear()) * 12, e => e.getUTCMonth());
tE.range;
const hc = Ws(e => {
    e.setMonth(0, 1), e.setHours(0, 0, 0, 0)
}, (e, t) => {
    e.setFullYear(e.getFullYear() + t)
}, (e, t) => t.getFullYear() - e.getFullYear(), e => e.getFullYear());
hc.every = e => !isFinite(e = Math.floor(e)) || !(e > 0) ? null : Ws(t => {
    t.setFullYear(Math.floor(t.getFullYear() / e) * e), t.setMonth(0, 1), t.setHours(0, 0, 0, 0)
}, (t, r) => {
    t.setFullYear(t.getFullYear() + r * e)
});
hc.range;
const fc = Ws(e => {
    e.setUTCMonth(0, 1), e.setUTCHours(0, 0, 0, 0)
}, (e, t) => {
    e.setUTCFullYear(e.getUTCFullYear() + t)
}, (e, t) => t.getUTCFullYear() - e.getUTCFullYear(), e => e.getUTCFullYear());
fc.every = e => !isFinite(e = Math.floor(e)) || !(e > 0) ? null : Ws(t => {
    t.setUTCFullYear(Math.floor(t.getUTCFullYear() / e) * e), t.setUTCMonth(0, 1), t.setUTCHours(0, 0, 0, 0)
}, (t, r) => {
    t.setUTCFullYear(t.getUTCFullYear() + r * e)
});
fc.range;

