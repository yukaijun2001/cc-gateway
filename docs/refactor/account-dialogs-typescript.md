# 账号池批量弹窗 TypeScript 迁移

`src/pages/accounts/dialogs.tsx` 承载六个完整原实现：

| 原声明 | TypeScript 出口 | 功能 |
| --- | --- | --- |
| `DZ` | `RefreshTokenDialog` | 刷新确认、强制刷新及包含停用账号 |
| `WF` | `RefreshTokenConfirmation` | 按 open 状态挂载刷新确认弹窗 |
| `JF` | `ArchiveAccountsDialog` | 归档二次确认、是否释放绑定IP及提交锁 |
| `mee` | `BackendSwitchProgressDialog` | 批量 Native/Docker 切换进度 |
| `Oee` | `BulkRefreshProgressDialog` | 批量令牌刷新进度 |
| `Aee` | `PolicyOverrideDialog` | 策略、请求兼容参数和账号分组批量覆盖 |

`createAccountDialogs` 通过有类型依赖连接共享的异常账号判断、运行时标准化、系统重写校验，以及既有策略和请求选项编辑器。全部六个弹窗函数体已迁入 TypeScript，没有以旧函数代理或声明文件替代实现。`Policy`/`Options` 泛型保存父页面精确DTO类型，局部Props声明只约束弹窗实际访问字段，不引入运行时校验。

未更改标签、class、文案、按钮条件、供应商限制或归档语义。刷新进度使用 `status.includes("failed")`，运行时进度使用 `status === "failed"`；两个原有分支差异保持不变。

`test/fixtures/account-dialogs-before-typescript.json` 精确冻结六个原声明及 SHA-256；`test/account-dialogs-migration.test.mjs` 将冻结JavaScript与新TypeScript在相同hook状态和事件下差分：

1. 六弹窗的各种状态节点及服务端HTML。
2. 刷新弹窗挂载、强制/包含停用选项、busy关闭限制。
3. 归档二次确认、返回修改、释放IP参数。
4. pending重复保护、异常提示、取消锁。
5. 策略与请求编辑器Props、分组回调、规则错误及供应商限制。
6. 批量进度百分比、状态颜色和关闭回调。

验收：6组全部通过，无跳过；此模块 strict TypeScript 检查无诊断。测试均为本地事件/渲染，未提交真实账号变更或访问上游。
