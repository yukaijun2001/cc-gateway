# 自动上号规则与队列 helper TypeScript 迁移

`src/pages/onboarding/onboarding-runtime-helpers.ts` 已严格迁移自动上号页共用的纯 helper：Session Key 换行/去重/单行编辑，状态/筛选/统计标签，代理绑定标签，规则条件摘要，规则草稿默认值与后端 DTO 转换、数字验证、规则序列化，以及按绑定额度/权重/创建时间选择代理。保留原始空值、顺序和边界语义，未发起请求。

`Ste` 自动上号页及其图标/弹窗/日志/规则组件现已全部迁移并接入静态生产组合。完整页面冻结清单在 `test/fixtures/onboarding-page-before-typescript.json`；helpers、components、page 联合进行差分。跨模块使用共享 AccountRequestOptions、OnboardingTaskPayload、QueueEvent 与提示行 DTO。

`test/onboarding-helpers-migration.test.mjs` 2/2 通过，覆盖去重/行编辑、所有状态计数、配置归一化、规则验证与序列化、条件摘要和确定性代理排序。
