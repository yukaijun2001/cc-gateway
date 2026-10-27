# 容器真实观测链路验收

## 业务指标的 HTTP 与 PostgreSQL 回归

从 `src/` 运行 `npm run verify:metrics`，验证指标页面实际组件的时间切换、刷新、空态、
延迟/错误/账号分布、异常响应与失败重试；HTTP 测试启动完整 Gateway，通过本地上游
fixture 发送非流式/流式请求、429 和截断响应，检查落库、统计与进程重启后的读取。
fixture 流量不是真实 Claude 推理，也不会填充正在使用的账号池。

部署使用 PostgreSQL 时，再在相同 Linux 镜像和数据库中执行（先按部署文档定义 `dc`）：

```bash
dc cp src/tests gateway:/app/tests
dc exec -T gateway node /app/docker-entrypoint.mjs node --input-type=module -e \
  'process.env.METRICS_TEST_DATABASE_URL=process.env.DATABASE_URL; await import("/app/tests/http/metrics-http.test.mjs")'
```

测试自行创建唯一 `metrics_test_<UUID>` 表，使用独立端口、账号和加密密钥，结束时只删除
自己创建的表和临时文件；不读写 `backend_state` 的业务账号/请求。数据库用户必须拥有
测试表的创建/删除权限。测试检查 1h/24h 窗口、实际内容首 token 时间、无内容心跳、
成功延迟样本、网关拒绝/上游失败、无效日期和数据库失败 503。没有请求记录时页面仍应
显示零请求和“样本不足”；首次流式内容时间无法从旧日志反推，不补造历史样本。

## 授权配置与 Kafka 凭据在容器重建后的持久化

```bash
# 项目根目录，使用部署所用 Docker context / DOCKER_HOST
docker build -t claude-gateway:local -f docker/Dockerfile .
docker pull postgres:16-alpine
RUN_LICENSE_CONFIG_DOCKER_TEST=1 node --test docker/tests/license-config-docker.test.mjs
```

测试使用实际生产镜像、独立 PostgreSQL 容器和数据卷、只读挂载的测试加密密钥，以及
容器网络中的签发服务 fixture。核对：新安装未配置状态、API 保存到真实 PostgreSQL、
凭证加密、签名激活与续期、应用 restart/recreate 和数据库 restart、遗失密钥的可见错误、
恢复原密钥后的解密、通用 settings 脱敏与写入阻断。Kafka 加密状态在首次 GET（还没有
保存配置）、保存后、重建后均由实际加密/解密能力决定，不相信数据库里的旧 readiness 标志。

不向当前 Gateway 数据库导入测试许可证或演示请求。创建的容器/网络/卷带独立标识，测试
结束仅清理自己的资源。没有设置 opt-in 环境变量会显示 SKIP，不能把跳过计为通过。
该测试不向真实 Kafka broker 发送密码，也不证明第三方生产授权服务已可用；实际 broker
ACK 由部署脚本的独立验收执行。

## 独立账号运行时与 TLS 整链回归

先构建 `claude-gateway:local`，选择预期的 Docker context/socket，再执行：

```bash
cd src
npm run verify:runtime
npm run verify:runtime:docker
```

第二条命令按顺序执行真实 Engine 生命周期、controller→worker→uTLS→可信测试 HTTPS、
管理 handler→JsonStore 持久化→Engine 清理三组测试。每组使用独立 namespace、
临时镜像/网络及测试凭据，并清理自己的资源；不调用真实 Claude，也不修改已有账号。
不设置 `RUN_ACCOUNT_RUNTIME_DOCKER_TEST=1` 直接运行测试文件时会跳过实际 Docker 操作。
不要与下述稳定容器指标验收同时运行：测试容器创建/删除时，清单与采样间可能消失，
指标接口应如实报告不可用，而不是捏造统计值。

## 已部署观测链路

`live-observability.mjs` 只连接正在运行的 Gateway、Webhook receiver、Elasticsearch、
Kibana 和 Docker Engine adapter，不创建模拟服务，不向真实 Claude 账号发送推理请求。
运行前先完成部署，并确保所有生产服务健康。

在项目根目录开启 Bash 会话（macOS 默认 zsh 请先运行 `bash`），按
[部署文档第 10 节](../README.md#10-常用运维命令) 定义 `dc`。它会选择可用的
`docker compose` 或 `docker-compose`，并复用部署时的 env 与 secrets 路径。随后执行：

```bash
dc --profile test-tools up -d --wait webhook-receiver
dc cp docker/tests/live-observability.mjs gateway:/tmp/live-observability.mjs
dc exec -T gateway node /app/docker-entrypoint.mjs node /tmp/live-observability.mjs
```

后台定时告警专项测试（不调用规则/summary GET 来触发求值）：

```bash
dc cp docker/tests/live-alert-scheduler.mjs gateway:/tmp/live-alert-scheduler.mjs
dc exec -T gateway node /app/docker-entrypoint.mjs node /tmp/live-alert-scheduler.mjs
```

它创建唯一临时空分组、规则和渠道，等待后台触发，并核对 PostgreSQL 与接收器；
确认告警后再观察两次后台评估，最后仅清理本次测试记录及会话。

通过现有 entrypoint 启动测试进程，以保留部署环境及 Secrets 初始化方式。默认以项目
内置的平台管理员登录。密码不会打印；修改过账号时使用环境变量或只读 secret 文件覆盖。
例如已向 gateway 挂载 `/run/secrets/observability_admin_password`：

```bash
dc exec -T \
  -e LIVE_OBSERVABILITY_ADMIN_IDENTIFIER=admin@example.test \
  -e LIVE_OBSERVABILITY_ADMIN_PASSWORD_FILE=/run/secrets/observability_admin_password \
  gateway node /app/docker-entrypoint.mjs node /tmp/live-observability.mjs
```

| 变量 | 默认值 / 用途 |
| --- | --- |
| `LIVE_OBSERVABILITY_URL` | `DEPLOYMENT_VERIFY_URL` 或 `http://127.0.0.1:3000` |
| `LIVE_OBSERVABILITY_ADMIN_IDENTIFIER` | `admin@local.test` |
| `LIVE_OBSERVABILITY_ADMIN_PASSWORD` / `_FILE` | 项目内置管理员密码；可覆盖 |
| `LIVE_OBSERVABILITY_WEBHOOK_URL` | `http://webhook-receiver:18081` |
| `LIVE_OBSERVABILITY_ELASTICSEARCH_URL` | `ELASTICSEARCH_URL` 或 `http://elasticsearch:9200` |
| `LIVE_OBSERVABILITY_ELASTICSEARCH_API_KEY` / `_FILE` | 可选外部 ES API Key；不会输出 |
| `LOG_INDEX_PREFIX` | `claude-gateway-access`，与 indexer 保持一致 |
| `KIBANA_BASE_PATH` | `/admin/kibana`，通过 Gateway 已鉴权代理访问 |
| `LIVE_OBSERVABILITY_WAIT_MS` | 等待真实日志入库/消息落盘，默认 90000，最大 300000 |

实际验收内容：

1. 创建唯一临时告警渠道，重新读取并确认持久化响应不暴露渠道凭据。
2. 调用真实渠道测试，核对成功投递记录，并从 receiver `/received` 找到相同 run ID 和
   delivery ID 的实际 POST 消息。一个 HTTP 200 不算完整通过。
3. 发送带唯一 `x-request-id` 的 `/healthz` 请求，轮询 Elasticsearch，确认只有一条
   匹配的真实 access 文档，其路径、方法、状态、耗时、时间戳正确，且无敏感字段。
4. 通过 Gateway 管理员会话确认 Kibana data view 存在且指向该 access 索引；未登录请求被拒绝。
5. 读取 Docker Engine 实时 CPU/内存，等待超过 Redis 1 秒快照 TTL 后再次采样，检查
   网络计数能够转换为真实速率。确认页面数据注明容器与内核可见指标的范围。
6. 无论成功或失败，尝试删除本次创建的 channel/delivery，逐条读取确认已删除，并注销和
   验证会话失效。只操作带本次唯一 ID 的临时业务记录，不清空已有配置或其他用户数据。

正常 access 日志和 receiver 收到的测试证据保留在各自持久卷，遵循原有保留策略。
Receiver 收据只保存本次 run/event 标识、受限测试 header、时间和正文摘要；不存完整
请求体或 Authorization/Cookie。`body` 字段仍是 JSON 字符串，供本验收脚本关联投递。
测试不会删除 Elasticsearch 索引，也不会清空 receiver 历史。输出包含本次非敏感 run ID，
便于后续查证。只有全部实测及清理通过才退出 0；失败阶段或清理失败退出 1。

需要在测试结束后停用仅供验收的 receiver 时：

```bash
dc --profile test-tools stop webhook-receiver
```

该命令保留其证据卷。脚本语法检查、导入成功或其他 fixture 测试不等同于此真实链路验收通过。

## Kafka 初始化脚本回归测试

在项目根目录执行：

```bash
node --test docker/tests/redpanda-init.test.mjs
```

该测试仅在临时目录使用 `rpk` mock，不连接或修改真实 broker。覆盖缺失 topic 创建及复查、
已有 topic 保留、连接/创建/复查失败、默认名称与 249 字符边界、非法名称在调用 broker 前拒绝。
它验证 shell 控制流和错误传播，真实 topic 创建、消息 ACK 与消费仍须在运行中的部署另行验收。
