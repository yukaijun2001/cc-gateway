# 结账与订阅结果页 TypeScript 迁移

`src/pages/checkout.tsx` 已承载完整结账页（原 `ZW`）、订阅结果页（原 `oJ`）和17个直接样式、格式化与展示声明。源码保持原来的标签、类名、文案、请求参数、定时器与异常分支。结账页通过 `createCheckoutPage({ alert })` 连接现有全局提示实例，未在 TypeScript 内调用旧页面函数。

`src/pages/checkout-types.ts` 描述预览、订单、激活结果和订阅结果；`src/api/subscriptions.ts` 只补充请求返回类型，URL、HTTP方法和 JSON 序列化保持不变。`baseline/frontend/migration/checkout-seams.mjs` 通过19处冻结声明边界接回原页面装配流程。

`test/fixtures/checkout-before-typescript.json` 保存迁移前有效页面代码及各声明 SHA-256。`test/checkout-page-migration.test.mjs` 通过冻结 JavaScript 与新 TypeScript 双运行验证：

1. 全部结账/订阅结果状态的 React 节点和服务端渲染 HTML；格式化、日期、图标和标签。
2. 并行预览与套餐加载、缺少套餐、加载失败及取消。
3. 续费参数、支付跳转、重复提交保护及提示错误。
4. 回调查询参数原样传递、激活状态、卸载保护和单次执行。
5. 倒计时、轮询状态、重试上限、异常和定时器清理。
6. 手动刷新、重试路径编码和返回导航。

验收：6组差分测试全部通过。本次仅使用本地确定性响应，未发起真实支付或访问支付提供方。
