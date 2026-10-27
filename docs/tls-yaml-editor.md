# TLS YAML 编辑与保存（2026-10-24）

用户需求：点击 Profile 列表的“编辑”，能回显并修改已配置的 YAML；不需要
定位、滚动或自动聚焦。之前误加的导航适配器及其入口、用例已删除。

## 源码依据与有意偏差

- 原件 `src/source/parts/319-Mte.js:22` 的编辑处理器用 `G("")` 清空导入框。
- 原件同文件 `:57` 只在“解析并填充”时读取 YAML；`:82` 保存只提交拆分字段。
- 原件 `src/source/parts/318-Pte.js:31` 只读取同一行 `[...]`，不能解析用户
  提供的嵌套对象、十六进制 ID 列表和多行数组。

本地明确改变这些行为：原有文本框在编辑时读取 `config_yaml`，有修改时
“保存”直接解析 YAML，不必先点解析按钮。后端现有 TLS POST/PATCH 接口
验证 YAML 并存储原文，GET 回传原文；数组按 ID 保留顺序转换，client 与
ClientHello 元数据随 YAML 保存。下方结构化表单仍可编辑；通过表单修改
已经存在于 YAML 中的字段时，同步更新 YAML，避免下一次保存回滚。

按用户后续要求，移除已冗余的“解析并填充”按钮及其专用处理器，提示改为
“直接编辑 YAML，保存后生效”。正在编辑的那条 profile 不再显示列表里的
重复“编辑”按钮；保存或取消关闭编辑器后恢复，其他 profile 的编辑入口
保持可用。新建、取消、保存、列表删除及高级设置保留原功能；YAML 在
保存时自动解析。此项本地偏差只简化用户明确要求的
操作入口，未修改抓取源码。

只有 `src/source/local-overrides/319-Mte.js` 替换原组件。`build.mjs` 仍逐字
重拼原件，同时构建供本地 HTML 加载的 `public/assets/app-local.js`。
镜像、618 个原始切片、压缩存档与原始 CSS 均未修改；核验脚本独立核对
注册替换清单与实际加载产物。若后续目标版本原生支持 YAML 编辑，可依据
新证据撤掉此替换，切回新抓取组件。

YAML 使用固定版本 `js-yaml@4.1.1` 的 JSON schema，浏览器和后端共用
`src/public/assets/tls-profile-yaml.js`。运行时文件和 MIT 许可随本地静态
资源提供，不访问 CDN。后端拒绝无效类型、超范围 ID、循环引用及过大配置。
首次升级只为缺少 `config_yaml` 的用户自带 profile 补原始配置，不覆盖
已经保存的 YAML、默认状态或模板绑定。

## 验证

```sh
cd src
node tests/frontend/tls-profile-yaml-editor.test.mjs
node tests/backend/tls-profiles.test.mjs
npm run verify:console
npm run verify:source
npm run verify:fresh
```

组件用例先验证旧实现回显空字符串的失败，再覆盖原文回显、直接编辑保存、
再次编辑、表单修改、活动条目的按钮显示、无冗余解析按钮与非法输入。
HTTP 用例覆盖原始嵌套 YAML 映射、
PATCH 原文与元数据持久化、GET 回读、非法输入不写入和磁盘存储。

本地浏览器验收已完成：修改 `client.runtime` 和 `client_hello.alpn` 后直接
保存，刷新再编辑，原文、注释及字段全部回读；非法 YAML 弹出错误提示且
编辑器保留草稿。测试改动已恢复，当前磁盘 YAML 与用户原始 fixture 逐字
相同，默认状态及 1 个 CC 模板引用保持不变。浏览器无 error/warn。
`verify:backend`、`verify:console`、`verify:source`、`verify:fresh` 全部通过。
回显截图：`compare/tls-yaml-editor/after.png`。
