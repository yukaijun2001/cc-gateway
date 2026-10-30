function WX() {
    return {
        css: {
            canvas: Pv(),
            cell: Pv()
        },
        device: {
            canvas: Pv(),
            cell: Pv(),
            char: {
                width: 0,
                height: 0,
                left: 0,
                top: 0
            }
        }
    }
}

function Pv() {
    return {
        width: 0,
        height: 0
    }
}
