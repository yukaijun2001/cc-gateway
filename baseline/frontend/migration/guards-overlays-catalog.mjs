/** Frozen permission, route guard and overlay implementations. */
export const guardsOverlaysCatalog = [
  {
    "name": "si",
    "exportName": "isVendor",
    "module": "/src/permissions/console-access.ts",
    "sha256": "a5aaa41cc717d9ab7a893a0e236967b4f828df4db9faee9be1e6a5b105b703e1"
  },
  {
    "name": "Eu",
    "exportName": "isVendorAdministrator",
    "module": "/src/permissions/console-access.ts",
    "sha256": "67b3054fd97f8e2b592c23c6887080e3f4b2be665028206fbcccc6f90ec723a8"
  },
  {
    "name": "isVendorAgent",
    "exportName": "isVendorAgent",
    "module": "/src/permissions/console-access.ts",
    "sha256": "e0ab7656beb20d5b520674d0eaa3e4fce885499cd5f6a9714b380ebd820923d3"
  },
  {
    "name": "wk",
    "exportName": "canManageVendors",
    "module": "/src/permissions/console-access.ts",
    "sha256": "1a6be09827513eb61fdbb26ef37e78e607476dcb6488d075238bbd338db6d244"
  },
  {
    "name": "K9",
    "exportName": "canViewPoolAccounts",
    "module": "/src/permissions/console-access.ts",
    "sha256": "11e681e313ed914b3bad06297c40585b568d6281aa2b2182961a7420d6ff614a"
  },
  {
    "name": "m4",
    "exportName": "canViewAccountPolicy",
    "module": "/src/permissions/console-access.ts",
    "sha256": "399a8fe99c6c55dfad58f5751ed800c34139d1df2d5edf4de14beb5ad01eb0f7"
  },
  {
    "name": "p4",
    "exportName": "canEditAccountPolicy",
    "module": "/src/permissions/console-access.ts",
    "sha256": "0f8b423cd784d1897ebe6874c72e49c2ebd129c0f262040fdc4665e913748f07"
  },
  {
    "name": "UB",
    "exportName": "isAccountPolicyHiddenError",
    "module": "/src/permissions/console-access.ts",
    "sha256": "aac9c2a0c21a67f4d560aae24f88fa8b100e54f9d6db4afd59f66d61c755df3c"
  },
  {
    "name": "V9",
    "exportName": "isAccountPolicyReadOnlyError",
    "module": "/src/permissions/console-access.ts",
    "sha256": "b84113fe819361e92b5f52253bdb90de5e6e46585c817ef32c2807225fc8260b"
  },
  {
    "name": "jk",
    "exportName": "isAccountPolicyHidden",
    "module": "/src/permissions/console-access.ts",
    "sha256": "95028975b9db9c469b59ee9231150988584535d41dec22ca7273225b5d4d9993"
  },
  {
    "name": "fy",
    "exportName": "canViewAccountPool",
    "module": "/src/permissions/console-access.ts",
    "sha256": "02cbefba2417cec67f3b3d71024a8295245f6d4902ff91eee19304100c2b48be"
  },
  {
    "name": "Y9",
    "exportName": "canAccessAdminConsole",
    "module": "/src/permissions/console-access.ts",
    "sha256": "45888a08eff2703d19fb4e9bee09e823ededf84cc4d8496011d40de3513eadd8"
  },
  {
    "name": "yl",
    "exportName": "isPlatformAdministrator",
    "module": "/src/permissions/console-access.ts",
    "sha256": "bc29c0c460a00acb3e1fab726b1951f39228e26803af9a28fb88a06ebad915c8"
  },
  {
    "name": "X9",
    "exportName": "isSignedIn",
    "module": "/src/permissions/console-access.ts",
    "sha256": "81bc531fb6a88a222d0396799e8160e8841fbb1527e6ed245e037525746df224"
  },
  {
    "name": "kbe",
    "exportName": "RequireSession",
    "module": "/src/pages/route-guards.tsx",
    "sha256": "05488ebfb2d5c141923d6907ef5fb0ec620745f697347db93912653bb0894057"
  },
  {
    "name": "Nbe",
    "exportName": "RequireGuest",
    "module": "/src/pages/route-guards.tsx",
    "sha256": "d0489b2dbcdd816a1f003bd1a60be2d9e07958c872e81da371826b8a4c8c14de"
  },
  {
    "name": "Ebe",
    "exportName": "RequirePlatformAdministrator",
    "module": "/src/pages/route-guards.tsx",
    "sha256": "3187c01d0b9a0114c0308a93f5d252a584585a32a817b554358e74b19017343e"
  },
  {
    "name": "Dbe",
    "exportName": "RequireVendorManager",
    "module": "/src/pages/route-guards.tsx",
    "sha256": "41ca2e3bbe7e9472fd7f1259b44f81ed5f8319524ce4fe7048e40bf7aba7b4e9"
  },
  {
    "name": "Obe",
    "exportName": "RequireAccountPoolAccess",
    "module": "/src/pages/route-guards.tsx",
    "sha256": "07320565f74cb5c3260b13fdf32eb30394c5a08db37b285bac0b8cc3765bb0ff"
  },
  {
    "name": "Abe",
    "exportName": "RequireAdminConsole",
    "module": "/src/pages/route-guards.tsx",
    "sha256": "652e67d54ca8887122ffb288a85a451c07d68902109940feb85e49f5ed761684"
  },
  {
    "name": "Tbe",
    "exportName": "RequireAccountOperator",
    "module": "/src/pages/route-guards.tsx",
    "sha256": "36e31f54e8b4255a994e7197219b4f1baaf9acf5e567f40b5f6e7c1604393d74"
  },
  {
    "name": "Pbe",
    "exportName": "RequireUserConsole",
    "module": "/src/pages/route-guards.tsx",
    "sha256": "3abc8ceaa708e58b079bd6e94182e4482a842a71b02f6924c4f48c0dc29e0ae9"
  },
  {
    "name": "ir",
    "exportName": "ConsoleModal",
    "module": "/src/components/console-overlays.tsx",
    "sha256": "5ae5aeac2f5a90330a374ee5e1e6d5ff3c5ffd9e77cde78633606000a50f34b2"
  },
  {
    "name": "bd",
    "exportName": "ConsoleDrawer",
    "module": "/src/components/console-overlays.tsx",
    "sha256": "55bcb1fa5f8d66dff9f63f8b64a9f32fe56eb230ac8f00c1674f0a097798ab74"
  },
  {
    "name": "Ck",
    "exportName": "ConsoleTooltip",
    "module": "/src/components/console-overlays.tsx",
    "sha256": "81d37700aa80009d49913093cebe9176771686911172551bd9f726f0e972737a"
  }
];
