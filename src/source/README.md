# 客户端源码阅读入口

2026-10-24 本地功能修改：用户要求 TLS 页面能回显、直接编辑并保存 YAML。
`parts/` 和原始 bundle 保持只读对照；`local-overrides/319-Mte.js` 是该页面
唯一登记的衍生组件，`local-overrides/manifest.json` 指定替换清单和 YAML
工具导入。构建额外输出 `../public/assets/app-local.js`，本地 HTML 加载此
产物。其余 617 个部件逐字沿用抓取源码，`verify:source`、`verify:fresh`
同时核对原件和本地产物。此次未增加滚动或自动聚焦。详见
`../../docs/tls-yaml-editor.md`。

`parts/` 是从 `../../mirror/_pretty/index-CSkK2mlg.js`（2026-10-17 build）拆出的 **618 份**声明级部件。文件**不是独立 ES 模块**，依赖同一个全局作用域和原求值顺序；任何运行或修改都必须按 `parts/slices.json` 顺序重拼并更新 manifest 偏移、长度与哈希。浏览器运行的 `../public/assets/index-CSkK2mlg.js` 是这些部件重拼出的 pretty JS（SHA-256 `8b44a6d43b1ef0da8846e571989d74501854e7d156cc06b335c846135fec48a0`，3,594,926 B），而非镜像原压缩字节。原版 **59** 个压缩字节切片保存在 `../readable/index-CSkK2mlg/`，重拼 SHA-256 为 `4f88be2ed83ec3c143029551e3c3cf53237cef2fa66ffc816d86dadb074b4fa3`（2,132,884 B，与线上 `/assets/index-CSkK2mlg.js` 字节一致），供字节对照；pretty 与原版由 token 流等价门验证（747,725 tokens）。服务端源没有包含在客户端 bundle 内。

| 源码切片 | 符号与作用 | pretty 行号 | 查看 |
|---|---|---:|---|
| `parts/080-fK.js` | `fK` 后台登录、提交 `identifier/email/password`、按角色跳 `/admin/accounts` 或 `/admin` | 15385 起 | 入口 `/admin-login` |
| `parts/282-Dee.js` | `Dee` OAuth 账号池：列表/筛选/单卡与批量导入、`usage-windows` 用量 hydrate | 44702 起 | `/admin/oauth-accounts` |
| `parts/612-Sbe.js` | `Sbe` 供应商用量时间筛选与聚合 | 88540 起 | `/admin/vendor-usage` |
| `parts/608-_be.js` | `_be` 已归档账号 | 87088 起 | `/admin/archived-accounts` |
| `parts/071-G9.js` | `G9` 侧栏导航与 39 条入口可见性（权限门） | 14026 起 | 全局 |
| `parts/616-Mbe.js` | `Mbe` 完整路由树（45 条 `path:`） | 89055 起 | 所有路径 |
| `parts/007-B7.js` | `B7` 第三方依赖聚合体（图表/图标等，331 KB，无业务语义） | 897 起 | 库 |

认证 store 与角色函数落在相邻的大型声明切片内，请优先按 pretty 行号定位。`../../docs/route-api-map.md` 是完整逐路由和逐 API 源码坐标表，`../../docs/engine-notes.md` 解释启动链与状态。文件名仍用原压缩声明名，防止无依据命名误导。可以在证明 symbol 映射和行为门全绿后逐个重命名。

切片是**换版即作废的本地坐标**：2026-10-09 的 280 片（`index-BWX3RG5e.js`）已存档为 `../../archive/source-parts-20261009.tgz`，不要在测试里硬编码切片文件名——用 `../tests/support/parts.mjs` 按内容签名定位。

⚠ `slices.json` 的 `start/end` 只在 `build.mjs` 自己的累计坐标系里自洽（226 片的 `end-start` 与 `bytes` 有 1–4 字节漂移，累计到末尾比 pretty 少 70,720 B）。**行号与偏移不要读 `start/end`**：按 `parts[]` 顺序把 `parts/<file>` 字节拼接起来就是 pretty 原件（已验证 3,594,926 B 完全相等），行号按拼接结果累计即可。上面的 pretty 行号就是这么算的，`docs/census/routes-20261017.tsv` 同理。

在项目根运行（三道取证门）：

```sh
node scripts/verify-reassembly.mjs --dir src/readable/index-CSkK2mlg --against mirror/assets
node scripts/verify-reassembly.mjs --dir src/source/parts --against mirror/_pretty
node scripts/verify-tokens.mjs mirror/assets/index-CSkK2mlg.js mirror/_pretty/index-CSkK2mlg.js
```

外部独立复制 `src/` 时不依赖 `mirror/` 运行；上述三道取证门需在原项目目录执行。独立副本的 `npm run verify:source` 检查其自带资源与切片哈希。
