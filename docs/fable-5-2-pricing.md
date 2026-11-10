# Fable 5.2：Standard、Fast 和 Batch 计费

本次只修改 `baota` 分支。官方资料核对日期：2026-11-10。来源与协议细节见 [官方定价核对](fable-5-2-pricing-research.md)。

## 费率

单位：美元 / 百万 token，官方全局推理费率，尚未乘本项目分组倍率。

| 模式 | 未缓存输入 | 输出 | 缓存读 | 缓存写 5m | 缓存写 1h |
| --- | ---: | ---: | ---: | ---: | ---: |
| Standard | 8 | 40 | 0.20 | 10 | 16 |
| Fast | 16 | 80 | 0.40 | 20 | 32 |
| Batch | 4 | 20 | 0.10 | 5 | 8 |

缓存写总量已经包含 1h 写入：5m 写量 = `cache_creation_input_tokens - cache_creation_1h_input_tokens`，不会重复计算。模式倍率在固定单价舍入之前应用，然后按现有规则应用分组倍率并记录请求当时的倍率。

## 实际行为

- 服务启动时只补充缺失的 `claude-fable-5-2` 定价；已有自定义价格和表达式保持原值。原有 16 条模型价格不变，新内置行生效时间为 `2026-11-10T00:00:00.000Z`。已有自定义行可以沿用固定 Standard 单价（系统自动应用模式倍率），或在原表达式编辑器管理自己的模式公式。自定义表达式独立决定费用，系统不会再次乘模式倍率。
- 控制台新内置行的五列是 Standard 单价，计费表达式包含 Fast×2 和 Batch×0.5，试算返回对应档位。
- Fast：使用原模型 ID `claude-fable-5-2`，请求顶层增加 `"speed":"fast"`。该字段通过现有 CC 模板和账号 Worker 请求协议保留；无需新增 Fable Fast beta 请求头。
- 结算以官方响应 `usage.speed` 为准。请求 Fast、响应 Standard 时按 Standard 收费。官方未承诺 Fable 自动回退，网关也未新增自动降档重试。
- 请求 Fast 但官方未返回速度证据，进入“待核对计费”，保留实际 token、请求速度与官方档位，不猜测费用。没有请求 Fast 且没有官方速度字段时按 Standard 默认费率，记录 `billing_mode_source=request_default`，不谎称官方已确认。
- `service_tier=priority` 与 Fast 不等价。调用者填写的 `service_tier` 不控制折扣。
- Batch：本次加入费率、表达式试算及内部可信 Batch 结果结算规则；**未实现异步 Batch 创建、轮询、结果下载接口**。当前 `/v1/messages` 直接拒绝 `service_tier=batch` 或 `speed=batch`，不会把同步请求当成半价 Batch。内部 Batch 结算必须同时有执行器 `executionKind=batch` 与上游 `usage.service_tier=batch`；Fast 和 Batch 互斥。
- 新定价不会伪造账号模型权限。`/v1/models` 仍要求账号真实生成验证、分组可见及可计费。模型发现探测费用继续独立记录，不记入用户消费。

```mermaid
flowchart LR
  A[Messages 请求] --> B[保留顶层 speed 与现有模板策略]
  B --> C[现有 Native 或账号 Worker]
  C --> D[合并 JSON 或 SSE 用量与官方速度]
  D --> E{Fast 请求缺少速度证据?}
  E -->|是| F[待核对计费]
  E -->|否| G[按实际模式与缓存 TTL 计价]
  G --> H[应用分组倍率并保存对账证据]
```

## 试算

在“模型定价”编辑 Fable 5.2 内置行，保留表达式，在“试算 token JSON”使用下列内容；试算金额尚未乘分组倍率。`cc` 为缓存写总量，`cc1h` 为其中 1h 部分。

```json
{
  "tokens": {"p":1000000,"c":0,"cr":0,"cc":0,"cc1h":0},
  "request": {"speed":"fast"}
}
```

结果为 Fast `$16`。删除 `request` 得到 Standard `$8`；改为 `"request":{"service_tier":"batch"}` 得到 Batch `$4`。同时指定 Fast 和 Batch 会被拒绝。Batch 试算不提交实际异步任务。

## 验证

- 前后端 TypeScript 构建通过。前端仍为单 JS / 单 CSS，原有 CSS 声明保留检查通过。
- 服务端完整回归：352 项，338 通过、14 项因专用环境未设置跳过、0 失败；原业务回归 83 项全部通过。
- 生产 Gateway Docker 镜像构建通过（包含原认证保护构建），Node 22.22.3 中执行计费专项及独立真实 PostgreSQL 验证：10 项全部通过、无跳过。
- 覆盖所有模式的五类 token、混合 TTL、分组倍率、重复初始化和保留自定义价、Fast/Standard 响应、缺失速度证据、伪造 Batch 参数、JSON/SSE 分段及超过 16KB 内容、Docker Worker 协议封装、请求日志和用量记录的实际数据库读写。
- 修复旧 SSE 解析仅保留最后 16KB，可能丢失同一网络块内 `message_start` 用量的问题。
- 本地测试文件保持 Git 忽略，生产镜像中不包含测试。未调用官方付费推理、未核对真实官方账单、未部署云服务器。测试上游为本机受控 HTTP 服务；Worker 封装测试与真实账号 Worker 外网运行验证不同。

## 手动部署

在宝塔服务器执行：

```bash
cd /www/wwwroot/cc-gateway &&
git switch baota &&
git pull --ff-only origin baota &&
./docker_deploy.sh --branch baota --app-only
```

该路径更新 Gateway/Web，保留中间件、数据库卷、配置、密钥和既有授权，无需部署登录或 Authenticator。网页登录 2FA 规则保持原样。无需清库。部署后在模型定价中检查 Fable 5.2；若该模型此前已有自定义行，按前面的保留规则检查原表达式，不会被启动过程覆盖。
