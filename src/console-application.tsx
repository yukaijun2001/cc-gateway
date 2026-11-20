/** In-place console composition. All business implementations are strict TypeScript modules. */
import {lazy} from "react";
import type {ComponentType} from "react";
import {createConsoleShell} from "./shell/console-shell.tsx";
import {startBootReads} from "./api/console-boot-reads.ts";
import {AuthenticationPage as dK} from "./pages/auth/authentication.tsx";
import {AuthCallbackPage as hK} from "./pages/auth-callback.tsx";
import {AdminLoginPage as fK} from "./pages/admin-login.tsx";

// Sign-in pages stay in the entry chunk; every console page comes from one lazily
// loaded module. Start fetching it right away: on console routes it downloads in
// parallel with the session check, on sign-in pages it is ready by the time the
// user has signed in.
const pagesModule = import("./console-pages.tsx");
// The current page's first data requests start now as well (see console-boot-reads.ts).
startBootReads();
type PageKey = keyof Awaited<typeof pagesModule>["consolePages"];
const page = (key: PageKey) => lazy(async () => ({ default: (await pagesModule).consolePages[key] as ComponentType }));

const { ConsoleRoot: Lbe } = createConsoleShell({ Components: {dK, hK, fK, XK: page("XK"), IK: page("IK"), uW: page("uW"), xW: page("xW"), EW: page("EW"), $W: page("$W"), JW: page("JW"), ZW: page("ZW"), oJ: page("oJ"), hJ: page("hJ"), QK: page("QK"), Dee: page("Dee"), Kee: page("Kee"), Lee: page("Lee"), Sbe: page("Sbe"), Bbe: page("Bbe"), bbe: page("bbe"), Wee: page("Wee"), _J: page("_J"), ute: page("ute"), Ste: page("Ste"), Ote: page("Ote"), Mte: page("Mte"), Rte: page("Rte"), $te: page("$te"), Kte: page("Kte"), Qte: page("Qte"), tre: page("tre"), bre: page("bre"), Pre: page("Pre"), Hre: page("Hre"), Gre: page("Gre"), Kre: page("Kre"), ene: page("ene"), hne: page("hne"), vne: page("vne"), Kne: page("Kne"), cbe: page("cbe"), SysMonPage: page("SysMonPage"), dbe: page("dbe")} });
export {Lbe as ConsoleApplication};
