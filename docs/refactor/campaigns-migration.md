# 推广活动页原地迁移

日期：2026-10-30。

`tre/Zte/JT/J0/VT/YT/ere/V0` 八个声明迁入 `src/pages/campaigns/`，保留推广活动列表、统计、创建/编辑/删除、奖励 JSON、截止时间/名额要求、邀请码设置、提示及统计卡片。复用真实 campaigns API 与 React 控件；源 DOM/CSS 和业务校验顺序不变。资源只增加可选响应泛型。

`node --test test/campaigns-migration.test.mjs` **8/8 通过**：冻结 SHA、日期/默认/奖励序列化、树/HTML/表格单元格、中间状态与错误、实际 POST/PATCH/DELETE 请求体、各校验分支、统计过期响应抑制、删除确认、busy 回收、字段动作与 toast 计时清理。运行时不访问上游或云端。
