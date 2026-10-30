class Ia extends Error {
    constructor(r, s, i, a) {
        super(i);
        Ye(this, "status");
        Ye(this, "code");
        Ye(this, "detail");
        this.name = "ApiError", this.status = r, this.code = s, this.detail = a
    }
}

function io(e) {
    of = e;
    const t = n4();
    e ? (t == null || t.setItem("access_token", e), a4(e)) : (t == null || t.removeItem("access_token"), i4())
}
