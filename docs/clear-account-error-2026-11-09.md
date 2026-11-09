# 账号“清除错误”按钮修复

日期：2026-11-09（Asia/Shanghai）。分支：baota。没有推送 GitHub 或部署云服务器。

## 原因

账号列表和详情的 `last_error` 展示依次读取账号上的 `last_error`、`error_message`、`last_usage_error`。原清除接口只重置 `error`、`error_code`、`error_message`、`probe_error`，没有清除其他展示来源。因此接口返回 200 后，页面重新读取数据库仍显示相同红色错误框。

本地真实 HTTP + PostgreSQL 已复现：POST clear-error 返回成功，但紧接着 GET 详情仍返回原有组织 OAuth 错误。

## 修复

- 新增共享的 `clearAccountErrors` 操作，从当前数据库记录清除全部六个当前错误字段，以及存在的 `usage.last_error`。HTTP 路由与兼容业务服务使用同一实现。
- 使用当前记录执行更新，保留其他字段与并发配置修改。停用账号不会被启用；原有 error → active 行为保留。冷却和健康诊断不伪造为恢复。
- 凭据、CC 模板绑定、TLS profile、运行模式、出口代理、会话、历史请求、官方用量快照及金额全部保留。
- 前端等待服务端确认 `ok` 后立即移除旧错误展示，并取消旧详情读取，随后重新加载详情和列表。
- 按钮显示“清除中…”，成功显示“最近错误已清除，历史请求记录保留”；失败仍显示明确反馈。
- 后续发生的新调用/探测错误仍会正常写入、显示；清除动作不改变官方组织权限或订阅权益。

## 验证

- 后端严格 TypeScript 构建通过。
- 21 项相关回归全部通过，包括当前错误来源、清理后详情/列表投影、PostgreSQL 重读、重复操作、权限隔离与新错误仍可显示。
- 前端生产构建通过，保持单 JS/CSS Bundle；1742 条样式声明和 58 项 @property 等价验证通过。
- 真实浏览器使用临时 PostgreSQL 账号操作：观察到“清除中…”，成功提示出现，详情红框和列表旧错误消失，整页刷新后旧错误仍未恢复。
- 隔离 Docker 镜像 Node 22.22.3 + PostgreSQL：7 项测试全部通过，无跳过。镜像从已提交 HEAD 加本次清除修复构建，未混入工作区其他认证功能的并行修改。
- Git 忽略本地测试；差异格式检查通过。

证据日志：`/tmp/clear-account-error-before.log`、`/tmp/clear-account-error-regression.log`、`/tmp/clear-account-error-frontend.log`、`/tmp/clear-account-error-docker-build.log`、`/tmp/clear-account-error-docker-tests.log`。
