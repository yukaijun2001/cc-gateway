# 客户端路由、权限与 API 调用坐标

> 研究用客户端证据，不是服务端接口规范。坐标均指 `../mirror/_pretty/index-BWX3RG5e.js` 的 **1-based 行号**；该文件是镜像原 bundle `../mirror/assets/index-BWX3RG5e.js` 的 `js-beautify@1.15.1` 排版件，token 流相等。原 bundle SHA-256：`679916b6798181e674efbbf7a195dc469c9358997a2521d3022bf276f8d1e28d`。`/api` 为调用封装添加的前缀（11440–11558），所以下文 `V`/`DI` 的路径是**传入封装的路径**；`fetch` 项已带 `/api`。仅对现有授权 `vendor/standard` 会话的少量只读响应作了去敏验证，范围、状态及 fixture 见 `runtime-api-contracts.md`；其余调用点仍只是客户端证据。

## 认证模型与路由守卫

角色判定见 14008–14037：`Ei(user)` 是 `role === "vendor"`；`Td` 是 `vendor_role === "admin"` 的 vendor；`rk` 是 admin 或 vendor admin；`Wy` 是 admin、account_viewer、vendor，或拥有 `account_pool_view` 权限者；`Y9` 是 admin 或 vendor；`ec` 仅 admin；`X9` 是任意非空用户。`V9` 另检查 vendor 的 `can_view_pool_accounts`，用于页面级可见性，不等同于路由守卫。

| 守卫 | 行 | 通过条件 | 不通过时 |
|---|---:|---|---|
| `f_e` | 85999–86012 | 匿名 | 已登录重定向 `/` |
| `h_e` | 85985–85998 | 已登录；加载期间显示 Loading | `/auth` |
| `B_e` | 86063–86075 | 已登录且非 vendor | vendor→`/admin/accounts`；匿名→`/auth` |
| `x_e` | 86033–86042 | `Wy(user)` | `/` |
| `g_e` | 86043–86052 | admin 或 vendor | `/` |
| `v_e` | 86053–86062 | admin 或 vendor | `/` |
| `p_e` | 86023–86032 | admin 或 vendor admin | `/admin/accounts` |
| `m_e` | 86013–86022 | admin | `/` |

`y_e` 在 86076–86257 定义路由树，初次挂载通过 `fetchMe` 取当前用户。API 状态在 11440–11700 附近：`access_token` 存于 localStorage；请求附 `Authorization: Bearer` 并携带 cookie；401 时按白名单判断，尝试 `POST /api/auth/refresh` 后重试一次，失败则清 token，必要时重定向 `/login`。**前端守卫不是服务端授权的证据**。

## 全部显式路由

下表 44 个显式 `path`（包含 `*` 和两个兼容重定向）；嵌套的 `iq` 是已认证页面的共同外壳。每行坐标指向 `y_e` 内的原始路由定义，而非猜测的业务函数。

| 路径 | 组件/动作 | 嵌套守卫 | 行 |
|---|---|---|---:|
| `/auth` | `fq` | `f_e` | 86085 |
| `/auth/callback` | `mq` | `f_e` | 86088 |
| `/admin-login` | `pq` | 无 | 86092 |
| `/key-usage` | `Zq` | 无 | 86095 |
| `/login` | → `/auth?mode=password-login` | 无 | 86098 |
| `/register` | → `/auth?mode=password-register` | 无 | 86104 |
| `/usage` | `$q` | `h_e` | 86114 |
| `/` | `hK` | `h_e` → `B_e` | 86119 |
| `/logs` | `vK` | `h_e` → `B_e` | 86122 |
| `/clients` | `NK` | `h_e` → `B_e` | 86125 |
| `/billing` | `FK` | `h_e` → `B_e` | 86128 |
| `/plans` | `WK` | `h_e` → `B_e` | 86131 |
| `/checkout/:planId` | `QK` | `h_e` → `B_e` | 86134 |
| `/checkout/result` | `lW` | `h_e` → `B_e` | 86137 |
| `/settings` | `dW` | `h_e` → `B_e` | 86140 |
| `/dev/kit` | `eK` | `h_e` | 86144 |
| `/admin/account` | → `/admin/accounts` | `h_e` → `x_e` | 86149 |
| `/admin/accounts` | `kZ` | `h_e` → `x_e` | 86155 |
| `/admin/proxies` | `$Z` | `h_e` → `g_e` | 86161 |
| `/admin/vendor-usage` | `d_e` | `h_e` → `v_e` | 86167 |
| `/admin/vendors` | `a_e` | `h_e` → `p_e` | 86173 |
| `/admin/vendors/:id` | `o_e` | `h_e` → `p_e` | 86176 |
| `/admin` | `BW` | `h_e` → `m_e` | 86182 |
| `/admin/policy-templates` | `nee` | `h_e` → `m_e` | 86185 |
| `/admin/onboarding` | `Bee` | `h_e` → `m_e` | 86188 |
| `/admin/cc-disguise` | `wee` | `h_e` → `m_e` | 86191 |
| `/admin/tls-profiles` | `Nee` | `h_e` → `m_e` | 86194 |
| `/admin/groups` | `Dee` | `h_e` → `m_e` | 86197 |
| `/admin/claude-openai-model-mappings` | `Oee` | `h_e` → `m_e` | 86200 |
| `/admin/users` | `Ree` | `h_e` → `m_e` | 86203 |
| `/admin/plans` | `Uee` | `h_e` → `m_e` | 86206 |
| `/admin/campaigns` | `Kee` | `h_e` → `m_e` | 86209 |
| `/admin/logs` | `dte` | `h_e` → `m_e` | 86212 |
| `/admin/log-export` | `Cte` | `h_e` → `m_e` | 86215 |
| `/admin/moderation-logs` | `Dte` | `h_e` → `m_e` | 86218 |
| `/admin/key-usage` | `Tte` | `h_e` → `m_e` | 86221 |
| `/admin/metrics` | `Pte` | `h_e` → `m_e` | 86224 |
| `/admin/account-lifecycle` | `zte` | `h_e` → `m_e` | 86227 |
| `/admin/alerts` | `ere` | `h_e` → `m_e` | 86230 |
| `/admin/audit` | `are` | `h_e` → `m_e` | 86233 |
| `/admin/system` | `Tre` | `h_e` → `m_e` | 86236 |
| `/admin/host-monitor` | `Yye` | `h_e` → `m_e` | 86239 |
| `/admin/kibana` | `Qye` | `h_e` → `m_e` | 86242 |
| `*` | → `/` | `h_e` | 86246 |

## API 分组导读

`V` 返回 JSON（11551–11553）；`DI` 返回文本（11555–11557）。以下 inventory 从钉定排版件的 AST 中采出 **276 个调用点、216 种不同 endpoint 表达式、235 种不同 HTTP 方法+表达式**；动态模板的 `${…}` 是原调用点里的客户端表达式，不表示已观测到真实响应。导读按用途分组；末尾表逐一列出调用坐标，避免把客户端线索误当服务端已存在/已授权的接口。

- **匿名和认证**：`/auth/methods|send-code|verify-code|complete-register|login|register-password|admin-login|logout|me`（11601–11696、15320、21416）；直接 `fetch` 访问 `/api/public/console-identifier` 与 `/api/public/key-usage[/{timeline,logs}]`（14331、16744–16830）。令牌刷新逻辑为独立 `fetch`（11499–11512）。
- **用户、客户端与订阅**：`/me/{dashboard,usage,logs,billing}`、`/clients`、`/groups`、`/plans`、`/subscription[/{pending,preview,subscribe,activate,order/:id}]`（15813–21416）；管理员另有客户端审批及启停操作（19399–19521、51899–51984）。
- **账号池、授权与代理**：`/admin/oauth-accounts` 的详情、OAuth 换取、凭据导入、刷新、批处理、容量/用量，`/admin/outbound-proxies` 的导入、测试、授权分配（26715、39560–46233）。仅将这些视为客户端 UI 实现细节，**不对未授权账号开展请求或凭据采集**。
- **厂商、模板、引导**：`/admin/vendors`、`/admin/vendor-usage`，`/admin/account-policy-templates`、`/admin/cc-disguise-templates`、`/admin/tls-profiles`、`/admin/sk-onboarding`（47445–51485、84436–85658）。
- **套餐和管理**：`/admin/groups`、`/admin/users`、`/admin/plans`、`/admin/invoices/model-pricing`、`/admin/campaigns`、`/admin/license`（11559–11579、51406–54412、60791–60850）。
- **监测与系统**：`/admin/request-logs`、`/admin/log-export/kafka`、`/admin/moderation-logs`、`/admin/usage/keys`、`/admin/metrics`、`/admin/alerts`、`/admin/audit`、`/admin/host-metrics`、`/admin/kibana/session`、`/admin/settings`、`/admin/system`（55168–62167、82908–84244）。

## 调用点明细（客户端推导，非服务端验证）

同一方法和 endpoint 模板的重复调用合并，保留所有出现行号。路径为 `V`/`DI` 参数时运行时加 `/api`；已写 `/api/…` 的是直接 `fetch`。`owner` 是排版 bundle 的顶层函数名，不代表已还原语义名。

### 匿名与认证（14 种方法+路径表达式）

| 方法 | 路径表达式 | 调用行 | owner |
|---|---|---|---|
| GET | `/auth/methods` | 11601 | `[top-level]` |
| POST | `/auth/send-code` | 11608 | `[top-level]` |
| POST | `/auth/verify-code` | 11616 | `[top-level]` |
| POST | `/auth/complete-register` | 11633 | `[top-level]` |
| POST | `/auth/login` | 11647 | `[top-level]` |
| POST | `/auth/register-password` | 11659 | `[top-level]` |
| POST | `/auth/logout` | 11673 | `[top-level]` |
| GET | `/auth/me` | 11681,11696 | `[top-level]` |
| GET | `/api/public/console-identifier` | 14331 | `PI` |
| POST | `/auth/admin-login` | 15320 | `pq` |
| POST | `/api/public/key-usage` | 16744,16822 | `Zq` |
| POST | `/api/public/key-usage/timeline` | 16774 | `Zq` |
| POST | `/api/public/key-usage/logs` | 16802 | `Zq` |
| PATCH | `/auth/me` | 21416 | `dW` |

### 用户、客户端与订阅（23 种方法+路径表达式）

| 方法 | 路径表达式 | 调用行 | owner |
|---|---|---|---|
| GET | `/clients?include_deleted=1` | 15813 | `$q` |
| GET | `/me/usage?${Be}` | 15838 | `$q` |
| GET | `/me/logs?${at}` | 15852 | `$q` |
| GET | `/me/dashboard?window=${t}` | 18304 | `hK` |
| GET | `/clients` | 18738,19391 | `NK, vK` |
| GET | `/me/logs?${S.toString()}` | 18751 | `vK` |
| PATCH | `/clients/${e.id}` | 19252 | `kK` |
| GET | `/groups` | 19407 | `NK` |
| POST | `/clients` | 19429 | `NK` |
| DELETE | `/clients/${j.id}` | 19449 | `NK` |
| POST | `/clients/${ie.id}/${qe?"enable":"disable"}` | 19469 | `NK` |
| POST | `/clients/${R.id}/rotate` | 19487 | `NK` |
| GET | `/me/billing` | 19999 | `FK` |
| GET | `/subscription/pending` | 20286 | `GK` |
| GET | `/plans` | 20478,20651 | `QK, WK` |
| GET | `/subscription` | 20478 | `WK` |
| GET | `/me/dashboard?window=7d` | 20478 | `WK` |
| POST | `/subscription/preview` | 20646 | `QK` |
| POST | `/subscription/subscribe` | 20669 | `QK` |
| POST | `/subscription/activate` | 21110 | `lW` |
| GET | `/subscription/order/${encodeURIComponent(n)}` | 21141,21170 | `lW` |
| POST | `/clients/${k}/suspend` | 51971 | `Mee` |
| POST | `/clients/${k}/activate` | 51984 | `Mee` |

### 账号池、OAuth 与代理（49 种方法+路径表达式）

| 方法 | 路径表达式 | 调用行 | owner |
|---|---|---|---|
| GET | `/admin/oauth-accounts/model-usage?${v}` | 26715 | `o4` |
| POST | `/admin/oauth-accounts/${t}/reauthorize` | 39560 | `kQ` |
| POST | `/admin/oauth-accounts/${t}/reauthorize/exchange` | 39583 | `kQ` |
| GET | `/admin/oauth-accounts/${e}` | 39811 | `MQ` |
| GET | `/admin/oauth-accounts/${e}/session-slots` | 39856 | `MQ` |
| GET | `/admin/oauth-accounts/${e}/disguise-status` | 39863 | `MQ` |
| PATCH | `/admin/oauth-accounts/${f.account.id}` | 39874,40043,40081,40105 | `MQ` |
| POST | `/admin/oauth-accounts/${f.account.id}/refresh` | 39901 | `MQ` |
| POST | `/admin/oauth-accounts/${f.account.id}/pull-identity` | 39940 | `MQ` |
| POST | `/admin/oauth-accounts/${f.account.id}/refresh-usage` | 39963 | `MQ` |
| POST | `/admin/oauth-accounts/${f.account.id}/clear-error` | 39987 | `MQ` |
| DELETE | `/admin/oauth-accounts/${f.account.id}` | 40012 | `MQ` |
| POST | `/admin/oauth-accounts/${f.account.id}/inference-backend` | 40142 | `MQ` |
| DELETE | `/admin/oauth-accounts/${f.account.id}/disguise-template` | 40170 | `MQ` |
| PUT | `/admin/oauth-accounts/${f.account.id}/cc-template` | 40193 | `MQ` |
| POST | `/admin/oauth-accounts/import-by-session-key/proxy-preview` | 41793,42292,47873 | `cZ, hee` |
| POST | `/admin/oauth-accounts/auth-url` | 41911 | `cZ` |
| POST | `/admin/oauth-accounts/exchange` | 41990 | `cZ` |
| POST | `/admin/oauth-accounts/import-rt` | 42024 | `cZ` |
| POST | `/admin/oauth-accounts/api-key` | 42093 | `cZ` |
| POST | `/admin/oauth-accounts/import-by-session-key/batch` | 42132,42195 | `cZ` |
| POST | `/admin/outbound-proxies/${J.id}/test` | 42268 | `cZ` |
| POST | `/admin/outbound-proxies/test-all` | 42311,46187,47908 | `IZ, cZ, hee` |
| GET | `/admin/oauth-accounts/usage-windows?ids=${encodeURIComponent(ct.join(","))}` | 43733 | `kZ` |
| GET | `/admin/oauth-accounts/usage-windows/all` | 43761 | `kZ` |
| GET | `/admin/oauth-accounts/today-summary` | 43782 | `kZ` |
| GET | `/admin/oauth-accounts/pool-summary` | 43786 | `kZ` |
| GET | `/admin/oauth-accounts/effective-capacity` | 43801 | `kZ` |
| GET | `/admin/oauth-accounts/bulk-refresh/${Z.id}` | 43849 | `kZ` |
| GET | `/admin/oauth-accounts/bulk-inference-backend/${ot.id}` | 43868 | `kZ` |
| POST | `/admin/oauth-accounts/bulk-system-rewrite` | 44031 | `kZ` |
| POST | `/admin/oauth-accounts/bulk-update` | 44082 | `kZ` |
| POST | `/admin/oauth-accounts/bulk-assign-owner` | 44100 | `kZ` |
| POST | `/admin/oauth-accounts/bulk-delete` | 44138 | `kZ` |
| POST | `/admin/oauth-accounts/bulk-refresh` | 44175 | `kZ` |
| GET | `/admin/oauth-accounts/bulk-refresh/${Ge.run_id}` | 44184 | `kZ` |
| POST | `/admin/oauth-accounts/bulk-inference-backend` | 44220 | `kZ` |
| GET | `/admin/oauth-accounts/bulk-inference-backend/${Er.run_id}` | 44227 | `kZ` |
| GET | `/admin/oauth-accounts/bulk-inference-backend/${ta}` | 44232 | `kZ` |
| GET | `/admin/outbound-proxies?${Ie.toString()}` | 46005 | `IZ` |
| PATCH | `/admin/outbound-proxies/${ue.id}` | 46052 | `IZ` |
| GET | `/admin/outbound-proxies/${ue.id}/vendor-grants` | 46072 | `IZ` |
| PUT | `/admin/outbound-proxies/${ge.id}/vendor-grants` | 46087 | `IZ` |
| POST | `/admin/outbound-proxies/delete-batch` | 46122 | `IZ` |
| POST | `/admin/outbound-proxies/${ue.id}/test` | 46155 | `IZ` |
| POST | `/admin/outbound-proxies/test-all-disable-failed` | 46210 | `IZ` |
| POST | `/admin/outbound-proxies/import` | 46233 | `IZ` |
| GET | `/admin/outbound-proxies?limit=1000&available_for_binding=1` | 49128 | `Bee` |
| GET | `/admin/outbound-proxies?${vr.toString()}` | 84510 | `a_e` |

### 模板、伪装、TLS 与引导（27 种方法+路径表达式）

| 方法 | 路径表达式 | 调用行 | owner |
|---|---|---|---|
| GET | `/admin/cc-disguise-templates` | 39866,41710,49126,50405,84458 | `Bee, MQ, a_e, cZ, wee` |
| GET | `/admin/account-policy-templates` | 41725,47445,84458 | `a_e, cZ, nee` |
| DELETE | `/admin/account-policy-templates/${j.id}` | 47495 | `nee` |
| POST | `/admin/account-policy-templates/${j.id}/set-default` | 47505 | `nee` |
| GET | `/admin/sk-onboarding/queue?status=${on.join(",")}&page=${v}&page_size=100${rt}` | 49126 | `Bee` |
| GET | `/admin/sk-onboarding/tasks` | 49126 | `Bee` |
| GET | `/admin/sk-onboarding/runs?limit=200` | 49126 | `Bee` |
| GET | `/admin/sk-onboarding/queue-events?limit=200` | 49126 | `Bee` |
| POST | `/admin/sk-onboarding/queue` | 49187 | `Bee` |
| POST | `/admin/sk-onboarding/queue/${Z.id}/prebind` | 49205 | `Bee` |
| POST | `/admin/sk-onboarding/queue/retry` | 49221 | `Bee` |
| POST | `/admin/sk-onboarding/queue/delete` | 49253 | `Bee` |
| DELETE | `/admin/sk-onboarding/queue/${Z.id}` | 49272 | `Bee` |
| PATCH | `/admin/sk-onboarding/queue/${q.id}/config` | 49285 | `Bee` |
| DELETE | `/admin/sk-onboarding/tasks/${Z}` | 49326 | `Bee` |
| GET | `/admin/tls-profiles` | 50417,51002,51035 | `Nee, wee` |
| GET | `/admin/cc-disguise-templates/system/default` | 50433 | `wee` |
| GET | `/admin/cc-disguise-templates/${Oe.id}` | 50442 | `wee` |
| PATCH | `/admin/cc-disguise-templates/${v.id}` | 50479 | `wee` |
| POST | `/admin/cc-disguise-templates` | 50485 | `wee` |
| POST | `/admin/cc-disguise-templates/${Oe.id}/clone` | 50499 | `wee` |
| POST | `/admin/cc-disguise-templates/${Oe.id}/set-default` | 50516 | `wee` |
| DELETE | `/admin/cc-disguise-templates/${U.id}` | 50535 | `wee` |
| POST | `/admin/tls-profiles` | 51116 | `Nee` |
| PATCH | `/admin/tls-profiles/${le.id}` | 51120 | `Nee` |
| PATCH | `/admin/tls-profiles/${f}` | 51126 | `Nee` |
| DELETE | `/admin/tls-profiles/${Y.id}` | 51142 | `Nee` |

### 厂商与厂商用量（10 种方法+路径表达式）

| 方法 | 路径表达式 | 调用行 | owner |
|---|---|---|---|
| GET | `/admin/vendors` | 15821,43782,46072,84436,85636 | `$q, IZ, a_e, d_e, kZ` |
| GET | `/admin/vendors?include_usage=true` | 84440 | `a_e` |
| PATCH | `/admin/vendors/${qt.id}` | 84555 | `a_e` |
| POST | `/admin/vendors` | 84587 | `a_e` |
| PATCH | `/admin/vendors/${A.id}` | 84605 | `a_e` |
| POST | `/admin/vendors/${A.id}/password` | 84622 | `a_e` |
| DELETE | `/admin/vendors/${oe.id}` | 84647 | `a_e` |
| POST | `/admin/vendors/export` | 84694 | `a_e` |
| GET | `/admin/vendors/${e}` | 85455 | `o_e` |
| GET | `/admin/vendor-usage?${q.toString()}` | 85658 | `d_e` |

### 后台用户、组与计费（43 种方法+路径表达式）

| 方法 | 路径表达式 | 调用行 | owner |
|---|---|---|---|
| GET | `/admin/clients/pending` | 19399 | `NK` |
| POST | `/admin/clients/${ie}/approve` | 19507 | `NK` |
| POST | `/admin/clients/${ie}/reject` | 19521 | `NK` |
| GET | `/admin/groups` | 43780,47445,49126,51406,52798,55195,58439,84458 | `Bee, Dee, Ree, a_e, dte, ere, kZ, nee` |
| PATCH | `/admin/groups/${f.id}` | 51444 | `Dee` |
| POST | `/admin/groups` | 51450 | `Dee` |
| DELETE | `/admin/groups/${A.id}` | 51466 | `Dee` |
| PATCH | `/admin/groups/${z.id}` | 51485 | `Dee` |
| POST | `/admin/users/${e.id}/ban` | 51899 | `Mee` |
| POST | `/admin/users/${e.id}/unban` | 51912 | `Mee` |
| POST | `/admin/groups/clients/${k}` | 51925 | `Mee` |
| POST | `/admin/clients/${k}/approve` | 51940 | `Mee` |
| POST | `/admin/clients/${k}/reject` | 51955 | `Mee` |
| GET | `/admin/plans` | 52154,52956,53899 | `Hee, Iee, Pee` |
| GET | `/admin/users/${e.id}/subscriptions` | 52154 | `Pee` |
| POST | `/admin/users/${e.id}/role` | 52179 | `Pee` |
| PATCH | `/admin/users/${e.id}` | 52196 | `Pee` |
| POST | `/admin/users/${e.id}/subscriptions/preview` | 52223 | `Pee` |
| POST | `/admin/users/${e.id}/subscriptions` | 52245 | `Pee` |
| PATCH | `/admin/plans/subscriptions/${T.id}` | 52264 | `Pee` |
| DELETE | `/admin/plans/subscriptions/${G.id}` | 52286 | `Pee` |
| GET | `/admin/users?${C.toString()}` | 52798 | `Ree` |
| PATCH | `/admin/plans/${T}` | 53014 | `Iee` |
| PATCH | `/admin/plans/${o.id}` | 53039 | `Iee` |
| POST | `/admin/plans` | 53042 | `Iee` |
| DELETE | `/admin/plans/${j.id}` | 53056 | `Iee` |
| PATCH | `/admin/plans/${j.id}` | 53065 | `Iee` |
| GET | `/admin/invoices/model-pricing` | 53454 | `Fee` |
| PATCH | `/admin/invoices/model-pricing/${o.id}` | 53526 | `Fee` |
| POST | `/admin/invoices/model-pricing` | 53537 | `Fee` |
| DELETE | `/admin/invoices/model-pricing/${A.id}` | 53562 | `Fee` |
| GET | `/admin/plans/subscriptions` | 53899 | `Hee` |
| GET | `/admin/users?limit=200` | 53899 | `Hee` |
| POST | `/admin/plans/subscriptions/grant` | 53918 | `Hee` |
| DELETE | `/admin/plans/subscriptions/${T.id}` | 53938 | `Hee` |
| POST | `/admin/users/${y.user_id}/balance/adjust` | 53954 | `Hee` |
| GET | `/admin/campaigns` | 54306 | `Kee` |
| GET | `/admin/campaigns/${j}/stats` | 54325 | `Kee` |
| PATCH | `/admin/campaigns/${f.id}` | 54390 | `Kee` |
| POST | `/admin/campaigns` | 54396 | `Kee` |
| DELETE | `/admin/campaigns/${k.id}` | 54412 | `Kee` |
| GET | `/admin/invoices/model-pricing?source=license` | 60791 | `pre` |
| PATCH | `/admin/invoices/model-pricing/${h.id}` | 60850 | `pre` |

### 日志、审计与监控（27 种方法+路径表达式）

| 方法 | 路径表达式 | 调用行 | owner |
|---|---|---|---|
| GET | `/admin/request-logs?${qe}` | 55168 | `dte` |
| GET | `/admin/request-logs/${q}` | 55181 | `dte` |
| DELETE | `/admin/request-logs` | 55229 | `dte` |
| GET | `/admin/log-export/kafka` | 56256 | `Cte` |
| GET | `/admin/log-export/kafka/status` | 56267 | `Cte` |
| PUT | `/admin/log-export/kafka` | 56346 | `Cte` |
| POST | `/admin/log-export/kafka/test` | 56371 | `Cte` |
| GET | `/admin/moderation-logs?${W.toString()}` | 56902 | `Dte` |
| GET | `/admin/usage/keys?${j}` | 57256 | `Tte` |
| GET | `/admin/metrics?window=${e}` | 57593 | `Pte` |
| GET | `/admin/alerts/rules` | 58439,58446 | `ere` |
| GET | `/admin/alerts/channels` | 58439,58442 | `ere` |
| GET | `/admin/alerts/summary` | 58446 | `ere` |
| GET | `/admin/alerts/deliveries?limit=100` | 58456 | `ere` |
| PUT | `/admin/alerts/rules/${j.id}` | 58523 | `ere` |
| POST | `/admin/alerts/rules` | 58526 | `ere` |
| DELETE | `/admin/alerts/rules/${Q.id}` | 58542 | `ere` |
| PUT | `/admin/alerts/channels/${L.id}` | 58605 | `ere` |
| POST | `/admin/alerts/channels` | 58608 | `ere` |
| POST | `/admin/alerts/channels/${Q.id}/test` | 58623 | `ere` |
| DELETE | `/admin/alerts/channels/${Q.id}` | 58641 | `ere` |
| POST | `/admin/alerts/rules/${Q.id}/ack` | 58659 | `ere` |
| POST | `/admin/alerts/deliveries/${Q.id}/retry` | 58676 | `ere` |
| GET | `/admin/audit?${T.toString()}` | 59528 | `are` |
| GET | `/admin/network-quality` | 82908 | `Aye` |
| GET | `/admin/host-metrics?intervalMs=${S}` | 84143 | `Yye` |
| POST | `/admin/kibana/session` | 84244 | `Qye` |

### 设置、系统与许可证（40 种方法+路径表达式）

| 方法 | 路径表达式 | 调用行 | owner |
|---|---|---|---|
| GET | `/admin/license/status` | 11559 | `d9` |
| POST | `/admin/license/refresh` | 11563 | `h9` |
| POST | `/admin/license/offline` | 11569 | `f9` |
| POST | `/admin/license/online` | 11576 | `m9` |
| GET | `/admin/system/gateway/workers` | 11583 | `p9` |
| POST | `/admin/system/gateway/workers` | 11587 | `x9` |
| GET | `/admin/settings/console-identifier` | 14224,60389 | `cre, iq` |
| GET | `/admin/settings` | 46005,59832,60485,60700,61548 | `IZ, Tre, Zm, fre, hre` |
| PUT | `/admin/settings/${W3}` | 46266 | `IZ` |
| PUT | `/admin/settings/${B.key}` | 59849 | `Zm` |
| GET | `/admin/settings/inbound-moderation` | 59937 | `lre` |
| PUT | `/admin/settings/inbound-moderation` | 59955 | `lre` |
| GET | `/admin/settings/request-log-categories` | 60201 | `ore` |
| PUT | `/admin/settings/request-log-categories` | 60226 | `ore` |
| PUT | `/admin/settings/console_identifier` | 60401 | `cre` |
| PUT | `/admin/settings/${KT}` | 60539 | `hre` |
| PUT | `/admin/settings/${JT}` | 60714 | `fre` |
| PUT | `/admin/settings/cny_to_usd_rate` | 61621 | `Tre` |
| PUT | `/admin/settings/request_log_detail_mode` | 61642 | `Tre` |
| PUT | `/admin/settings/request_log_retention_days` | 61672 | `Tre` |
| PUT | `/admin/settings/usage_refresh_enabled` | 61703 | `Tre` |
| PUT | `/admin/settings/usage_refresh_interval_minutes` | 61708 | `Tre` |
| PUT | `/admin/settings/network_error_same_account_retries` | 61768 | `Tre` |
| PUT | `/admin/settings/network_error_after_same_account_policy` | 61773 | `Tre` |
| PUT | `/admin/settings/network_error_max_retries` | 61778 | `Tre` |
| PUT | `/admin/settings/network_error_header_timeout_seconds` | 61783 | `Tre` |
| PUT | `/admin/settings/selection_detached_fallback_enabled` | 61788 | `Tre` |
| PUT | `/admin/settings/selection_detached_fallback_attempts` | 61793 | `Tre` |
| PUT | `/admin/settings/network_error_first_token_timeout_seconds` | 61798 | `Tre` |
| PUT | `/admin/settings/messages_missing_stream_policy` | 61824 | `Tre` |
| PUT | `/admin/settings/force_cache_ttl_5m_all` | 61846 | `Tre` |
| PUT | `/admin/settings/server_web_search_side_query_normalize_enabled` | 61870 | `Tre` |
| PUT | `/admin/settings/server_web_search_side_query_model` | 61875 | `Tre` |
| PUT | `/admin/settings/auth_enabled_methods` | 61908 | `Tre` |
| PUT | `/admin/settings/prebill_usd` | 61938 | `Tre` |
| PUT | `/admin/settings/client_quota_5h_limit_percent` | 61967 | `Tre` |
| GET | `/admin/system/info` | 61987 | `Tre` |
| GET | `/admin/system/components` | 62000 | `Tre` |
| GET | `/admin/system/gateway` | 62124 | `Tre` |
| POST | `/admin/system/reload` | 62167 | `Tre` |

### 其他后台调用（2 种方法+路径表达式）

| 方法 | 路径表达式 | 调用行 | owner |
|---|---|---|---|
| GET | `/admin/overview?${p.toString()}` | 21739 | `BW` |
| GET | `/admin/claude-openai-model-mappings` | 51748 | `Oee` |

## 2026-10-17 build delta

> 本节坐标指 `../mirror/_pretty/index-CSkK2mlg.js`（89265 行 / 3594926 字节；原 bundle `../mirror/assets/index-CSkK2mlg.js`，SHA-256 `4f88be2ed83ec3c143029551e3c3cf53237cef2fa66ffc816d86dadb074b4fa3`）。上方各节坐标仍指旧构建 `index-BWX3RG5e.js`，两套行号不可混用。

复现命令（在项目根目录下）：

```sh
grep -oE 'Q\(\s*"(/[^"]*)"' mirror/_pretty/index-CSkK2mlg.js | sort -u   # 108 条字面量路径
grep -n 'Q(`' mirror/_pretty/index-CSkK2mlg.js                          # 模板串路径（28746 起 docker-console 族）
```

统计：293 个 `Q(...)` 调用点（含模板串），其中 160 个为字面量路径调用；108 条唯一路径；**235 条唯一 method+path 表达式**；按调用点的方法分布 GET 82 / POST 52 / PUT 24 / PATCH 1 / DELETE 1（16 条路径带两种方法）。逐路径清单见 `census/api-calls-20261017.tsv`，服务端合同见 `backend-api-inventory.md`（endpoints 236–263）。

封装位置（新构建）：`const Zw = "/api"` 在 11433；`o4` 是真正 `fetch`（11494 起，`credentials: "include"`）；`Q` 在 11549（`return o4(e, t, r => r.json())`）。401 重试白名单 `s9` 与旧构建一致。

### 新增 / 变更的调用面（旧构建清单未覆盖，28 条）

| 方法 | 路径表达式 | 行 | owner | 客户端读取 |
|---|---|---:|---|---|
| GET | `/admin/archived-accounts?${...}` | 47036 | `Lee` | `{items,total}`（列表） |
| GET | `/admin/archived-accounts/${id}` | 47060 | `G` | 账户对象；缺失→404 |
| GET | `/admin/archived-accounts/owners` | 47022 | `Lee` | `{items}` |
| POST | `/admin/claude-openai-model-mappings` | 53988 | `z` | 写入；仅读 2xx |
| PATCH | `/admin/claude-openai-model-mappings/${id}` | 53985 | `z` | 写入；仅读 2xx |
| DELETE | `/admin/claude-openai-model-mappings/${id}` | 54002 | `z` | 仅读 2xx |
| GET | `/admin/docker-console/${id}/sessions` | 28756 | `qV` | `{sessions,...}` |
| POST | `/admin/docker-console/${id}/sessions/${sid}/restart` | 28760 | `KV` | 仅读 2xx |
| POST | `/admin/docker-console/${id}/sessions/${sid}/remove` | 28766 | `WV` | 仅读 2xx |
| POST | `/admin/docker-console/${id}/container/restart` | 28772 | `JV` | 仅读 2xx |
| POST | `/admin/docker-console/${id}/ws-ticket` | 28778 | `VV` | `{ticket,...}` |
| GET | `/admin/docker-console/${id}/logs/${sid}?session=${s}` | 28784 | `_0` | 日志行 |
| GET | `/admin/docker-console/${id}/logs/${sid}/${cursor}?session=${s}` | 28788 | `YV` | 日志行（游标） |
| GET | `/admin/invoices/billing-evaluation-failures` | 56118 | `R` | `{failures:[{trace_id,...}]}` |
| POST | `/admin/invoices/model-pricing/preview` | 56236 | `R` | `{billing_expression,tokens,request}`→预览 |
| POST | `/admin/oauth-accounts/${id}/reauthorize/${runId}` | 40471 | `Y` | 对象 |
| GET | `/admin/outbound-proxies/test-runs/latest` | 42284 | `Vk` | `{run}` |
| GET | `/admin/outbound-proxies/test-runs/${runId}?limit=1` | 42295 | `Vk` | `{run:{id,...}}` |
| POST | `/admin/outbound-proxies/test-runs/${runId}/cancel` | 42325 | `Vk` | `{run}` |
| GET | `/admin/proxy-error-events?${...}` | 48814 | `Wee` | `{rows,total}` |
| GET | `/admin/proxy-error-events/settings` | 48493 | `Gee` | `{level,retention_days}` |
| PUT | `/admin/proxy-error-events/settings` | 48538 | `Gee` | 回显 `{level,retention_days}` |
| GET | `/admin/proxy-error-events/summary?${...}` | 48509 | `Gee` | 汇总对象 |
| POST | `/admin/vendor-usage/queries` | 88629 | `ue` | `{task,result}` |
| GET | `/admin/vendor-usage/queries/${id}?page=&account_page=` | 88585 | `Ct` | `{task,result}` |
| DELETE | `/admin/vendor-usage/queries/${id}` | 88664 | `ye` | 仅读 2xx |
| GET | `/auth/features` | 11733 | `f9` | `{openaiFeaturesEnabled}` |
| GET | `/clients/${id}/ips?days=30` | 19086 | `_W` | `{ips}` |

### 新构建已不再调用（服务端仍保留，合同标注 legacy）

| 方法 | 路径 | 说明 |
|---|---|---|
| DELETE | `/admin/oauth-accounts/${id}` | 旧构建删除账户；新构建改走 `/bulk-delete` 形态之外的入口，本构建不再调 |
| GET | `/admin/vendor-usage` | 被 `/admin/vendor-usage/queries` 异步查询取代 |
| GET | `/public/console-identifier` | 新构建不再调（服务端仍保留） |
| POST | `/admin/oauth-accounts/${id}/reauthorize/exchange` | 新构建改为 `POST /reauthorize/${runId}` |
| POST | `/admin/oauth-accounts/bulk-delete` | 新构建不再调 |
| POST | `/admin/outbound-proxies/test-all` | 新构建改为逐条 `/test-runs` 形态 |
| POST | `/admin/outbound-proxies/test-all-disable-failed` | 同上 |
| POST | `/admin/vendors/export` | 新构建不再调 |
| POST | `/public/key-usage` | 新构建不再调 |
| POST | `/public/key-usage/logs` | 新构建不再调 |
| POST | `/public/key-usage/timeline` | 新构建不再调 |

### 归属修正：docker-console 族走 `/api`

`L28746 const Du = e => \`/admin/docker-console/\${e}\`;`，其后 28756 / 28760 / 28766 / 28772 / 28778 / 28784 / 28788 的七个调用点全部是 `Q(...)`，即走 `/api` 封装；只有 28797 `c4(\`\${Du(e)}/logs/blobs/...\`)` 是文本 helper，不计入 JSON 合同面。

<!-- API_INVENTORY_END -->
