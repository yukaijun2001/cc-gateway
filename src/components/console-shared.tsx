import {createLucideIcon as Vn} from 'lucide-react';
import type {ComponentType} from 'react';
import {useAuth as Or} from '../store/preserved-console.ts';
const jh = 44,
    lA = 12,
    Bv = 12,
    oA = 24;

const _v = 44,
    cA = 12,
    yv = 12,
    uA = 24;

const q9 = "account_pool_view",
    nj = {
        hidden: "不可见",
        view: "只能查看",
        edit: "可查看和调整"
    };

const W9 = "account_policy_hidden";

const J9 = "account_policy_read_only";

const E4 = {
        "5h": "5 小时",
        "1d": "24 小时",
        "7d": "7 天",
        "30d": "30 天"
    },
    tW:Record<string,number> = {
        "5h": 5 * 3600 * 1e3,
        "1d": 24 * 3600 * 1e3,
        "7d": 168 * 3600 * 1e3,
        "30d": 720 * 3600 * 1e3
    };

const Xee = Vn("ArrowLeft", [
    ["path", {
        d: "m12 19-7-7 7-7",
        key: "1l729n"
    }],
    ["path", {
        d: "M19 12H5",
        key: "x3x0zl"
    }]
]);

const Qee = Vn("Check", [
    ["path", {
        d: "M20 6 9 17l-5-5",
        key: "1gmf2c"
    }]
]);

const sS = Vn("ChevronDown", [
    ["path", {
        d: "m6 9 6 6 6-6",
        key: "qrunsl"
    }]
]);

const i_ = Vn("ChevronRight", [
    ["path", {
        d: "m9 18 6-6-6-6",
        key: "mthhwq"
    }]
]);

const wT = Vn("CircleCheck", [
    ["circle", {
        cx: "12",
        cy: "12",
        r: "10",
        key: "1mglay"
    }],
    ["path", {
        d: "m9 12 2 2 4-4",
        key: "dzmm74"
    }]
]);

const Zee = Vn("FileKey2", [
    ["path", {
        d: "M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v6",
        key: "rc0qvx"
    }],
    ["path", {
        d: "M14 2v4a2 2 0 0 0 2 2h4",
        key: "tnqrlb"
    }],
    ["circle", {
        cx: "4",
        cy: "16",
        r: "2",
        key: "1ehqvc"
    }],
    ["path", {
        d: "m10 10-4.5 4.5",
        key: "7fwrp6"
    }],
    ["path", {
        d: "m9 11 1 1",
        key: "wa6s5q"
    }]
]);

const ete = Vn("Info", [
    ["circle", {
        cx: "12",
        cy: "12",
        r: "10",
        key: "1mglay"
    }],
    ["path", {
        d: "M12 16v-4",
        key: "1dtifu"
    }],
    ["path", {
        d: "M12 8h.01",
        key: "e9boi3"
    }]
]);

const jT = Vn("Link2", [
    ["path", {
        d: "M9 17H7A5 5 0 0 1 7 7h2",
        key: "8i5ue5"
    }],
    ["path", {
        d: "M15 7h2a5 5 0 1 1 0 10h-2",
        key: "1b9ql8"
    }],
    ["line", {
        x1: "8",
        x2: "16",
        y1: "12",
        y2: "12",
        key: "1jonct"
    }]
]);

const Pl = Vn("LoaderCircle", [
    ["path", {
        d: "M21 12a9 9 0 1 1-6.219-8.56",
        key: "13zald"
    }]
]);

const tte = Vn("PencilLine", [
    ["path", {
        d: "M12 20h9",
        key: "t2du7b"
    }],
    ["path", {
        d: "M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z",
        key: "1ykcvy"
    }],
    ["path", {
        d: "m15 5 3 3",
        key: "1w25hb"
    }]
]);

const rte = Vn("Pencil", [
    ["path", {
        d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
        key: "1a8usu"
    }],
    ["path", {
        d: "m15 5 4 4",
        key: "1mk7zo"
    }]
]);

const a_ = Vn("Plus", [
    ["path", {
        d: "M5 12h14",
        key: "1ays0h"
    }],
    ["path", {
        d: "M12 5v14",
        key: "s699le"
    }]
]);

const f6 = Vn("RefreshCw", [
    ["path", {
        d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8",
        key: "v9h5vc"
    }],
    ["path", {
        d: "M21 3v5h-5",
        key: "1q7to0"
    }],
    ["path", {
        d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16",
        key: "3uifl3"
    }],
    ["path", {
        d: "M8 16H3v5",
        key: "1cv678"
    }]
]);

const tp = Vn("RotateCcw", [
    ["path", {
        d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",
        key: "1357e3"
    }],
    ["path", {
        d: "M3 3v5h5",
        key: "1xhq8a"
    }]
]);

const nte = Vn("Save", [
    ["path", {
        d: "M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z",
        key: "1c8476"
    }],
    ["path", {
        d: "M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7",
        key: "1ydtos"
    }],
    ["path", {
        d: "M7 3v4a1 1 0 0 0 1 1h7",
        key: "t51u73"
    }]
]);

const ste = Vn("ScrollText", [
    ["path", {
        d: "M15 12h-5",
        key: "r7krc0"
    }],
    ["path", {
        d: "M15 8h-5",
        key: "1khuty"
    }],
    ["path", {
        d: "M19 17V5a2 2 0 0 0-2-2H4",
        key: "zz82l3"
    }],
    ["path", {
        d: "M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3",
        key: "1ph1d7"
    }]
]);

const ite = Vn("Search", [
    ["circle", {
        cx: "11",
        cy: "11",
        r: "8",
        key: "4ej97u"
    }],
    ["path", {
        d: "m21 21-4.3-4.3",
        key: "1qie3q"
    }]
]);

const ST = Vn("Settings2", [
    ["path", {
        d: "M20 7h-9",
        key: "3s1dr2"
    }],
    ["path", {
        d: "M14 17H5",
        key: "gfn3mx"
    }],
    ["circle", {
        cx: "17",
        cy: "17",
        r: "3",
        key: "18b49y"
    }],
    ["circle", {
        cx: "7",
        cy: "7",
        r: "3",
        key: "dfmy0x"
    }]
]);

const ate = Vn("ShieldAlert", [
    ["path", {
        d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
        key: "oel41y"
    }],
    ["path", {
        d: "M12 8v4",
        key: "1got3b"
    }],
    ["path", {
        d: "M12 16h.01",
        key: "1drbdi"
    }]
]);

const m6 = Vn("SlidersHorizontal", [
    ["line", {
        x1: "21",
        x2: "14",
        y1: "4",
        y2: "4",
        key: "obuewd"
    }],
    ["line", {
        x1: "10",
        x2: "3",
        y1: "4",
        y2: "4",
        key: "1q6298"
    }],
    ["line", {
        x1: "21",
        x2: "12",
        y1: "12",
        y2: "12",
        key: "1iu8h1"
    }],
    ["line", {
        x1: "8",
        x2: "3",
        y1: "12",
        y2: "12",
        key: "ntss68"
    }],
    ["line", {
        x1: "21",
        x2: "16",
        y1: "20",
        y2: "20",
        key: "14d8ph"
    }],
    ["line", {
        x1: "12",
        x2: "3",
        y1: "20",
        y2: "20",
        key: "m0wm8r"
    }],
    ["line", {
        x1: "14",
        x2: "14",
        y1: "2",
        y2: "6",
        key: "14e1ph"
    }],
    ["line", {
        x1: "8",
        x2: "8",
        y1: "10",
        y2: "14",
        key: "1i6ji0"
    }],
    ["line", {
        x1: "16",
        x2: "16",
        y1: "18",
        y2: "22",
        key: "1lctlv"
    }]
]);

const pd = Vn("Trash2", [
    ["path", {
        d: "M3 6h18",
        key: "d0wm0j"
    }],
    ["path", {
        d: "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6",
        key: "4alrt4"
    }],
    ["path", {
        d: "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2",
        key: "v07s0e"
    }],
    ["line", {
        x1: "10",
        x2: "10",
        y1: "11",
        y2: "17",
        key: "1uufr5"
    }],
    ["line", {
        x1: "14",
        x2: "14",
        y1: "11",
        y2: "17",
        key: "xtxkd"
    }]
]);

const kT = Vn("TriangleAlert", [
    ["path", {
        d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3",
        key: "wmoenq"
    }],
    ["path", {
        d: "M12 9v4",
        key: "juzpu7"
    }],
    ["path", {
        d: "M12 17h.01",
        key: "p32p05"
    }]
]);

const lte = Vn("Workflow", [
        ["rect", {
            width: "8",
            height: "8",
            x: "3",
            y: "3",
            rx: "2",
            key: "by2w9f"
        }],
        ["path", {
            d: "M7 11v4a2 2 0 0 0 2 2h4",
            key: "xkn7yn"
        }],
        ["rect", {
            width: "8",
            height: "8",
            x: "13",
            y: "13",
            rx: "2",
            key: "1cgmvn"
        }]
    ]);

const NT = 320,
    au = 12,
    Hv = 8;

function Kw(e:unknown) {
    const t = Number(e);
    return `$${(Number.isFinite(t)?t:0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:4})}`
}

function ybe(e:string) {
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? "—" : t.toLocaleString("zh-CN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    })
}
export function createVendorsRoute(Page:ComponentType){return function VendorsRoute(){const user=Or(state=>state.user);return <Page key={`${user?.id}:${user?.role}:${user?.vendor_role}`}/>;}}
export {jh,lA,Bv,oA,_v,cA,yv,uA,q9,nj,W9,J9,E4,tW,Xee,Qee,sS,i_,wT,Zee,ete,jT,Pl,tte,rte,a_,f6,tp,nte,ste,ite,ST,ate,m6,pd,kT,lte,NT,au,Hv,Kw,ybe};
