# Claude 授权及重新授权迁移

2026-10-30：完整授权/导入/刷新/观测实现528行已迁入 `server/src/domain/claude-onboarding.ts`；共享契约放入 oauth-account-contracts.ts，旧MJS仅重导出。worker和usage refresh scheduler改为领域内直接导入。

保持 PKCE 随机生成、10分钟授权状态、2分钟占用超时、交换失败释放及成功永久消费、端点/回调配置、身份校验、原覆盖行为、代理绑定、SI/OAT/session key分支与错误DTO。刷新仍按store/account合并进行中的请求。

6组冻结差分通过：输入和代理选择、PKCE生成一致性、交换claim/consume/release及429安全错误、五种重新授权方式及身份不匹配、刷新合并、identity/usage持久化、批量部分成功。上游由真实loopback HTTP提供，未调用真实Anthropic服务。

strict server build通过；本批授权6组、凭据导入5组、worker3组与原src测试联合 **90/90，0失败、0跳过**。结果来自 `/tmp/onboarding-full-tests.log`，不代表此后继续迁移的专项HTTP及网关根已完成验收。
