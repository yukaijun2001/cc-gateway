function $a(e, t) {
    function r(...s) {
        if (t) {
            let i = t(...s);
            if (!i) throw new Error(Fa(0));
            return {
                type: e,
                payload: i.payload,
                ..."meta" in i && {
                    meta: i.meta
                },
                ..."error" in i && {
                    error: i.error
                }
            }
        }
        return {
            type: e,
            payload: s[0]
        }
    }
    return r.toString = () => `${e}`, r.type = e, r.match = s => j$(s) && s.type === e, r
}
