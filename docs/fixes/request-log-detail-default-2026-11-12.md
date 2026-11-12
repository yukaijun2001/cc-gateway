# 请求详情全部为空：原因与修复（2026-11-12）

## 已确认原因

截图中的记录带有 `detail_capture.state = basic`，页面也提示“当前为基础日志模式”。该模式只保留方法、路径、状态、用量等元数据，不采集请求头、请求体或响应正文。

本地使用真实网关 HTTP 路径复现：没有保存 `request_log_detail_mode` 设置时，采集器、系统设置后端默认值和前端默认值均为 `basic`，六项报文全部缺失。显式选择 `always` 后，原有 JSON、SSE、Docker 转发采集以及 PostgreSQL 独立详情表均可正常保存和读取。因此本次问题来自默认采集行为和界面提示，未发现这些路径存在正文丢失。

## 改动

- 未保存日志模式的部署统一默认 `always`。新请求的入站头/体、实际出站头/体、响应头/体启用原有的有界脱敏采集。
- 已明确保存的 `basic`、仅错误模式等设置继续生效；无效值、读取配置失败时回退 `basic`。设置写接口拒绝非法模式。
- 请求详情接口增加 `detail_logging_config`，区分本条记录执行时的采集状态与当前设置，避免切换后旧记录仍被误解为当前未开启。
- 详情页提供“开启后续请求详情”，通过现有超管设置 API 保存 `always`，并在需要时开启消息请求日志类别；显示保存中和失败反馈。
- 各空面板说明未保存的原因。历史未采集的正文无法追溯补回，不生成替代内容。
- 快速切换或关闭详情时，过期查询结果不覆盖当前选中记录。

```mermaid
flowchart LR
  A[新请求] --> B{已保存采集设置?}
  B -->|没有| C[默认 always]
  B -->|有| D[保留明确设置]
  C --> E[有界脱敏采集]
  D --> F{模式允许采集?}
  F -->|允许| E
  F -->|不允许或设置异常| G[只存元数据并说明原因]
  E --> H[原有 PostgreSQL 详情表]
  H --> I[超管按请求读取详情]
```

## 验证证据

- 修复前专用测试出现默认六项报文缺失的失败；修复后专项测试 17 项全部通过，无跳过。使用隔离的临时 PostgreSQL，包含 JSON/SSE 默认采集、配置切换、历史记录、脱敏、截断、列表不带正文、超管权限、成功日志关闭后仍计费、Docker 转发及错误响应。
- 相关回归 85 项全部通过，无跳过：HTTP 合约、实际用量与分组倍率、流式错误与取消、模型发现、日志和系统设置、策略超时。此命令明确排除了已有 ToolSearch 测试，其固定断言仍要求 11 个工具，而当前模板包含 23 个；本次未修改该工具实现，不将此结果称为全量测试通过。
- 前后端严格 TypeScript 构建及生产资源构建通过。单 JS / 单 CSS 检查通过，CSS hash 仍为 `style-BqwaomtQ.css`。
- 使用 ego-browser 打开本地生产前端资源，连接真实应用路由和临时 PostgreSQL；模型上游为本地受控 HTTP 服务。实际点击开启按钮后，新 JSON 请求六个面板显示保存的报文，API Key/OAuth 头显示 `[REDACTED]`；SSE 显示实际事件正文、`completed` 和 `message_stop: 已发送`。未拦截或伪造前端 API 响应。
- 浏览器截图：`/tmp/cc-request-detail-json-verified.png`、`/tmp/cc-request-detail-sse-verified.png`。

专项验证命令（本地测试按项目要求保持 Git 忽略）：

```sh
npm run build:server
DETAIL_TEST_DATABASE_URL=TEMP_POSTGRES_URL node --test server/test/request-detail-capture.test.mjs
node --test --test-skip-pattern='outbound HTTP reconciles nested ToolSearch references' \
  server/test/claude-gateway-migration.test.mjs \
  server/test/model-discovery.test.mjs \
  server/test/monitoring-api-migration.test.mjs \
  server/test/domain-migration.test.mjs \
  server/test/policy-request-timeout.test.mjs
npm run build
```

## 发布与使用

本次修复位于 `baota` 分支，云服务器需要更新部署后生效。本文记录本地验证结果，不代表云端已部署或验收。没有新增数据库迁移，也不需要清库、卸载或删除数据卷。

部署后，未保存过采集模式的实例自动采用新默认值；已有实例如果明确保存 `basic`，可在旧记录详情点击“开启后续请求详情”，或在系统设置选择“始终记录详细日志”。设置对下一次请求生效，无需重启。开启后发起新调用，再打开该条新记录验收；旧记录继续保留“当时未采集”的真实状态。
