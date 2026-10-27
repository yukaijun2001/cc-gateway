var yf = class {
        constructor() {
            this._isDisposed = !1
        }
        get value() {
            return this._isDisposed ? void 0 : this._value
        }
        set value(e) {
            var t;
            this._isDisposed || e === this._value || ((t = this._value) == null || t.dispose(), this._value = e)
        }
        clear() {
            this.value = void 0
        }
        dispose() {
            var e;
            this._isDisposed = !0, (e = this._value) == null || e.dispose(), this._value = void 0
        }
        clearAndLeak() {
            let e = this._value;
            return this._value = void 0, e
        }
    },
    rc = typeof window == "object" ? window : globalThis,
    bj = class Cj {
        constructor(t) {
            this.element = t, this.next = Cj.Undefined, this.prev = Cj.Undefined
        }
    };
bj.Undefined = new bj(void 0);
var Wn = bj,
    B3 = class {
        constructor() {
            this._first = Wn.Undefined, this._last = Wn.Undefined, this._size = 0
        }
        get size() {
            return this._size
        }
        isEmpty() {
            return this._first === Wn.Undefined
        }
        clear() {
            let e = this._first;
            for (; e !== Wn.Undefined;) {
                let t = e.next;
                e.prev = Wn.Undefined, e.next = Wn.Undefined, e = t
            }
            this._first = Wn.Undefined, this._last = Wn.Undefined, this._size = 0
        }
        unshift(e) {
            return this._insert(e, !1)
        }
        push(e) {
            return this._insert(e, !0)
        }
        _insert(e, t) {
            let r = new Wn(e);
            if (this._first === Wn.Undefined) this._first = r, this._last = r;
            else if (t) {
                let i = this._last;
                this._last = r, r.prev = i, i.next = r
            } else {
                let i = this._first;
                this._first = r, r.next = i, i.prev = r
            }
            this._size += 1;
            let s = !1;
            return () => {
                s || (s = !0, this._remove(r))
            }
        }
        shift() {
            if (this._first !== Wn.Undefined) {
                let e = this._first.element;
                return this._remove(this._first), e
            }
        }
        pop() {
            if (this._last !== Wn.Undefined) {
                let e = this._last.element;
                return this._remove(this._last), e
            }
        }
        _remove(e) {
            if (e.prev !== Wn.Undefined && e.next !== Wn.Undefined) {
                let t = e.prev;
                t.next = e.next, e.next.prev = t
            } else e.prev === Wn.Undefined && e.next === Wn.Undefined ? (this._first = Wn.Undefined, this._last = Wn.Undefined) : e.next === Wn.Undefined ? (this._last = this._last.prev, this._last.next = Wn.Undefined) : e.prev === Wn.Undefined && (this._first = this._first.next, this._first.prev = Wn.Undefined);
            this._size -= 1
        }*[Symbol.iterator]() {
            let e = this._first;
            for (; e !== Wn.Undefined;) yield e.element, e = e.next
        }
    },
    MY = globalThis.performance && typeof globalThis.performance.now == "function",
    LY = class vF {
        static create(t) {
            return new vF(t)
        }
        constructor(t) {
            this._now = MY && t === !1 ? Date.now : globalThis.performance.now.bind(globalThis.performance), this._startTime = this._now(), this._stopTime = -1
        }
        stop() {
            this._stopTime = this._now()
        }
        reset() {
            this._startTime = this._now(), this._stopTime = -1
        }
        elapsed() {
            return this._stopTime !== -1 ? this._stopTime - this._startTime : this._now() - this._startTime
        }
    },
    Ci;
(e => {
    e.None = () => yr.None;

    function t(R, K) {
        return x(R, () => {}, 0, void 0, !0, void 0, K)
    }
    e.defer = t;

    function r(R) {
        return (K, P = null, I) => {
            let $ = !1,
                Y;
            return Y = R(V => {
                if (!$) return Y ? Y.dispose() : $ = !0, K.call(P, V)
            }, null, I), $ && Y.dispose(), Y
        }
    }
    e.once = r;

    function s(R, K, P) {
        return h((I, $ = null, Y) => R(V => I.call($, K(V)), null, Y), P)
    }
    e.map = s;

    function i(R, K, P) {
        return h((I, $ = null, Y) => R(V => {
            K(V), I.call($, V)
        }, null, Y), P)
    }
    e.forEach = i;

    function a(R, K, P) {
        return h((I, $ = null, Y) => R(V => K(V) && I.call($, V), null, Y), P)
    }
    e.filter = a;

    function o(R) {
        return R
    }
    e.signal = o;

    function u(...R) {
        return (K, P = null, I) => {
            let $ = PY(...R.map(Y => Y(V => K.call(P, V))));
            return m($, I)
        }
    }
    e.any = u;

    function d(R, K, P, I) {
        let $ = P;
        return s(R, Y => ($ = K($, Y), $), I)
    }
    e.reduce = d;

    function h(R, K) {
        let P, I = {
                onWillAddFirstListener() {
                    P = R($.fire, $)
                },
                onDidRemoveLastListener() {
                    P == null || P.dispose()
                }
            },
            $ = new tt(I);
        return K == null || K.add($), $.event
    }

    function m(R, K) {
        return K instanceof Array ? K.push(R) : K && K.add(R), R
    }

    function x(R, K, P = 100, I = !1, $ = !1, Y, V) {
        let W, X, L, H = 0,
            re, ue = {
                leakWarningThreshold: Y,
                onWillAddFirstListener() {
                    W = R(Me => {
                        H++, X = K(X, Me), I && !L && (ye.fire(X), X = void 0), re = () => {
                            let Re = X;
                            X = void 0, L = void 0, (!I || H > 1) && ye.fire(Re), H = 0
                        }, typeof P == "number" ? (clearTimeout(L), L = setTimeout(re, P)) : L === void 0 && (L = 0, queueMicrotask(re))
                    })
                },
                onWillRemoveListener() {
                    $ && H > 0 && (re == null || re())
                },
                onDidRemoveLastListener() {
                    re = void 0, W.dispose()
                }
            },
            ye = new tt(ue);
        return V == null || V.add(ye), ye.event
    }
    e.debounce = x;

    function g(R, K = 0, P) {
        return e.debounce(R, (I, $) => I ? (I.push($), I) : [$], K, void 0, !0, void 0, P)
    }
    e.accumulate = g;

    function B(R, K = (I, $) => I === $, P) {
        let I = !0,
            $;
        return a(R, Y => {
            let V = I || !K(Y, $);
            return I = !1, $ = Y, V
        }, P)
    }
    e.latch = B;

    function _(R, K, P) {
        return [e.filter(R, K, P), e.filter(R, I => !K(I), P)]
    }
    e.split = _;

    function b(R, K = !1, P = [], I) {
        let $ = P.slice(),
            Y = R(X => {
                $ ? $.push(X) : W.fire(X)
            });
        I && I.add(Y);
        let V = () => {
                $ == null || $.forEach(X => W.fire(X)), $ = null
            },
            W = new tt({
                onWillAddFirstListener() {
                    Y || (Y = R(X => W.fire(X)), I && I.add(Y))
                },
                onDidAddFirstListener() {
                    $ && (K ? setTimeout(V) : V())
                },
                onDidRemoveLastListener() {
                    Y && Y.dispose(), Y = null
                }
            });
        return I && I.add(W), W.event
    }
    e.buffer = b;

    function y(R, K) {
        return (P, I, $) => {
            let Y = K(new k);
            return R(function(V) {
                let W = Y.evaluate(V);
                W !== j && P.call(I, W)
            }, void 0, $)
        }
    }
    e.chain = y;
    let j = Symbol("HaltChainable");
    class k {
        constructor() {
            this.steps = []
        }
        map(K) {
            return this.steps.push(K), this
        }
        forEach(K) {
            return this.steps.push(P => (K(P), P)), this
        }
        filter(K) {
            return this.steps.push(P => K(P) ? P : j), this
        }
        reduce(K, P) {
            let I = P;
            return this.steps.push($ => (I = K(I, $), I)), this
        }
        latch(K = (P, I) => P === I) {
            let P = !0,
                I;
            return this.steps.push($ => {
                let Y = P || !K($, I);
                return P = !1, I = $, Y ? $ : j
            }), this
        }
        evaluate(K) {
            for (let P of this.steps)
                if (K = P(K), K === j) break;
            return K
        }
    }

    function D(R, K, P = I => I) {
        let I = (...W) => V.fire(P(...W)),
            $ = () => R.on(K, I),
            Y = () => R.removeListener(K, I),
            V = new tt({
                onWillAddFirstListener: $,
                onDidRemoveLastListener: Y
            });
        return V.event
    }
    e.fromNodeEventEmitter = D;

    function O(R, K, P = I => I) {
        let I = (...W) => V.fire(P(...W)),
            $ = () => R.addEventListener(K, I),
            Y = () => R.removeEventListener(K, I),
            V = new tt({
                onWillAddFirstListener: $,
                onDidRemoveLastListener: Y
            });
        return V.event
    }
    e.fromDOMEventEmitter = O;

    function N(R) {
        return new Promise(K => r(R)(K))
    }
    e.toPromise = N;

    function S(R) {
        let K = new tt;
        return R.then(P => {
            K.fire(P)
        }, () => {
            K.fire(void 0)
        }).finally(() => {
            K.dispose()
        }), K.event
    }
    e.fromPromise = S;

    function E(R, K) {
        return R(P => K.fire(P))
    }
    e.forward = E;

    function M(R, K, P) {
        return K(P), R(I => K(I))
    }
    e.runAndSubscribe = M;
    class A {
        constructor(K, P) {
            this._observable = K, this._counter = 0, this._hasChanged = !1;
            let I = {
                onWillAddFirstListener: () => {
                    K.addObserver(this)
                },
                onDidRemoveLastListener: () => {
                    K.removeObserver(this)
                }
            };
            this.emitter = new tt(I), P && P.add(this.emitter)
        }
        beginUpdate(K) {
            this._counter++
        }
        handlePossibleChange(K) {}
        handleChange(K, P) {
            this._hasChanged = !0
        }
        endUpdate(K) {
            this._counter--, this._counter === 0 && (this._observable.reportChanges(), this._hasChanged && (this._hasChanged = !1, this.emitter.fire(this._observable.get())))
        }
    }

    function z(R, K) {
        return new A(R, K).emitter.event
    }
    e.fromObservable = z;

    function G(R) {
        return (K, P, I) => {
            let $ = 0,
                Y = !1,
                V = {
                    beginUpdate() {
                        $++
                    },
                    endUpdate() {
                        $--, $ === 0 && (R.reportChanges(), Y && (Y = !1, K.call(P)))
                    },
                    handlePossibleChange() {},
                    handleChange() {
                        Y = !0
                    }
                };
            R.addObserver(V), R.reportChanges();
            let W = {
                dispose() {
                    R.removeObserver(V)
                }
            };
            return I instanceof Cu ? I.add(W) : Array.isArray(I) && I.push(W), W
        }
    }
    e.fromObservableLight = G
})(Ci || (Ci = {}));
