# 请求协议与数据库连接池修复（2026-11-10）

本次仅修改本地 `baota` 工作区，保留前次 Thinking、账号选择 503 和生产 Worker 路径修复。尚未提交、推送或部署。截图中的部分错误被界面截断，因此以下分别记录已证实的代码路径与仍无法判断的历史请求数据。

## 截图对应处理

| 截图 | 问题 | 修复与边界 |
| --- | --- | --- |
| 1：Fable 5.1 / Thinking 与强制工具冲突 | 前次本地兼容修复尚未部署。 | 保留 `normalizeThinkingToolChoice`：协调 Thinking 与强制工具配置，覆盖模板与直通路径，不修改工具 Schema、参数或签名历史。部分模型会改为 auto，不能宣称仍保证指定工具必定执行。 |
| 2、5：`tool_use` 配对错误 | 截图缺完整错误。源码确认普通文本可能排到已有结果之前，尤其在未安装历史工具被转为文本后。也可能是调用方截断历史、漏传结果。 | 将同一用户消息内的已有 `tool_result` 稳定排到普通文本前；保留真实内容、调用 ID、并行结果。不跨 assistant 回合重配；确实缺失、重复或无对应调用的结果返回可定位的本地 400，不伪造工具执行结果。 |
| 3：图片 base64 错误 | 截图没有完整 base64 错误和原始图片，无法判断究竟是 MIME 不符、编码、尺寸或文件损坏。 | 对协议位置内的图片移除 Data URI 前缀与 ASCII 空白，严格核对 base64，按图片文件头校正 JPEG/PNG/GIF/WebP 的 MIME。保持解码后字节一致。非法编码或非支持图片头在请求入池前拒绝；文件头校验不是完整图像解码，不能保证修复损坏文件或超限尺寸，不压缩、不删除、不伪造图片，不抓取远程 URL。 |
| 4：`timeout exceeded when trying to connect` | 已在项目实际依赖 `pg-pool/index.js` 找到相同错误文本，它发生在等待连接池 checkout 超时。不能当成 Claude 限流或上游代理超时。 | 本地复现：两个数据库连接，一个长写事务持有全局写锁，另外 8 个写入排队时占满连接池，读请求抛出相同文本。写操作改为取得连接前在进程内排队，跨实例 SQL advisory lock 保留；连接池耗尽明确返回 `database_pool_timeout` / 503，不记为账号上游错误。云端当时是否有同样压力仍需当时数据库指标/日志确认。 |
| 5：`messages.1.output_config: Extra inputs…` | `output_config` 被放入消息对象，原规范化只处理 max_tokens/safeguards。 | 仅从消息、系统块、消息内容块这些协议位置提升到请求最外层；最外层已有值优先。工具输入、工具 Schema、JSON 输出 Schema 与历史 Thinking 字符串保持不动。 |
| 6：`thinking.adaptive.display` 枚举错误 | 非法 display 值原样发往上游。 | 保留 `summarized`、`omitted` 和 null；移除其他值使用官方默认。Adaptive 不携带 manual budget。不是把图片、模型或工具内容当成 Thinking 配置清洗。 |

## 数据库与上游超时分开处理

- `PostgresStore.transact` 和 `touchSession` 在申请数据库连接前按实际 Pool 对象排队；写事务仍有 BEGIN/COMMIT/ROLLBACK、原 SQL 全局锁和 changed-row 写入，未放宽一致性。
- 队列失败不阻塞后续写入；连接在 finally 中归还。没有增大连接数或等待时间，没有清库/迁移数据，也没有把所有数据库错误吞掉。
- `database_pool_timeout` 不设置 OAuth 账号 `upstream_error`。选择账号时遇到它返回明确 503、request_id 和 Retry-After；准备请求阶段的同类错误在网关来源日志中标识。
- 真正 Node/undici 的 CONNECT / HEADERS / BODY 超时按 `cause.code` 区分成对应 504；不依赖模糊英文文本，不把 pg-pool 文本归为上游连接超时。
- 对发生在连接建立阶段的已知上游超时，按原重试次数和总时间预算尝试同调用组其他合格账号及其绑定代理。没有绕过代理直连、跨组取账号，也没有在收到流式内容后重新发起推理。所有绑定出口都不可达时仍然失败，代码不能修复真实网络故障。

## 修改文件

- `server/src/domain/request-protocol.ts`：图片封装、工具结果顺序及完整性校验。
- `server/src/domain/cc-request-rewrite.ts`：协议位置的配置提升、Thinking display、模板模式规范化。
- `server/src/domain/claude-gateway.ts`：Native/Docker/直通入口、可定位本地校验错误、同组连接失败切换、数据库错误来源。
- `server/src/domain/upstream-timeouts.ts`：解开 fetch 嵌套 cause，保留准确超时阶段。
- `server/src/domain/adapters.ts`：申请数据库连接前的写队列与连接池错误分类。

前端样式、依赖版本、单 JS/CSS Bundle、TLS 指纹、账号倍率、调用组权限及 Batch 禁用规则未改变。前次未提交的文件继续保留。

## 验证结果

- 新协议测试先在原代码出现 7 项失败，再修复通过；实际 PostgreSQL 写压力测试先复现相同错误，修复后通过。不是只验证异常文本映射。
- strict TypeScript 构建通过。
- 完整服务端回归 381 项：365 通过、16 项专用环境未配置跳过、0 失败。
- 原有业务回归 83 项全部通过。
- 生产 Docker 镜像构建通过；Node 22.22.3 中协议、Thinking、模型发现、PostgreSQL 多实例与连接压力 40 项全部通过，无跳过。
- 生产镜像内额外验证编译 Worker 模块路径和真实 Worker → 本机可信 HTTPS 转发，2 项通过；后者检查 24 种模型/四种策略/JSON、SSE、count_tokens 组合，验证实际收到的图片封装、配置层级、工具结果顺序与 Thinking。
- 已验证连接超时在同组账号间切换、各账号继续走绑定代理、其他组不被使用、租约全部释放；数据库压力不污染账号健康错误。
- 图片用完整小 PNG 样本验证原始字节保留；不宣称做过真实上游图片解码或尺寸处理。
- 测试使用本机受控上游和独立临时 PostgreSQL，没有调用真实 Claude 付费推理、没有连接或修改云服务器。测试保持 Git 忽略，生产镜像不携带测试源码。

## 契约核对

官方文档端点此次访问返回 403，转而直接读取官方 TypeScript SDK 的 `messages.ts` 类型：Thinking display 接受 summarized/omitted/null；base64 图片的 MIME 为 JPEG、PNG、GIF、WebP。没有据此推测未知未来模型的工具能力。

源码参考：https://github.com/anthropics/anthropic-sdk-typescript/blob/main/src/resources/messages/messages.ts

核对本项目已安装的 pg-pool（不是网上任意版本）：`server/node_modules/pg-pool/index.js` 的 pending queue 超时分支产生截图原文。

部署包含本次修改的版本后，新增请求才应用修复；历史日志保留原始状态，不修改成成功。
