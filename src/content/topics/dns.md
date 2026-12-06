---
title: "网络 DNS 问题"
h1: "网络 DNS 问题与基础知识：解析异常的识别和处理"
seoTitle: "DNS 解析问题排查：基础知识与机场使用场景"
description: "介绍域名解析的基本过程，说明怎样用 nslookup、ipconfig 和 scutil 查看解析状态，识别缓存、解析服务器与客户端接管带来的常见异常。"
path: "/dns/"
lead: "域名解析是把网址换成地址的步骤。它出错时，网络看起来像断了，其实可能只是找不到门牌号。"
section: "research"
related:
  - label: "DNS 问题为什么导致网页打不开"
    href: "/articles/dns-resolution-problems/"
  - label: "连上但没网"
    href: "/connection/connected-no-internet/"
  - label: "本地网络问题"
    href: "/local-network/"
  - label: "客户端网络问题"
    href: "/clients/"
datePublished: 2026-12-05
dateModified: 2026-12-05
lastVerifiedAt: 2026-12-05
contentYear: 2026
updateHistory:
  - date: 2026-12-05
    note: "首次发布"
sources:
  - label: "RFC 1035：DNS 实现与报文规范"
    url: "https://www.rfc-editor.org/rfc/rfc1035"
  - label: "RFC 8484：通过 HTTPS 进行 DNS 查询（DoH）"
    url: "https://www.rfc-editor.org/rfc/rfc8484"
  - label: "微软文档：nslookup 命令用法"
    url: "https://learn.microsoft.com/zh-cn/windows-server/administration/windows-commands/nslookup"
---

## 需要知道的几个概念

| 名称 | 含义 |
|---|---|
| 域名 | 便于记忆的网址部分 |
| 解析服务器 | 帮你查询域名对应地址的服务器 |
| 缓存 | 查过的结果暂存一段时间，过期后重查 |
| 加密解析 | DoH、DoT 等，用加密通道发送查询 |
| 客户端接管解析 | 代理类客户端按自身规则处理部分或全部查询 |

一台设备上，系统、浏览器和客户端可能各自使用不同的解析设置。排查时要弄清当前是谁在回答。

## 哪些现象值得怀疑解析

- 浏览器提示找不到服务器地址。
- 能 ping 通某个外部 IP，却打不开任何域名。
- 个别网站打不开，换网络后正常。
- 修改过解析设置或切换网络后开始异常。

反过来，如果域名能解析出地址但连接超时，应转到[超时专题](/connection/timeout/)。

## 排查步骤

### 一、查看现在用的解析服务器

Windows 用 `ipconfig /all`；macOS 用 `scutil --dns`。记录原值，便于改回。

### 二、查询对照

执行 `nslookup example.com`，把示例域名换成打不开的那个。输出开头会显示应答的服务器。还可以在命令后追加另一个解析服务器地址进行查询，例如 `nslookup example.com 192.168.1.1`（换成你的路由器地址），比较是否一致。

大型网站在不同解析服务器上返回不同地址是常见现象，仅凭地址不同不能说明解析被篡改。

### 三、清理缓存

Windows 执行 `ipconfig /flushdns`。浏览器自身也可能有缓存，关闭后重开再试。

### 四、分开测试客户端内外

退出客户端查询一次，开启后再访问一次。只有开启时异常，请查看客户端的解析相关设置和日志。系统命令的结果在接管状态下可能与客户端内部解析不同。

### 五、换网络对照

换热点后正常，优先看原网络的路由器解析设置或运营商分配的解析服务器。

## 结果判断表

| 查询结果 | 可能方向 |
|---|---|
| 超时无应答 | 解析服务器不可达，或被网络设置拦截 |
| 提示域名不存在 | 拼写错误、域名本身变化，或解析服务器结果异常 |
| 能返回地址但打不开 | 问题可能不在解析 |
| 清缓存后恢复 | 旧缓存可能是原因之一，留意是否复发 |
| 浏览器失败而命令成功 | 浏览器启用了单独的加密解析或扩展设置 |

## 修改设置的原则

一次只改一处，记录原值；公司和学校网络可能要求使用指定解析服务器，应遵守管理规定。更换解析服务器不一定带来速度改善。

## 记录清单

- [ ] 打不开的域名和浏览器提示原文
- [ ] 当前解析服务器
- [ ] nslookup 完整输出
- [ ] 客户端开与关的差别
- [ ] 另一网络的结果

输出中可能含有内网和公网地址，分享前打码账号、IP 和订阅链接。

## 官网域名解析不了怎么办

先换网络和解析方式对照，并查看服务方其他官方通知渠道。单凭打不开不能推断服务停止，可读[官网打不开意味着什么](/articles/official-site-unreachable/)。原理层面的展开见[DNS 解析问题文章](/articles/dns-resolution-problems/)。若各项对照仍矛盾，保留输出文本，注明时间与网络，交给服务方或网络管理员核对。
