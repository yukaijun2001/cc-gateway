# 账号详情与编辑流程 TypeScript 迁移

2026-10-30。`account-details.tsx` 完整迁移活动 `GZ` 详情页面及 `Ph` 页签，`account-details-types.ts` 描述页面、请求结果、依赖组件/函数端口。冻结基线来自活动组装源码，包含本地覆盖加入的“超管仅删除已停用账号”和二次确认功能。未修改 HTML、class、文案、角色判断、请求 URL/方法/body 或状态更新顺序。

完整迁移范围包括：详情与代理加载、只读与可编辑模式、六页签、状态启停、Token刷新与SI续期、重新授权结果处理、套餐识别、官方用量刷新、清错、分组与策略保存、供应商策略过滤、机器码、native/Docker切换、模板绑定/解除、归档和永久删除。保留原 notice 6000ms 清理、异步结果/错误与 finally 行为。

`qZ` session slots、`KZ` disguise、`EZ` Docker运行面板、`r6`重新授权、`hx/Pf`共享编辑器以及部分纯helper由typed依赖端口接入原实现；这些依赖是否已单独迁移以对应模块清单为准，此页迁移不把它们算作已完成。

资源层 get/session/disguise/refresh/identity/usage 等仅加入泛型DTO参数，默认类型保留原值；代理和模板资源已有调用方DTO也保留为默认。网络语义没有改变。

`node --test test/account-details-migration.test.mjs` 8/8 通过：全部页签DOM/props、provider/角色/停用/read-only分支，加载排序/代理查询/失败，延迟页签与计时器，真实资源method/path/body，供应商过滤/隐藏/只读策略错误，group必选，模板、重授权、refresh端口，归档错误和删除确认/权限门控。页面内部与网络步骤由真实typed资源层测试，子组件端口保持同一依赖；无云端访问。
