# Session Slots 客户端绑定、空闲保留及事件记录修复

## 问题与证据

会话 ID 已显示，但展开后仍为“无绑定客户端”“无历史事件”。原实现只在 `gateway_leases` 中记录在途请求；认证后的客户端没有写入槽位，也没有任何事件写入路径。请求完成就删除租约，因此无法保留空闲槽位或统计跨请求复用。详情页还会缓存第一次查询的结果。

修复前，使用真实 HTTP 调用 `ClaudeGateway.handle()` 的回归稳定失败：期望绑定 `wutong`，实际 `bound_clients` 为 `[]`。修复后的同一回归通过，并确认第二次调用后有复用计数及 `idle` 状态。

参考截图只证明目标站有绑定标签、空闲槽位和历史事件；本次不声称获得其私有调度实现。以下是当前项目实现的明确规则。

## 实现规则

- **并发与会话分开保存**：`gateway_leases` 仍表示在途请求；新增 `gateway_sessions` 表示可复用槽位，两者通过 `session_slot_id` 关联。保存在现有 PostgreSQL `oauth_accounts.extras`，无需清库或新增 SQL 迁移。
- **真实客户端绑定**：保存认证客户端的记录 ID 和名称；没有名称则生成稳定的 `auto:…` 显示标签，不保存 API Key 明文、哈希或用户请求内容。
- **身份隔离**：API 客户端记录 ID 与调用方 session ID 共同确定会话。不同令牌记录使用相同 session ID 不会合并。没有调用方 session ID 时仍生成新的 ID，不假定所有调用属于同一个会话。
- **稳定转发标识**：基于账号及上述会话身份派生 UUID，实际用于出站 session header；若入站 metadata 有 session 字段，一并对应更新。固定模板占位值不会覆盖这个会话标识。Native 与 Docker 内置运行时共用此路径。
- **空闲与复用**：请求完成、失败或取消会释放自己的请求租约。最后一条租约释放时，槽位转为 `idle`，按照 `session_ttl_seconds` 保留；缺省为 3600 秒。再次使用同一槽位记录 `reused`，计数加一；同一会话的并行请求仍分别计入请求并发。
- **容量与回收**：有 `max_sessions` 上限时，满池只淘汰最久未使用的空闲槽位，记录 `evicted` 和实际旧/新客户端；全部忙碌则交由现有账号池选择其他账号或返回繁忙。减少上限也不打断已有活动请求。显式 `max_sessions=0` 保持共享调度，不持久绑定空闲槽位。
- **有界历史**：每账号保存最近 200 条真实 `bound`、`reused`、`idle`、`evicted`、`expired` 事件。到期槽位在读取时不再展示，后续调度时清理并记录到期事件。不把正常释放伪装为淘汰。
- **稳定槽号与统计**：保留槽号，前端按槽号着色；并发只统计活动请求，会话统计包含未过期的空闲绑定，避免沿用旧快照里的假并发。
- **详情刷新**：槽位页打开时读取，之后每 5 秒刷新；关闭、切换账号或离开标签后停止。短暂接口错误保留最近真实快照并重试，迟到响应不会写入已关闭的详情。

```mermaid
stateDiagram-v2
    [*] --> active: 认证客户端首次绑定 / bound
    active --> active: 同会话新请求 / reused
    active --> idle: 最后一个请求租约释放 / idle
    idle --> active: 同会话再次使用 / reused
    idle --> [*]: 空闲到期 / expired
    idle --> [*]: 满池被替换或缩减容量 / evicted
```

核心文件：`server/src/domain/gateway-sessions.ts`、`claude-gateway.ts`、`console-data.ts`，以及 `src/pages/accounts/account-details.tsx`、`account-detail-panels.tsx` 和对应类型。

## 验证

```sh
npm --prefix server run build
npm run build
# 两个变量指向一次性临时数据库，禁止指向生产业务库。
TEST_DATABASE_URL=TEMP_DATABASE_URL GATEWAY_HTTP_TEST_DATABASE_URL=TEMP_DATABASE_URL \
  node --test server/test/*.test.mjs
node --test baseline/frontend/tests/account-details-migration.test.mjs \
  baseline/frontend/tests/account-detail-panels-migration.test.mjs
```

- 后端全量：**254 项通过，0 失败，0 跳过**。包含真实 PostgreSQL 六角色 HTTP、流式/非流式转发、账务、槽位接口权限，以及多实例事务并发、重读和重启恢复。
- 专门回归包含相同 session ID 的跨客户端隔离、活动槽位不可被淘汰、TTL、旧租约兼容、事件上限、容量调整、幂等释放、客户端取消、出站标识及 Docker 运行时转发。
- 前端这两个文件共 17 项：**16 项通过，1 项历史对照失败**。失败是修改前 `HEAD` 就存在的只读提示文案差异：旧快照“直属子账号上的号…”与当前“只读查看；修改由账号归属人操作。”不一致。已用 `HEAD` 的实际页面源码单独重跑确认同一失败，未更新旧快照来掩盖它。新增轮询、迟到响应隔离及稀疏槽号显示回归通过。
- 网关和网页 Docker 镜像（本机 Linux ARM64）构建通过；镜像内编译产物对独立 PostgreSQL 16 容器执行上述两个真实数据库集成测试，全部通过。
- 生产镜像入口启动、Nginx→Gateway `/readyz`、认证方式接口、SPA 200 和匿名管理接口 401 通过。
- 前端构建确认 CSS 仍为原 1719 项声明和 58 项 `@property` 注册，未修改页面样式。
- 验证使用受控本地上游，未调用真实 Claude 账号，也未在云服务器或 AMD64 运行生产验收。

## 升级与旧数据

需要重新构建并部署网关和网页镜像才会在线生效。账号、用户、角色、账务、代理和密钥不需要删除。旧租约能保留真实已有 ID；旧版未记录的绑定和事件不追溯补造。部署后新请求开始记录完整生命周期。

本次尚未提交、推送或部署；之前未提交的账号策略权限修复保留不变。
