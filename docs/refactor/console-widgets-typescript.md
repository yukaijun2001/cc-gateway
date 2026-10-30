# 共享交互组件与 System 重写引擎迁移

`src/components/console-widgets.tsx` 替换原 `f4/$B/$4/fT/W4`：环图、带搜索的供应商选择器、System 自定义重写编辑器、历史额度表以及可取消的账号模型用量 hook。保留原 DOM、SVG、className、文案、键盘操作、默认项、缓存刷新、owner/refresh 查询、错误状态和卸载取消行为。

`src/components/system-rewrite.ts` 完整迁移原规则解析、校验、去重追加、本地预览算法；仍使用 RE2 匹配，不改用 JavaScript RegExp 代替。保留每行 JSON、32 条规则、32768 字符输入、捕获组合法性、programSize、128 项解析缓存、2 MiB 输入/输出和10000次命中边界，块属性与非文本块原样保留。

生产包不再编译捕获源码中的 226390 字节 RE2 引擎，改从精确锁定的 npm `re2js@2.8.6` 导入。原捕获的 `144-yJ.js` 第 92–98 行版权头标明 `@version v2.8.6`，因此锁定相同版本；同时通过原引擎与 npm 引擎差分验证匹配行为，测试基线使用原实现而非对新实现构造的替身。npm 包版本及完整性保存在 package-lock.json。

验证命令：

```bash
node --test test/console-widgets-migration.test.mjs test/system-rewrite-migration.test.mjs
node --test test/factory-initialization.test.mjs test/frontend-preservation.test.mjs
```

差分覆盖：供应商搜索和鼠标/键盘/事件清理；环图几何、负值与零值、hover、两种布局；历史官方价/计费价/补偿损失/倍率；编辑器开关/默认规则/追加/错误/本地预览；模型用量hook owner/refresh/缓存/错误/AbortController/迟到响应。RE2 比较 264 组 pattern/flags/input，并比较规则验证错误、捕获组、块保留、去重和资源限制。

冻结基线：`test/fixtures/console-widgets-before-typescript.json`、`test/fixtures/re2-library-before-npm.json`。生产边界替换校验所有 SHA-256，防止悄悄改变原业务实现。
