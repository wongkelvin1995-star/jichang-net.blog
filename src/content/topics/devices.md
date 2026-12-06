---
title: "设备连接问题"
h1: "机场设备连接问题：Windows、macOS、Android 与 iOS 分别查什么"
seoTitle: "机场单设备连不上：Windows、macOS、手机排查"
description: "同一账户在别的设备可用、某台设备却连不上时，按 Windows、macOS、Android、iOS 分别核对时间、代理设置、权限、省电策略与软件冲突。"
path: "/devices/"
lead: "别的设备能用、这一台不行，差异就是线索。先确认对照条件一致，再看系统设置。"
section: "research"
symptom: "single-device"
related:
  - label: "手机能用电脑却连不上"
    href: "/articles/phone-works-pc-fails/"
  - label: "Windows 网络问题与客户端故障区分"
    href: "/articles/windows-network-or-client/"
  - label: "客户端网络问题"
    href: "/clients/"
  - label: "账户设备数量限制"
    href: "/account/"
datePublished: 2026-12-05
dateModified: 2026-12-05
lastVerifiedAt: 2026-12-05
contentYear: 2026
updateHistory:
  - date: 2026-12-05
    note: "首次发布"
sources:
  - label: "RFC 5905：NTP 网络时间同步协议"
    url: "https://www.rfc-editor.org/rfc/rfc5905"
  - label: "微软文档：ipconfig 命令用法"
    url: "https://learn.microsoft.com/zh-cn/windows-server/administration/windows-commands/ipconfig"
  - label: "本站研究方法（经验性排查框架）"
---

## 先让对照公平

比较两台设备前，确认它们连的是同一个 Wi-Fi、使用相近时间更新的配置、选择同一节点。手机若仍在用蜂窝数据，这个对照就不成立。另外查一下账户是否有在线设备数量限制。

## 所有系统通用的四项

- [ ] 日期、时间、时区正确，且开启自动同步
- [ ] 没有第二个代理、VPN 或网络过滤软件同时运行
- [ ] 客户端来自官方或可信渠道，版本适配当前系统
- [ ] 退出客户端后，该设备能正常访问普通网站

## Windows

1. 打开“设置”中的代理页面，查看是否残留手动代理地址或脚本。
2. 执行 `ipconfig /all`，留意是否有多个虚拟网卡同时启用。
3. 检查防火墙与安全软件是否阻止了客户端。
4. 需要虚拟网卡或系统级接管时，确认安装与授权步骤已按客户端说明完成。
5. 解析异常时执行 `ipconfig /flushdns` 后复测。

进一步的区分方法见 [Windows 问题与客户端故障](/articles/windows-network-or-client/)。

## macOS

1. 在网络设置里查看当前网络服务的代理项是否残留。
2. 系统是否提示需要允许网络扩展或 VPN 配置，是否曾点过拒绝。
3. 用 `scutil --dns` 查看生效的解析配置。
4. 有线与无线同时连接时，确认实际使用的是哪一个。

## Android

1. 系统 VPN 权限是否授予客户端；同一时间一般只能有一个应用占用。
2. 电池优化是否限制后台运行，各品牌菜单位置不同。
3. 是否启用了按应用代理，导致目标应用被排除在外。
4. 私人 DNS 设置是否与当前网络冲突，可记录原值后临时调整对比。

## iOS 与 iPadOS

1. 在系统设置中查看 VPN 配置是否存在且处于启用状态。
2. 低数据模式或应用的蜂窝数据权限是否限制了联网。
3. 描述文件或设备管理策略（常见于公司设备）可能限制网络设置，应向管理员确认。
4. 客户端的获取方式以官方说明为准，不要使用来历不明的共享账号。

## 判断参考

| 现象 | 优先排查 |
|---|---|
| 只有电脑失败 | 系统代理残留、安全软件、系统时间 |
| 只有手机后台掉线 | 省电与后台限制，见[断线专题](/stability/disconnection/) |
| 更新系统后失败 | 权限是否被重置、客户端是否支持新版本 |
| 浏览器可用，某应用不行 | 应用是否走代理、按应用规则 |
| 换网络后该设备恢复 | 与原网络的兼容性，见[本地网络](/local-network/) |

以上为可能方向，需要通过改动单项并复测来确认。

## 反馈时附带

设备型号、系统版本、客户端版本、报错原文、正常设备与异常设备的差异清单。截图前打码账号、IP 和订阅链接。可用[排查清单工具](/tools/checklist/)逐项勾选。

## 查不出差异时

在异常设备上记录现有配置后，只重置客户端自身配置并重新导入，仍失败再考虑系统网络重置。网络重置会清除已保存的 Wi-Fi 等设置，操作前做好记录。若依旧无法定位，把两台设备同一时间的日志交给服务方比对。
