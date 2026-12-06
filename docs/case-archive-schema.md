# 故障案例数据结构

定义：`src/data/cases.ts`（Zod，构建时校验）。

| 字段 | 说明 |
|---|---|
| id | `R-年-序号` 真实；`S-年-序号` 假设（与 kind 不一致则构建失败） |
| kind | real / hypothetical |
| title, symptom, category, lesson | 标题、现象、六类之一、要点 |
| occurredAt | 时间及时区 |
| os, clientVersion, networkType, isp, airport | 环境与涉及机场 |
| error, checks[], controls[] | 报错、已做排查、对照结果 |
| likelyCause, confirmedCause, resolution, source | 可能原因、已确认原因、结果、来源 |

## 收录真实案例流程
1. 取得投稿人同意。
2. 移除账号、私人 IP、订阅地址、令牌、支付信息（可先用 `/tools/report/`，再人工复核截图）。
3. 没有服务商确认或可复现证据时，confirmedCause 写“未确认”。
4. 添加记录后运行 `npm run verify`。

当前：真实案例 0，假设场景 8。
