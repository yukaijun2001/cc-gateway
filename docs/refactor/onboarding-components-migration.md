# 自动上号子组件原地迁移

日期：2026-10-30。

## 范围

- `src/pages/onboarding/onboarding-components.tsx`：冻结活动源码 `_te/Bte/z0/p6/x6/l_/Ql/Vo/jte` 的九个组件。
- `src/pages/onboarding/onboarding-component-types.ts`：规则编辑、队列配置、分组、账号策略、日志、tooltip、代理执行器与图标的显式类型端口，没有 `any` 或跳过类型检查标记。
- 工厂 `createOnboardingComponents` 返回原调用别名，外部 helper 和代理 hook 按原接口注入，不在技术栈迁移中改写其业务算法。
- 自动预绑定调用真实 `oauthAccountsResources.createImportBySessionKeyProxyPreview`，请求体保持 `{"session_key_count":1}`。

## 保留性验证

`node --test test/onboarding-components-migration.test.mjs`：**10/10 通过**。

覆盖冻结声明 SHA256、规则 direct/manual/auto 与条件组合、展开/收起、worker 关闭/忙状态、所有输入回调、规则切换与删除、滚动 animation frame 及清理、自动代理预览成功/无可用/错误、指定代理/搜索/换一个、全量代理测试启动/停止/完成、分组策略回调、tooltip viewport clamp/above flip/portal/listener 清理、桌面及移动日志布局。

测试同时执行冻结旧实现与新实现，比较完整元素树/props、HTML、状态与副作用序列。上游资源由同一资源客户端和受控 transport 驱动，没有访问真实上游或云端。

本子模块完成时，`npx tsc --noEmit` 全局通过。主 `Ste` 页已经接入静态 TypeScript 入口；最终全套与 Docker 验证见 `STATUS.md`。
