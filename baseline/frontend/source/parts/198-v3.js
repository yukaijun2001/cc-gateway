var v3 = class _j extends Error {
        constructor(t) {
            super(t), this.name = "CodeExpectedError"
        }
        static fromError(t) {
            if (t instanceof _j) return t;
            let r = new _j;
            return r.message = t.message, r.stack = t.stack, r
        }
        static isErrorNoTelemetry(t) {
            return t.name === "CodeExpectedError"
        }
    },
    yj = class mF extends Error {
        constructor(t) {
            super(t || "An unexpected bug occurred."), Object.setPrototypeOf(this, mF.prototype)
        }
    };

function Oa(e, t = 0) {
    return e[e.length - (1 + t)]
}
var AY;
(e => {
    function t(a) {
        return a < 0
    }
    e.isLessThan = t;

    function r(a) {
        return a <= 0
    }
    e.isLessThanOrEqual = r;

    function s(a) {
        return a > 0
    }
    e.isGreaterThan = s;

    function i(a) {
        return a === 0
    }
    e.isNeitherLessOrGreaterThan = i, e.greaterThan = 1, e.lessThan = -1, e.neitherLessOrGreaterThan = 0
})(AY || (AY = {}));

function TY(e, t) {
    let r = this,
        s = !1,
        i;
    return function() {
        return s || (s = !0, t || (i = e.apply(r, arguments))), i
    }
}
var pF;
(e => {
    function t(O) {
        return O && typeof O == "object" && typeof O[Symbol.iterator] == "function"
    }
    e.is = t;
    let r = Object.freeze([]);

    function s() {
        return r
    }
    e.empty = s;

    function* i(O) {
        yield O
    }
    e.single = i;

    function a(O) {
        return t(O) ? O : i(O)
    }
    e.wrap = a;

    function o(O) {
        return O || r
    }
    e.from = o;

    function* u(O) {
        for (let N = O.length - 1; N >= 0; N--) yield O[N]
    }
    e.reverse = u;

    function d(O) {
        return !O || O[Symbol.iterator]().next().done === !0
    }
    e.isEmpty = d;

    function h(O) {
        return O[Symbol.iterator]().next().value
    }
    e.first = h;

    function m(O, N) {
        let S = 0;
        for (let E of O)
            if (N(E, S++)) return !0;
        return !1
    }
    e.some = m;

    function x(O, N) {
        for (let S of O)
            if (N(S)) return S
    }
    e.find = x;

    function* g(O, N) {
        for (let S of O) N(S) && (yield S)
    }
    e.filter = g;

    function* B(O, N) {
        let S = 0;
        for (let E of O) yield N(E, S++)
    }
    e.map = B;

    function* _(O, N) {
        let S = 0;
        for (let E of O) yield* N(E, S++)
    }
    e.flatMap = _;

    function* b(...O) {
        for (let N of O) yield* N
    }
    e.concat = b;

    function y(O, N, S) {
        let E = S;
        for (let M of O) E = N(E, M);
        return E
    }
    e.reduce = y;

    function* j(O, N, S = O.length) {
        for (N < 0 && (N += O.length), S < 0 ? S += O.length : S > O.length && (S = O.length); N < S; N++) yield O[N]
    }
    e.slice = j;

    function k(O, N = Number.POSITIVE_INFINITY) {
        let S = [];
        if (N === 0) return [S, O];
        let E = O[Symbol.iterator]();
        for (let M = 0; M < N; M++) {
            let A = E.next();
            if (A.done) return [S, e.empty()];
            S.push(A.value)
        }
        return [S, {
            [Symbol.iterator]() {
                return E
            }
        }]
    }
    e.consume = k;
    async function D(O) {
        let N = [];
        for await (let S of O) N.push(S);
        return Promise.resolve(N)
    }
    e.asyncToArray = D
})(pF || (pF = {}));

