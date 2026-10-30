# 语言上下文、授权回调及设置页迁移

这批将完整授权回调页和设置页迁入 strict TSX，并迁出它们依赖的语言上下文、全部中英文词条和四个带 ref 的控件。没有复制出第二套应用，原路由继续通过 import 连接真实的新实现。

| 模块 | 内容 |
| --- | --- |
| `src/locale/messages.ts` | 两份原字典，所有键名及翻译值保持 |
| `src/locale/locale.tsx` | LocaleProvider、初始语言、翻译 hook、语言切换按钮 |
| `src/components/console-buttons.tsx` | ConsoleButton、ConsoleCheckbox、ConsoleRadio、ConsoleToggle |
| `src/pages/auth-callback.tsx` | 完整授权回调参数、错误、登录状态与跳转 |
| `src/pages/settings.tsx` | 完整用户名设置、账户显示、日期、语言入口、退出登录 |

活动装配移除 13 个 top-level 声明边界，共 32,147 字符，其中包含多变量声明。原 `baseline/frontend/source/parts` 和 `baseline/frontend/source/local-overrides` 未修改；13 个边界各自存 SHA-256，缺失、漂移和重复均使构建失败。`baseline/frontend/migration/build-inputs.mjs` 将语言目录加入生产输入摘要。

## 保持的功能

- 语言仍优先读 `localStorage.locale`，只有 `zh` 和 `en` 有效，否则依据浏览器语言；切换仍先写 storage 再更新状态。
- 翻译仍按当前语言→英语→key 回退，逐参数替换第一个 `{index}`，没有改成全局替换。
- 回调仍优先 snake_case 参数，再读兼容 camelCase；显式空字符串优先级不变。error 参数先于 token，verified token/email 的 URL 编码保持。
- 授权成功等待原 setUserFromToken Promise 后跳转 `/`；回调 effect 依赖项保持。
- 设置页的用户名原正则、trim、可保存状态、注册日期本地时区、角色文字保持。
- 保存仍按清提示→PATCH→fetchMe→成功提示→结束 loading 执行，nullish error message 回退保持。
- 危险区原先不可点击的操作仍不可点击；退出登录仍等待 logout 后跳转 `/auth`。
- ref、属性 spread 覆盖次序及 checkbox/radio 与 toggle 的不同 click 绑定位置保持。

`ConsoleUser` 仅补上既有 username/email/created_at 字段的具体类型，没有改变 runtime DTO。错误消息仅在既有 React 展示字段使用局部 ReactNode 断言，以保留旧 nullish 行为，不将未知业务对象泛化为 any 或伪造完整 DTO。

## 验证

`test/locale-settings-migration.test.mjs` 包含 8 组：冻结边界和反向拒绝测试；完整词条对比、语言选择与插值；控件 HTML/props/ref/事件目标；回调参数组合/优先级/异步跳转；设置页各状态、日期及角色；保存验证与请求/刷新/失败顺序；退出登录成功及失败。

2026-10-30 全套前端测试 56/56 通过，strict TypeScript、Vite production build、freshness 校验通过。CSS 仍为 `style-C6SLSmbP.css`，1,719 声明及 58 个 `@property` 保持。新增测试将真实 TSX 编译后与冻结原函数在同样 hook/API/router 依赖中执行，并比较 React 元素及真实 SSR HTML。

这些证据不替代云端端到端验收。完整用户登录/注册状态机、大型业务页、复杂图表与 RE2 编辑器仍需继续迁移。此前文档将 locale 列为未迁移的记录，在本批后已不再适用。
