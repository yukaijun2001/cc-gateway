# 账号支持组件与操作辅助函数迁移

账号归档、详情指标/通知、绑定代理、订阅校验、局部策略及状态显示共 26 个原声明迁移到 `src/pages/accounts/account-support*.ts(x)`，其中 4 个纯显示组件使用 TSX；所有分支沿用原行为和 DOM/CSS。

避免重复实现的别名：`IZ` 复用 `accountStatusTone`，`FZ` 复用 `accountHealthLabel`，`zZ` 复用 `accountOptionsForKind`，`HV` 复用 `supportedProxySchemes`。代理协议列表从现有代理导入辅助模块导出；未改变协议或兼容判定。详情的 `uT` 使用「正常」而非列表「启用」，`$Z` 仅认原来的健康状态集合，因此这两项保留独立原逻辑。`HZ` 使用 nullish 缺省，不能替换为进行数值规范化的列表策略函数。

`createAccountSupport({At})` 只注入订阅校验弹窗的有类型依赖，返回 `Zm/F0`；其余辅助函数直接导出，未新增全局对象。新建账号、详情、列表可继续通过既有别名接入。归档的选择验证、URL 编码、release_proxy JSON 字段、批量部分失败确认错误与权限受限策略字段均未改变。

验证：`node --test test/account-support-migration.test.mjs test/proxy-import-helpers-migration.test.mjs`，共 9 项测试通过；其中 8 项冻结差分覆盖 26 段原声明、复用函数引用、百分比空值/0/截断、4 个组件的树与 HTML、归档与批量失败、代理合并对象引用、订阅错误类型/去重/提醒、原状态文案。独立严格 TypeScript 编译通过。

## 静态组合后的共享 DTO 收敛

所有页面 factory 现在由静态 TypeScript 入口统一检查。`CreateAccountOptions`、`DetailOptions`、列表批量策略和请求选项编辑器共享 `AccountRequestOptions`；`normalizeAccountRequestOptions` 显式返回该结构，并保留原有未识别扩展键。账号策略更新、Token 导入、Session 导入及批量更新均使用字段明确的 mutation DTO，不再把真实包含请求配置的对象误标为纯 `JsonObject`。传输仍执行原 `JSON.stringify`，没有新增清洗或字段删除。

刷新批任务与运行时切换批任务分别使用真实 `BulkRefreshRun`、`BackendSwitchRun`，共用进度字段；筛选/排序/分页采用保留输入行子类型的泛型。详情策略输入允许原接口实际返回的 null，并继续使用原 `??` 缺省规则；token 变更摘要显式声明 `changed`。这些改动均为类型收敛，未改价格、权限、OAuth、自动上号或账号归档规则。

账号相关 10 个测试文件合计 58 项差分回归通过；静态生产装配入口参加的全量 `npx tsc --noEmit` 通过。
