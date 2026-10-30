# CSS-first 源迁移与样式保留证据

## 生产入口

`src/index.css` 实际导入锁定的 Tailwind CSS 4.2.2（`@import "tailwindcss" source(none)`），不再导入原预编译 stylesheet，也不是以 `@reference` 代替源码迁移。

保留原控制台的 HTML、类名、顺序和样式值，只调整样式来源：

| 文件 | 内容 |
| --- | --- |
| `src/styles/theme.css` | `@theme static` 定义原有 51 个主题声明，清除额外默认令牌。四个 `@theme reference` 字体回退仅用于保留原 preflight 可覆盖的变量回退，不是主主题。 |
| `src/styles/base.css` | 官方 preflight 只生成一次；保留原浏览器前缀回退和末尾五条应用 base 规则。 |
| `src/styles/utilities.css` | 原有 804 个顶层 utility 节点，保持原顺序、选择器、条件、属性和值。关闭自动扫描，避免从归档源码额外生成影响层叠的 utility。 |
| `src/styles/properties.css` | 原兼容层与 58 个 `@property` 注册。 |
| `src/styles/console.css` | 原明暗主题、控制台、Recharts focus 和 xterm 未分层规则。 |

层叠优先级明确固定为 `properties, theme, base, components, utilities`。spin/pulse 关键帧由官方主题生成，与原值等价。

## 可执行校验

冻结基线仍为 `baseline/frontend/public/assets/index-BLD2d4ik.css`，仅供测试，不进入生产导入链。

SHA-256：`3d85531106e6d034478bc46329e858ad405f23736f7e369f302e81c1e28bfe6c`

```sh
node --test test/css-first.test.mjs docker/test/deployment-contract.test.mjs
npm run build
```

`test/css-first.test.mjs` 检查：

1. 冻结基线哈希、真正的 CSS-first 入口和完整主题声明。
2. utility、property、未分层样式与五条应用 base 规则的有序 AST 与基线一致。
3. 实际 Tailwind 编译后，按完整 layer / supports / media / selector / property 路径比较声明和值；当前为 1719 项。
4. 使用实际 Vite CSS minifier 再检查一次，并验证新增意外样式一定导致校验失败。

`baseline/frontend/migration/verify-build.mjs` 对真正的 `dist` CSS 运行相同校验，并验证恰好一个应用 JS、一个 CSS、58 个注册属性与构建输入哈希。

### 为什么要通过同一个 minifier

当前锁文件中 Tailwind 使用 Lightning CSS 1.32，Vite 使用 1.33。二者对 `rounded-full` 极大长度的序列化不同。测试没有忽略这个属性或手写近似值白名单：旧基线经过当前 Vite 配置的真实内存构建，再与实际产物比较。测试只规范化空白、零长度，以及同一范围下值完全相同的冗余浏览器前缀；不忽略独立回退或条件规则。

这些结构与声明检查支持“技术栈迁移不主动修改样貌”，但不能替代浏览器像素级或完整六角色交互验收。实际 Docker / 浏览器验收另见 `docker/REFACTOR-VERIFICATION.md` 与证据目录。

## Docker 路径契约

生产 API 的唯一 Dockerfile 为 `server/Dockerfile`，构建上下文为仓库根目录。Compose 已同步；不存在第二份 `docker/Dockerfile`。

根 `.env.example` 仅供本地源码开发，使用数据库/JWT 占位值；云端 Docker 继续使用 `docker/.env` 和 `docker/secrets`，由云服务器上的安装脚本创建和保留。
