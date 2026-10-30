# Gateway 运行装配根 TypeScript 迁移

2026-10-30。把原 `server/compat/backend/gateway-runtime.mjs` 的 803 行运行装配完整迁入 `server/src/runtime/gateway-runtime.ts`，类型契约在相邻 `gateway-runtime-contracts.ts`。`server/src/app.ts` 直接导入该 TypeScript 模块；旧 MJS 仅保留 re-export，声明文件直接导出源码类型，首次编译不需要预先生成 dist。

保留 JSON 数据文件默认相对于 `src/` 的路径、开发密钥首次生成/0600权限/复用、数据库与Redis初始化顺序、默认目录安装、Kafka恢复、代理任务恢复、OAuth与告警Worker启停顺序。未调整角色权限、计费舍入、请求处理优先级或任何默认业务配置。

新冻结差分 `server/test/gateway-runtime-migration.test.mjs` 使用迁移前原文 JSON，不通过 shim 自比较；两版分别以独立临时目录、真实 Express/loopback HTTP 运行。

4组测试覆盖：

- 空库默认目录、原HTTP超时配置、OAuth密钥持久化、健康/就绪、禁用Worker报告、HEAD/错误方法/404。
- 匿名与六角色 × 23条入口、鉴权、公共模型/消息缺失令牌、CORS/OPTIONS、安全响应头及JSON错误。
- 真实写入 usage/log 的去重优先级、缓存读写、0.5倍率、管理报表五种维度、用户隔离与owner捕获报告。
- 配置写入、受管理键的保护、workers上下界、已撤销JWT与实时禁用用户。

```sh
npm --prefix server run build
node --test server/test/gateway-runtime-migration.test.mjs
# 4 passed, 0 failed, 0 skipped
```

时间固定于 `2026-10-30T12:00:00Z`，避免“今天/最近24小时”边界漂移。测试数据目录退出时定向清理。这里只证明装配迁移等价；全关系库与Docker链路验收记录另见 STATUS.md 和 docker/REFACTOR-VERIFICATION.md。
