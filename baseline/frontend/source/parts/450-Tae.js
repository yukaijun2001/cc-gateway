function Tae() {
    function e(t, r) {
        return {
            _reducerDefinitionType: "asyncThunk",
            payloadCreator: t,
            ...r
        }
    }
    return e.withTypes = () => e, {
        reducer(t) {
            return Object.assign({
                [t.name](...r) {
                    return t(...r)
                }
            } [t.name], {
                _reducerDefinitionType: "reducer"
            })
        },
        preparedReducer(t, r) {
            return {
                _reducerDefinitionType: "reducerWithPrepare",
                prepare: t,
                reducer: r
            }
        },
        asyncThunk: e
    }
}

