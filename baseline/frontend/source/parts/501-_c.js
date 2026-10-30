function _c(e, t) {
    switch (arguments.length) {
        case 0:
            break;
        case 1: {
            typeof e == "function" ? this.interpolator(e) : this.range(e);
            break
        }
        default: {
            this.domain(e), typeof t == "function" ? this.interpolator(t) : this.range(t);
            break
        }
    }
    return this
}
const WS = Symbol("implicit");

