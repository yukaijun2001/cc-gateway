# Claude Gateway 客户端逆向笔记

> 2026-10-24 本地功能偏差：用户要求 TLS profile 可回显、直接编辑并保存
> YAML。抓取组件会清空导入框且保存时忽略 YAML，现以一个明确登记的
> `src/source/local-overrides/319-Mte.js` 构建 `app-local.js`；其余组件仍
> 沿用原件。镜像与原始切片不变。详情及验收见
> [tls-yaml-editor.md](tls-yaml-editor.md)。不增加定位、滚动或自动聚焦。

> 坐标系（**已换版，2026-10-22**）：`../mirror/_pretty/index-CSkK2mlg.js` 的 1-based 行号，`js-beautify@1.15.1`，89,265 行 / 3,594,926 B；镜像原 JS SHA-256 `4f88be2ed83ec3c143029551e3c3cf53237cef2fa66ffc816d86dadb074b4fa3`（2,132,884 B）。所有未经服务端响应证实的内容仅是客户端线索。45 条路由与 108 条 `/api` 路径见 [route-api-map.md](route-api-map.md)，机器可读清单在 [census/routes-20261017.tsv](census/routes-20261017.tsv) 与 [census/api-calls-20261017.tsv](census/api-calls-20261017.tsv)。
>
> 上一版（2026-10-09，`index-BWX3RG5e.js`，280 片，本文原有行号）整体存档在 `../archive/mirrors/2026-10-09/`；本文下列行号已按新构建重新校对到「库区 + 认证 store」（L1–L11708 基本未变，`Zw="/api"` 仍在 L11440、`access_token` 仍在 L11456、`fetchMe` 的 `/auth/me` 仍在 L11680/11695），**业务页行号已整体后移**：账号池 L44702、后台登录 L15389（`Q("/auth/admin-login")`）、供应商用量 L88540、归档账号 L87088、路由树 L89055、根组件 `Lbe` L89246、入口 L89264。

| 文件 | 体积 | SHA-256 |
|---|---:|---|
| `../mirror/index.html` | 772 B | `c600e8d75133dc321b4e47c83a4f4aad0840667d9e91175d21326aaf12196b43` |
| `../mirror/assets/index-CSkK2mlg.js` | 2,132,884 B | `4f88be2ed83ec3c143029551e3c3cf53237cef2fa66ffc816d86dadb074b4fa3` |
| `../mirror/assets/index-BLD2d4ik.css` | 80,918 B | `3d85531106e6d034478bc46329e858ad405f23736f7e369f302e81c1e28bfe6c` |

技术栈版本未变：React `19.2.4`（L450/869/9570/9578/9581）、React Router `7.14.0`（L9625 许可头、L11076 `__reactRouterVersion`）、Tailwind `4.2.2`（CSS 首行）。

## 第一部分：源站事实

### 字节与架构

镜像文件见文首表（新 build）。HTML 只加载单个 JS chunk 与单个 CSS，未包含 SSR 或 RSC 数据。入口在 L89264–89266：读取 `cc.theme` 后创建 React root、以 StrictMode 渲染 `Lbe`（L89246，负责公共标题获取与 `Mbe` 路由树）。Vite 构建形状由 HTML 的 module script 与单个 scope-hoisted bundle 推断，构建器源配置**未下发**，不是版本取证。

### 客户端区段

> 下表是 2026-10-09 build 的区间，**库区与认证 store 仍适用**（L1–L11708 在新构建里基本未变），业务页区间已过时；新构建业务页行号以文首为准，逐路由坐标见 `route-api-map.md`。

| pretty 行号 | 功能与证据 |
|---|---|
| L1–L9623 | React/ReactDOM 及运行时；精确库边界需 AST 二次划分 |
| L9624–L11439 | React Router 与周边库，L9624 是版本许可头 |
| L11440–L11555 | `/api` 前缀、token、刷新与统一请求封装 |
| L11601–L11708 | Zustand 风格认证 store；`fetchMe` 与登录状态 |
| L14008–L14318 | 角色判定、权限菜单、已认证布局 |
| L15312–L15411 | 后台登录 `pq` |
| L43628–L43855 | 账号池 `kZ`、查询参数、数据加载 |
| L46000–L46018 | 代理页列表请求与呈现数据 |
| L85612–L85715 | 供应商用量 `d_e` 的请求与聚合 |
| L85985–L86075 | 登录/角色路由守卫 |
| L86076–L86257 | 完整显式路由树 |

大区间只是阅读导航，不声称其中所有代码同属单一第三方包。主 CSS 是压缩后的一行；新增视觉样式不能由该区间臆造。

### 状态、认证与授权

`Pw="/api"` L11440；`access_token` 从 localStorage 读取 L11456，`Vl` 写入或清除 L11491–11495。`EI` 发送 Bearer 与 cookie，401 时尝试 refresh 再重试，失败时清状态 L11521–11548。`Zr` 的 `fetchMe` 调用 `/auth/me`，失败就设用户 null L11679–11706。后台表单提交 `identifier`、`email` 与 `password` 到 `/auth/admin-login` L15312–15335；若 `user.role === "vendor"` 则转到 `/admin/accounts`，否则 `/admin` L15329–15334。

角色函数 L14008–14037：`Ei` 为 vendor，`Td` 为 vendor-admin，`rk` 为 admin 或 vendor-admin，`Wy` 控制账号池路由，`Y9` 为 admin 或 vendor，`ec` 只为 admin。导航 `nq` L14195–14206 依角色分组，vendor-standard 的菜单列账号池、代理、用量、用量统计 L14161–14179。守卫 L85985–86075 与路径 L86076–86257 的逐项映射见路由 API 文档。`jk` L43499–43506 只允许 admin 编辑 owner、切换 backend、操作全局代理开关，而 vendor 必选分组。

本次授权账户 `wt000` 的**实测角色**是 `vendor / standard`，`can_view_pool_accounts=false`，`permissions=[]`。前端可达 `/admin/accounts`、`/admin/proxies`、`/usage`、`/admin/vendor-usage`；`/admin/vendors` 要求 vendor-admin，其他管理页面要求 admin（L86013–86075、L86147–86244）。这不代表四页里的所有写操作均获服务端许可，也不代表可见总池账户。

### 数据读取

账号池 `kZ` 在 L43717–43725 根据角色构造 `/admin/oauth-accounts` 查询：`page_mode=1`、`page`、`page_size`、`query`、`group`、`owner`、`status`、`recovery_window`、`fable_recovery_window`、`sort`、`direction`。页面在 L43780–43840 并行读取分组、今日摘要、池摘要、容量和列表。代理页 GET `/admin/outbound-proxies?page=...&limit=...` L46000–46008；标准 vendor 不会附带全局设置读取。用量页根据时间范围请求 `/admin/vendor-usage`，仅 admin/vendor-admin 才额外读取供应商列表和 owner 过滤 L85612–85679。

镜像记录的是客户端下载物及匿名可读 API，不是数据库或服务端源。授权登录后对可达 GET 的响应快照单列在离线 fixtures 中；当前观测列表为空，不应推断系统一直为空。任何动态数据和写操作无可验证的服务器实现合同。

## 第二部分：怪癖清单

| 编号 | 源站事实 | 处置 |
|---|---|---|
| Q1 | `/robots.txt` 与不存在的 `.map` URL 都收到 SPA HTML fallback；后者并非 sourcemap | 不当作源码或 robots 声明 |
| Q2 | `kZ` 有空 effect `useEffect(() => {}, [nt])`，L43844 | 保留客户端字节，不私自删除 |
| Q3 | 客户端 route guard 只是 UI 导航，不证明服务端授权，L86013–86075 | 离线 API 单独限制；不绕开守卫 |
| Q4 | vendor 登录从“后台登录”跳账号池而不是管理总览，L15329–15334 | 按源行为保留 |

## 第三部分：复刻结论

1. 只读镜像是字节裁判；`src/readable/index-CSkK2mlg` 的 59 片必须重拼原 chunk（`4f88be2e…`），`src/source/parts` 的 618 片必须重拼 pretty chunk（`8b44a6d4…`），再验证 pretty 与原包 token 相同（747,725 tokens）。
2. 浏览器运行由 `src/source/parts` 的 618 片重拼而成的 pretty JS（3,594,926 B，SHA-256 `8b44a6d43b1ef0da8846e571989d74501854e7d156cc06b335c846135fec48a0`），不是镜像中的压缩 JS 字节；源码化产物与原包通过 token 流等价门约束。镜像压缩 JS（SHA-256 `4f88be2ed83ec3c143029551e3c3cf53237cef2fa66ffc816d86dadb074b4fa3`）保持不变，主 CSS 保持字节相同；仅在 HTML/响应层本地化字体、补 `noindex`、供应商 GET 使用确定性离线 fixtures。
3. 路由和交互逻辑可研究客户端实现，服务端只重述已观测响应或显式离线模拟。未知状态/写操作返回有说明的非成功响应，绝不转发源站。
4. 私有本地交付不是公开部署或源站服务端复原；公开前由用户决定素材及标识的使用边界。
