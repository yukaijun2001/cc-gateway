# 日志、告警与系统监控控制台 TypeScript 迁移

日期：2026-10-30（Asia/Shanghai）

## 已迁出的实现

下列页面、组件和辅助函数已迁入 `src/pages/` 中的严格 TypeScript 源码。冻结的原页面片段和已有 local override 仅保留作回归基线，不直接修改其中的 HTML、className、文案或业务分支。

| 原符号 / 页面 | 实现目录 | 保留的重点行为 |
| --- | --- | --- |
| `bre` 管理员请求日志 | `src/pages/admin-logs/` | 过滤器、时间与 trace 查询、分页、请求/响应体、原生传输诊断、复制动作 |
| `hne` 告警 | `src/pages/alerts/` | 规则、通道、事件与摘要；表单校验、预设、开关、测试通知、失败 toast |
| `vne` 审计 | `src/pages/audit/` | 动作/对象/时间过滤、翻页、JSON 详情与空状态 |
| `Hre` 入站审核日志 | `src/pages/moderation-logs/` | 分类与决策过滤、分页、查询串编码与明细 |
| `Pre` Kafka 日志导出 | `src/pages/log-export/` | capture profile、必需字段保护、配置读写、发送状态与错误反馈 |
| 系统设置中的控件 | `src/pages/system/system-controls.tsx` | SMTP 保存/测试/密钥保留与显式清除、入站审核、日志类别、控制台标识、错误冻结规则、代理鉴权故障转移 |
| `Kre` / `Wre` 运行指标 | `src/pages/metrics/` | 时间窗、请求率/延迟/错误率、存储统计与轮询 |
| `cbe` 主机监控 | `src/pages/host-monitor/` | CPU/核心、内存、磁盘、网卡、容器、告警、出口网络质量与 traceroute |
| `dbe` Kibana | `src/pages/host-monitor/` | 会话申请/续期、iframe 与卸载清理 |
| `as` 主机图表 | `src/pages/host-monitor/host-chart.tsx` | npm Recharts、原轴/网格/曲线/tooltip 配置和数值格式 |
| `SysMonPage` 系统监控 | `src/pages/system-monitor/` | 缓存命中/写入/浪费/客户及账号排行、TCP 两端连接、RTT/重传/速率、出口探测、轮询取消和本地 tab 持久化 |
| `Kne` 系统页 | `src/pages/system/system-page.tsx` | 许可信息/激活/续期、配置读取与回读、运行组件、worker/reload 和各设置入口 |

API 层的 `monitoring.ts`、`alerts.ts`、`log-export.ts`、`settings.ts` 同步使用页面实际需要的 DTO。输入仍由现有统一请求层序列化与发送；本次没有更改 endpoint、method、查询字段、请求体、授权顺序或服务端业务语义。

## 差分验证方式

每组迁移保存活动装配中的迁移前源码，而不只取最早的原始片段。因此原项目已经生效的本地修正——例如系统页许可配置、SMTP 显式清除、缓存/TCP 系统监控——也在对照范围内。

`test/fixtures/*-before-typescript.json` 与对应 `baseline/frontend/migration/*-seams.mjs` 记录冻结声明和 SHA。迁移测试在隔离 VM 中用相同依赖、状态和响应执行旧、新实现，比较：

- React 元素树、标签、className、props、文本和空/错误/加载分支；
- 事件触发后的 state、确认弹窗、toast、剪贴板；
- 实际传给 API 资源方法的参数、请求方法/路径/JSON；
- 定时读取、取消、卸载、localStorage、Kibana 会话清理；
- 表格列渲染、图表与 tooltip 参数。

主机图表使用实际 npm Recharts 组件，保留旧组件组合，不把图表替换为静态图。系统页的保存反馈使用原 toast 组件，避免把同名混淆符号误接到指标网格。

## 静态组合中的 DTO 修正

生产入口改为静态 TypeScript 装配后，所有 factory 依赖同时参加 `tsc --noEmit`。上号页面、队列配置和账号请求选项编辑器共享 `AccountRequestOptions`；任务保存使用字段明确的 `OnboardingTaskPayload`。上号队列事件与绑定日志共享同一个包含 `event_type`、`metadata` 的 DTO，提示行也只定义一次。

这些是跨模块类型收敛，不改变默认参数或原运行时归一化算法。没有用整对象 `as unknown as ...`、`any` 或关闭 strict 跳过装配检查。系统时间 formatter 原来可能返回原输入数字，其依赖类型保留 `string | number`，不通过强制转字符串改变显示语义。

## 已执行的专项检查

2026-10-30，在静态组合类型对齐后执行：

```sh
node --test test/onboarding*-migration.test.mjs \
  test/system-page-migration.test.mjs test/host-monitor-migration.test.mjs
```

结果：**36/36 通过，0 skip**。日志：`/tmp/onboarding-composition-tests.log`。

各页面迁移时还分别通过管理员日志 6 项、告警 7 项、审计 4 项、入站审核 4 项、Kafka 导出 5 项、系统控件 6 项、指标 3 项、系统监控 4 项；主机监控/图表与系统页包含在上述 36 项中，数字不能简单相加为另一轮全套测试结果。

全套前端、后端以及 Docker 最终验收以 `STATUS.md` 和 `docker/REFACTOR-VERIFICATION.md` 的最新记录为准。这里的差分测试不代表对所有页面状态完成像素级浏览器验收，也不代表已访问云服务器或实际 Anthropic 上游。
