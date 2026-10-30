# 参考技术栈与本项目约束对照

日期：2026-10-30。对照用户提供的《将现有项目重构为指定技术栈（严格执行版）》参考附件及其后明确的要求：原地迁移、不改现有功能和 HTML/CSS、云端 Docker 为主、保留中间件容器、各阶段自动继续。

## 已落地的主要技术约束

- React/react-dom 19.2.4；Tailwind CSS/@tailwindcss/vite 4.2.2、CSS-first；Vite 8.3.5；TypeScript 7.0.2 strict。
- createBrowserRouter + RouterProvider；Redux Toolkit 的 4 个命名 slice 与 createAsyncThunk；统一原生 fetch；Recharts、lucide-react、@xterm/xterm。
- 根 index.html、root 挂载点、dist/；一个应用 JS 与一个应用 CSS；无 manualChunks 和代码分割。
- Node.js 22.22.3、Express 5.3.0、pg 8.23.1、jsonwebtoken 9.0.3、bcrypt 6.0.0；直接依赖精确锁定与 package-lock。
- app/index 分离；HS256 校验签名/claims/过期，生产 JWT_SECRET 必填；会话撤销/当前角色校验保留；推理仍用 sk。
- PostgreSQL 关系表、UUID/default gen_random_uuid()、timestamptz、纯 SQL migration 与摘要校验。
- nginx 1.27.5 提供静态及反代；API 3000 仅内部暴露；根 Compose 入口兼容原 docker/.env 和服务身份。
- 保留原 Redis、PostgreSQL、Redpanda、Elasticsearch、Kibana、授权签发器、TLS 和监控服务；安装/卸载入口保持。

本表是静态契约审计，不以“文件存在”替代运行验收；真实构建、差分测试、数据库与 Docker 结果见 STATUS.md 及 docker/REFACTOR-VERIFICATION.md。

## 与最初参考附件不同但需要保留的边界

| 项目 | 当前实现 | 保留原因 / 结果 |
| --- | --- | --- |
| 仅 web/api 两个容器 | 完整 Compose 中间件及运行服务，API 服务保留 gateway 名称 | 用户后来明确要求中间件尽量容器化且不得破坏原 Docker 功能；不能退成两个容器导致原服务缺失 |
| PostgreSQL 外置 | Compose 内的业务 PG 与 issuer PG | 保留既有部署方案，容器内使用服务 DNS 而非 localhost |
| 所有普通 API snake_case、所有时间改名 | 认证 DTO 已同步；部分历史监控/许可 DTO 仍为原字段名和时间表示 | 后续要求不得改变已有接口语义；对这些接口整体改键需要同步所有消费者，不能仅做全局字符串替换 |
| Google Fonts 外链 | 原本地 Google Fonts 字体 CSS/woff2 镜像路径 | 用户明确不要改变 HTML/CSS 与原样貌；保持可用字体和离线渲染，不新加字体管理库 |
| 仅核心依赖白名单 | 保留原 RE2、YAML、代理、Redis/Kafka/SMTP 所需依赖 | 这些是已存在的实际业务能力，不应删除或改为行为不同的简化实现；并未声称最终依赖只含核心白名单 |
| src/store/[module]Slice.ts | console-state.ts 中实际定义 4 个 createSlice | slice 已真实迁移，文件拆分命名只是“尽量符合”的目录约定；没有通用 key-value store 冒充 Redux |
| 逐阶段人工审批 | 自动完成已授权的后续阶段 | 用户后来明确所有后续阶段自动审批，不重复提问 |

历史业务依赖中，RE2JS 的原嵌入引擎已改为精确相同版本的 npm 包（2.8.6）；YAML parser 保留 4.3.2 的显式第三方入口；后端原有代理、Redis、Kafka、SMTP 包在 src/package.json 中精确锁定。它们不是未经审计的新 UI 框架，也不应被描述为不存在。

## 仍须区分的验证边界

- strict 类型检查不等于对任意持久化 JSON 进行运行时 schema 验证。为保持旧转换和异常次序，若干边界仍使用 unknown 与字段级/操作视图断言。
- 保存 TLS 配置和本地代理回归不证明某个云 IP 的真实 TLS/上游授权成功。
- 本机受控上游推理、Docker 数据流、六角色接口验证不等于云服务器部署或真实 Anthropic 调用已验收。
- 非空旧 backend_state 和已有 migration 摘要冲突会拒绝启动；禁止删卷或修改摘要绕过检查。当前数据库设计遵循已确认空项目部署前提。
- 本机 Node 版本可能高于固定生产 Node；Docker 使用 22.22.3 的构建/运行结果应单列。
