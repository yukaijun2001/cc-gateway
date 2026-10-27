# 容器服务适配器

`log-indexer.mjs` 消费 Gateway 实际生成的 HTTP access JSONL，写入 Elasticsearch，
并创建 Kibana 数据视图 `Claude Gateway 请求日志`。它不生成示例请求或模拟日志。

## 日志链路

```text
Gateway auditRequest
  ├─ stdout → Docker json-file 日志轮换
  └─ /data/logs/http.ndjson → log-indexer → Elasticsearch → Kibana 数据视图
```

Gateway 设置 `HTTP_ACCESS_LOG_FILE=/data/logs/http.ndjson`。文件只包含原有 HTTP access
字段，不收集请求体、Authorization、Cookie 或 URL 查询参数。默认每个文件 10 MiB、
保留 5 个轮换文件；可用 `HTTP_ACCESS_LOG_MAX_BYTES` 和 `HTTP_ACCESS_LOG_BACKUPS`
调整。写入队列最多 1 MiB，磁盘故障或队列溢出会产生明确的 stderr 错误，stdout 仍保留。

Indexer 运行参数：

| 环境变量 | 默认值 |
| --- | --- |
| `LOG_FILE` | `/source/logs/http.ndjson` |
| `CHECKPOINT_FILE` | `/state/checkpoint.json` |
| `ELASTICSEARCH_URL` | `http://elasticsearch:9200` |
| `KIBANA_URL` | 空；Compose 应填写 `http://kibana:5601/admin/kibana` |
| `LOG_INDEX_PREFIX` | `claude-gateway-access` |
| `LOG_RETENTION_DAYS` | `14` |
| `POLL_INTERVAL_MS` | `2000` |
| `PORT` | `18100` |

挂载 Gateway 数据卷到 `/source:ro`，另用持久卷挂载 `/state`。Indexer 对源文件只有读取
权限。Compose 内部 Elasticsearch/Kibana 通过隔离网络访问；本适配器不实现外部服务
认证，外部 Kibana 控制台代理凭据由应用自己的 adapter 管理。

只有 Elasticsearch bulk 中每一条记录都确认成功，才原子保存 checkpoint。使用 inode、
文件出生时间、字节偏移和原始行内容计算稳定的文档 ID；中断后重试写入覆盖同一文档，
不会制造重复记录。处理数字后缀轮换文件、没有换行的正在写入记录；不合法 JSON、截断
文件、HTTP 失败或 bulk 部分失败均使健康检查失败，不会跳过错误后声称成功。

`GET /healthz` 返回实际采集状态。只有初始化成功、最近一次完整轮询成功且距今小于
60 秒时返回 200；失败或停滞返回 503。每次轮询检查 Elasticsearch 集群状态；`red`
不算健康。ILM 按索引创建时间删除超过保留时间的每日索引。

持久源文件也有保留上限。若 Elasticsearch 中断太久且积压超过 JSONL 轮换窗口，已经
删除的老文件无法恢复；应调整源文件容量并监控 indexer 健康状态。本服务采集的是 HTTP
访问日志；其他进程和中间件的 stdout/stderr 可通过 `docker compose logs` 查看。

## 自动化测试

```bash
node src/tests/backend/access-log-sink.test.mjs
node docker/tests/log-indexer.test.mjs
```

测试使用临时目录和本地 HTTP 测试服务，覆盖文件落地、轮换、字段过滤、队列上限、磁盘
失败、bulk 部分失败、稳定 ID、重启 checkpoint、部分行、网络失败及数据视图请求。
这不代替 Compose 上真实 Elasticsearch/Kibana 的部署验收。

## 测试 Webhook receiver

`webhook-receiver.mjs` 随应用镜像构建，`test-tools` profile 运行同一镜像中的
`/app/docker-services/webhook-receiver.mjs`，不绑定宿主源码。`infra/webhook-receiver.mjs`
仅保留 native start/stop 兼容入口。容器为 uid/gid 1000，根文件系统只读，只有
`webhook-data:/data` 写入收据，不挂载应用密钥或 Docker socket。

默认 `WEBHOOK_RECEIVER_MAX_BODY_BYTES=65536`，允许配置 1–1048576 字节。
Content-Length 和 chunked 两种请求均受限制，超过返回 413。只有收据实际落盘后返回
200；磁盘写入失败返回 503，健康检查随之失败，之后成功写入才恢复。

收据保存 `received_at`、测试路径、有限 header、正文长度与 SHA-256。`body` 保留兼容
JSON 字符串，但内容仅有格式受限的 `run_id`、`event_id`、`event_type`；不保存完整
正文、Authorization、Cookie、其他认证 header、query 或任意路径内容。
`GET /received` 读取文件尾部最多 2 MiB / 最近 1000 条，旧格式记录也在输出前过滤；
文件本身不自动删除或重写，因此历史版本已保存的秘密仍需由部署管理员另行清理。

若之前运行过 root 版 receiver，先停该服务，再仅迁移它自己的数据卷权限。
先在 Bash 中按主 README 第 10 节定义 `dc`，然后执行：

```bash
dc --profile test-tools stop webhook-receiver
dc --profile test-tools run --rm --no-deps --user 0:0 \
  --cap-add CHOWN --cap-add DAC_OVERRIDE --cap-add FOWNER \
  --entrypoint sh webhook-receiver -ec \
  'chown 1000:1000 /data; if [ -f /data/received.jsonl ]; then chown 1000:1000 /data/received.jsonl; chmod 600 /data/received.jsonl; fi'
dc --profile test-tools up -d --wait webhook-receiver
```

新卷会继承镜像 `/data` 的 node 所有权，不需要上述迁移。命令不清空收据或修改其他卷。
测试接收器不提供生产通知平台的访问认证和保留策略，只能在受控内部网络验收使用。

```bash
node --test docker/tests/webhook-receiver.test.mjs
```

测试覆盖真实本地 HTTP 接收与文件落盘、header/正文过滤、长度限制、旧记录过滤、
磁盘失败与健康状态恢复。它不代替 Compose non-root 卷权限及端到端告警投递验收。
