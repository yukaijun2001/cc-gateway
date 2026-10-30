# 出站代理控制台 TypeScript 迁移

`src/pages/proxies/proxies.tsx` 保存完整代理池、供应商授权、导入与批量删除、连通/质量测试、问题代理清理、代理错误日志设置与汇总页面，以及测试任务轮询和进度组件。`createProxyPages({ confirm })` 仅连接现有全局确认框，所有页面、弹窗、hook与直接helper均由TypeScript实现。对应原 `Kee/Uee/Gee/qee/Ree/Vk/Yk` 等24个声明。

`src/pages/proxies/import-helpers.ts` 保存账号导入和代理页共用的10个兼容性、候选过滤、冷却和标签函数。冻结原实现保留包括“native原样返回”、候选/分配交叉过滤和缺少绑定数组时的原异常，不引入额外运行时默认值。

`src/pages/proxies/proxy-types.ts` 明确代理、供应商授权、测试任务、测试结果和错误日志汇总DTO；相关API仅补充返回类型，地址、方法、请求序列化不变。未修改页面HTML、class、文案、权限、确认流程或测试策略。

验证使用两份独立冻结fixture及SHA-256。`test/proxies-page-migration.test.mjs` 12组 + `test/proxy-import-helpers-migration.test.mjs` 1组全部通过，覆盖：各状态DOM和HTML、列表并行加载/过期响应屏障、300ms搜索防抖、分页筛选选择集、测试/启停/授权/删除/导入、绑定限制、批量测试参数、错误日志、删除确认、轮询完成单次通知/取消/恢复/409冲突、回调接收者和定时器清理、全部纯helper。

所有API在测试中由本地传输记录和响应，未执行真实上游连通测试、代理导入或账号变更。
