function g$() {
    return xM || (xM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });
        const t = hie(),
            r = dN(),
            s = x$(),
            i = f$(),
            a = fie();

        function o(m, x) {
            return u(m, void 0, m, new Map, x)
        }

        function u(m, x, g, B = new Map, _ = void 0) {
            const b = _ == null ? void 0 : _(m, x, g, B);
            if (b !== void 0) return b;
            if (i.isPrimitive(m)) return m;
            if (B.has(m)) return B.get(m);
            if (Array.isArray(m)) {
                const y = new Array(m.length);
                B.set(m, y);
                for (let j = 0; j < m.length; j++) y[j] = u(m[j], j, g, B, _);
                return Object.hasOwn(m, "index") && (y.index = m.index), Object.hasOwn(m, "input") && (y.input = m.input), y
            }
            if (m instanceof Date) return new Date(m.getTime());
            if (m instanceof RegExp) {
                const y = new RegExp(m.source, m.flags);
                return y.lastIndex = m.lastIndex, y
            }
            if (m instanceof Map) {
                const y = new Map;
                B.set(m, y);
                for (const [j, k] of m) y.set(j, u(k, j, g, B, _));
                return y
            }
            if (m instanceof Set) {
                const y = new Set;
                B.set(m, y);
                for (const j of m) y.add(u(j, void 0, g, B, _));
                return y
            }
            if (typeof Buffer < "u" && Buffer.isBuffer(m)) return m.subarray();
            if (a.isTypedArray(m)) {
                const y = new(Object.getPrototypeOf(m)).constructor(m.length);
                B.set(m, y);
                for (let j = 0; j < m.length; j++) y[j] = u(m[j], j, g, B, _);
                return y
            }
            if (m instanceof ArrayBuffer || typeof SharedArrayBuffer < "u" && m instanceof SharedArrayBuffer) return m.slice(0);
            if (m instanceof DataView) {
                const y = new DataView(m.buffer.slice(0), m.byteOffset, m.byteLength);
                return B.set(m, y), d(y, m, g, B, _), y
            }
            if (typeof File < "u" && m instanceof File) {
                const y = new File([m], m.name, {
                    type: m.type
                });
                return B.set(m, y), d(y, m, g, B, _), y
            }
            if (typeof Blob < "u" && m instanceof Blob) {
                const y = new Blob([m], {
                    type: m.type
                });
                return B.set(m, y), d(y, m, g, B, _), y
            }
            if (m instanceof Error) {
                const y = structuredClone(m);
                return B.set(m, y), y.message = m.message, y.name = m.name, y.stack = m.stack, y.cause = m.cause, y.constructor = m.constructor, d(y, m, g, B, _), y
            }
            if (m instanceof Boolean) {
                const y = new Boolean(m.valueOf());
                return B.set(m, y), d(y, m, g, B, _), y
            }
            if (m instanceof Number) {
                const y = new Number(m.valueOf());
                return B.set(m, y), d(y, m, g, B, _), y
            }
            if (m instanceof String) {
                const y = new String(m.valueOf());
                return B.set(m, y), d(y, m, g, B, _), y
            }
            if (typeof m == "object" && h(m)) {
                const y = Object.create(Object.getPrototypeOf(m));
                return B.set(m, y), d(y, m, g, B, _), y
            }
            return m
        }

        function d(m, x, g = m, B, _) {
            const b = [...Object.keys(x), ...t.getSymbols(x)];
            for (let y = 0; y < b.length; y++) {
                const j = b[y],
                    k = Object.getOwnPropertyDescriptor(m, j);
                (k == null || k.writable) && (m[j] = u(x[j], j, g, B, _))
            }
        }

        function h(m) {
            switch (r.getTag(m)) {
                case s.argumentsTag:
                case s.arrayTag:
                case s.arrayBufferTag:
                case s.dataViewTag:
                case s.booleanTag:
                case s.dateTag:
                case s.float32ArrayTag:
                case s.float64ArrayTag:
                case s.int8ArrayTag:
                case s.int16ArrayTag:
                case s.int32ArrayTag:
                case s.mapTag:
                case s.numberTag:
                case s.objectTag:
                case s.regexpTag:
                case s.setTag:
                case s.stringTag:
                case s.symbolTag:
                case s.uint8ArrayTag:
                case s.uint8ClampedArrayTag:
                case s.uint16ArrayTag:
                case s.uint32ArrayTag:
                    return !0;
                default:
                    return !1
            }
        }
        e.cloneDeepWith = o, e.cloneDeepWithImpl = u, e.copyProperties = d
    })(L1)), L1
}
var gM;

