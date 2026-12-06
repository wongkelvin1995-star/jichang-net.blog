# 内容写作规范（机场网络 jichang-net.blog）

网站定位：读者优先的机场网络连接故障研究博客。先帮读者解决问题，再谈选机场。语言：简体中文，普通用户能看懂。内容日期：2026-12-05。

## 硬性规则
- 原创正文。禁止虚构：亲自测试经历、用户反馈、客服对话、统计百分比、实验数据、搜索量。需要举例时明确写“假设场景”。
- 不点名任何机场品牌，不写价格。选购类文章引导到 /stable-airports/、/compare/、/lab/。
- 故障归因用“可能原因”“优先排查”“证据不足”。不得凭单次测速、单节点超时、单个报错认定机场服务端故障；也不得无依据归咎用户网络。
- 禁用“永久稳定”“永不断线”“全网最稳”“最快”等承诺。不教攻击、绕过计费、破解客户端。
- 不写 Clash for Windows 教程、订阅转换教程、SSR/ShadowsocksR 专题、V2Ray 专题、节点延迟排行（这些属于其他站点范围）。可以泛称“客户端”。
- 每篇结构与小标题要有差异，不套同一模板；不同篇之间不复制段落。
- 命令示例只用系统自带且参数正确的命令（Windows: ping、tracert、pathping、ipconfig /all、ipconfig /flushdns、nslookup；macOS: ping、traceroute、scutil --dns）。提醒读者截图前打码账号、IP、订阅链接。
- 订阅链接说明：是否提供订阅链接因服务商和时期而异，以官网当前公告与客服答复为准。

## sources 字段
只填你确定真实存在且与内容相关的来源。优先：
- https://www.rfc-editor.org/rfc/rfcNNNN （ICMP 792；DNS 1034/1035；TCP 9293；QUIC 9000；DHCP 2131；NAT 3022；IPv6 8200；往返时延指标 2681；丢包指标 7680；时延变化 3393；RTP 抖动 3550；TCP 吞吐测试 6349；性能指标框架 2330；BGP 4271；NTP 5905；TLS1.3 8446；HTTP 语义 9110；Happy Eyeballs 8305；DoH 8484；DoT 7858；路径 MTU 1191/4821；强制门户 8910）
- https://learn.microsoft.com/zh-cn/windows-server/administration/windows-commands/ping （同路径下 tracert、pathping、ipconfig、nslookup）
- 本站方法说明：只写 label “本站研究方法（经验性排查框架）”，不带 url。
每篇 1–3 条，label 用中文说明它支持什么。

## 可链接的站内路径（必须带结尾斜杠，只能用这些）
/ /diagnostics/ /connection/ /connection/cannot-connect/ /connection/connected-no-internet/ /connection/timeout/
/stability/ /stability/disconnection/ /stability/peak-hours/ /local-network/ /devices/ /clients/ /isp/ /dns/ /account/ /service-status/
/cases/ /lab/ /stable-airports/ /stable-airports/2026/ /compare/ /faq/ /about/ /articles/
/tools/ /tools/checklist/ /tools/latency-analyzer/ /tools/stability-log/ /tools/plan-matcher/ /tools/report/
/articles/{slug}/ ，slug 只能取自下表。

## 30 篇文章（文件 src/content/articles/{slug}.md）
| order | slug | category | 标题 |
|1|airport-or-network|connection|机场连不上，到底是机场的问题还是网络的问题？|
|2|connected-but-no-internet|connection|机场显示已连接，为什么还是无法上网？|
|3|all-nodes-timeout|connection|机场所有节点超时，应该检查哪些因素？|
|4|airport-suddenly-unusable|connection|机场突然无法使用的常见原因|
|5|official-site-unreachable|connection|机场官网打不开是否意味着机场停止服务？|
|6|some-sites-or-apps-fail|connection|为什么只有部分网站或应用无法连接？|
|7|frequent-disconnection|stability|机场网络频繁断线的可能原因|
|8|slow-at-night|stability|为什么机场白天正常，晚上却特别卡？|
|9|low-latency-slow-speed|stability|为什么机场延迟很低，实际网速却很慢？|
|10|packet-loss-vs-jitter|stability|机场网络丢包与延迟波动有什么区别？|
|11|single-speedtest-limits|stability|为什么一次测速不能判断机场是否稳定？|
|12|long-term-line-performance|stability|如何理解机场线路的长期连接表现？|
|13|phone-works-pc-fails|device|为什么手机可以使用机场，电脑却无法连接？|
|14|different-wifi-different-results|device|为什么同一机场在不同 Wi-Fi 下表现不同？|
|15|router-local-network|device|路由器及本地网络异常如何影响连接？|
|16|windows-network-or-client|device|Windows 网络问题与机场客户端故障如何区分？|
|17|dns-resolution-problems|device|DNS 解析问题为什么会造成网页无法打开？|
|18|system-time-software-conflicts|device|系统时间、软件冲突与连接异常的关系|
|19|isp-differences|isp|为什么不同宽带运营商的网络表现存在差异？|
|20|mobile-telecom-unicom|isp|中国移动、中国电信与中国联通网络差异研究|
|21|congestion-and-peak-hours|isp|网络拥堵与晚高峰连接问题|
|22|relay-vs-private-line|isp|公网中转与专线的连接特点|
|23|routing-path-changes|isp|网络路径变化如何影响实际使用体验？|
|24|control-tests|isp|如何通过对照测试缩小网络故障范围？|
|25|what-is-stable-airport|choose|什么样的机场才能称为稳定机场？|
|26|stable-airport-metrics|choose|选择稳定机场之前应该关注哪些指标？|
|27|cheap-vs-expensive|choose|低价格机场与高价格机场的稳定性如何比较？|
|28|node-count-not-quality|choose|为什么节点数量不能直接代表服务质量？|
|29|before-buying-new-airport|choose|购买新机场之前如何判断旧机场的问题？|
|30|stable-airport-guide-2026|choose|2026 年度机场网络稳定性研究与选择指南|

第 20 篇注意：不得编造三家运营商的优劣结论或数据；写可能造成差异的机制与读者自己对照的方法。第 30 篇是方法指南，不排名。
稳定性研究框架权重（第 25/26/30 篇可引用）：长期连接可用性 25%、不同时段表现 20%、丢包及延迟波动 15%、网络环境兼容性 10%、中断及恢复 10%、服务维护与故障通知 10%、套餐透明度及售后 10%；资料不足时不评分。

## 文章 frontmatter（所有字符串用英文双引号包裹）
```
---
order: 1
title: "与上表一致"
seoTitle: "不超过 32 字、与其他页不重复、包含主要搜索词"
description: "60–110 个汉字，独立撰写"
category: "connection"
keywords: ["机场连不上", "..."]
related: ["slug-a", "slug-b", "slug-c"]
technical: false        # 命令/协议较多的技术文章写 true
datePublished: 2026-12-05
dateModified: 2026-12-05
lastVerifiedAt: 2026-12-05
contentYear: 2026
updateHistory:
  - date: 2026-12-05
    note: "首次发布"
sources:
  - label: "RFC 1035：DNS 实现与规范"
    url: "https://www.rfc-editor.org/rfc/rfc1035"
---
```
正文：不写 H1；开头 1–2 段直接回应读者问题；用 ## 与 ###；至少一个可执行检查清单或表格；至少 3 个站内链接；结尾说明证据不足时下一步收集什么。长度 1000–1800 个汉字（不含 frontmatter）。加粗时避免 **“引号”** 紧贴汉字的写法。

## 14 个专题页（文件 src/content/topics/{file}.md）
专题页是该搜索主题的权威入口：给排查顺序、判断表、需要收集的证据、延伸阅读；不要与同主题文章重复段落（文章讲原理与归因思路，专题页讲操作顺序）。正文 800–1300 汉字。
| file | path | section | 核心词 | H1 方向 |
|connection|/connection/|connection|机场网络连接|总览：一次连接经过哪些环节，按现象分流|
|cannot-connect|/connection/cannot-connect/|connection|机场连接不上|
|connected-no-internet|/connection/connected-no-internet/|connection|机场连上但没网|
|timeout|/connection/timeout/|connection|机场连接超时 / 节点超时|
|stability|/stability/|stability|机场网络不稳定|
|disconnection|/stability/disconnection/|stability|机场频繁断线|
|peak-hours|/stability/peak-hours/|stability|机场晚高峰卡顿|
|local-network|/local-network/|research|机场本地网络问题（宽带、Wi-Fi、路由器、移动网络）|
|devices|/devices/|research|机场设备连接问题（Windows、macOS、Android、iOS）|
|clients|/clients/|research|客户端网络问题（版本、配置、系统代理冲突、日志）|
|isp|/isp/|research|运营商网络研究|
|dns|/dns/|research|网络 DNS 问题与基础知识|
|account|/account/|research|机场账户与订阅状态（到期、流量用尽、设备限制、订阅状态）|
|service-status|/service-status/|research|机场服务故障判断（维护、入口异常、部分节点、中断、客服反馈）|

专题 frontmatter：
```
---
title: "页面短标题（用于面包屑）"
h1: "页面 H1"
seoTitle: "唯一标题，含核心词"
description: "60–110 汉字"
path: "/connection/cannot-connect/"
lead: "一两句导语"
section: "connection"
symptom: "none"   # 可选，取值：none cannot-connect no-internet all-timeout partial-timeout slow peak disconnect single-device single-network single-site sub-fail client-error
related:
  - label: "链接文字"
    href: "/diagnostics/"
datePublished: 2026-12-05
dateModified: 2026-12-05
lastVerifiedAt: 2026-12-05
contentYear: 2026
updateHistory:
  - date: 2026-12-05
    note: "首次发布"
sources:
  - label: "本站研究方法（经验性排查框架）"
---
```
正文不写 H1，不要 symptom: "none" 以外的无意义值；不适用就省略 symptom 行。
