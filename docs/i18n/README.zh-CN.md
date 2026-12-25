# Resolva

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

Resolva 是一款多语言客服工作台，将网站在线聊天和电子邮件集中到统一收件箱。

截图展示演示工作台的模拟数据。可在设置中切换界面语言。客户消息和自定义内容保留原文。

## 主要功能

- 统一收件箱 — 按负责人、状态和渠道筛选，搜索消息，或设置稍后跟进。
- 会话处理 — 回复客户、添加内部备注、分配负责人、打标签、解决或重新打开会话。
- 客户资料 — 查看并编辑客户信息，关联同一客户的历史会话。
- 团队协作 — 邀请成员、配置自动分配和响应计时，查看同事正在回复的提示。
- 客户自助 — 嵌入网站聊天组件、发布帮助文章并收集满意度评分。
- 运营管理 — 查看统计报告、配置提醒，并备份和校验 PostgreSQL 数据库。

## 产品截图

**收件箱**

![收件箱](../screenshots/inbox.png)

<details>
<summary>更多界面截图</summary>

**客户资料**

![客户资料](../screenshots/contacts.png)

**统计报告**

![统计报告](../screenshots/reports.png)

**设置**

![设置](../screenshots/settings.png)

**手机界面**

![手机界面](../screenshots/mobile.png)

</details>

## 本地启动

Windows 环境需安装 Node.js 24 及以上版本、支持 Compose 的 Docker Desktop 和 PowerShell。克隆仓库并进入项目目录后，运行以下命令。初始化脚本仅在缺失时创建本地密钥，并启动数据库和应用。打开 http://127.0.0.1:4317/#register 创建首个工作空间。

```powershell
git clone https://github.com/smyeeai/Resolva.git Resolva
cd Resolva
npm ci
.\trial-init.ps1
```

## 快速体验

1. 创建工作空间并登录。
2. 在「设置 → 访客端预览」发送一条测试咨询，回到收件箱回复。
3. 在设置中邀请团队成员并配置渠道。

## 项目结构

Node.js 服务通过 PostgreSQL 保存账号、会话和附件。工作台、访客组件和品牌首页由同一个本地服务提供。Docker Compose 在本机 55437 端口运行数据库。

## 常用命令

数据库运行时，使用 npm start 启动本地应用。npm run backup 创建并校验加密备份。npm run preflight 检查部署前提。测试可能创建临时数据库，请在隔离的本机实例运行。

## 配置与使用边界

在设置中分别配置客服邮箱、账号验证码邮箱和可选的 AI 服务。邮件需要 IMAP TLS、SMTP 和有效凭据。AI 翻译和拟回复需要 HTTPS 服务商，并在用户确认后提交。localhost 仅本机可访问。公网 HTTPS、恶意文件扫描和真实设备推送送达需另行配置和验证。请妥善保管密钥及备份。本项目采用 [MIT 许可证](../../LICENSE)。

## 联系我

| Telegram | WhatsApp | WeChat |
|---|---|---|
| [@nizouge](https://t.me/nizouge) | [通过 WhatsApp 联系](https://wa.me/8615820208828) | 微信号: `nizouge` |
| <img src="../contact/telegram-link.png" width="160" alt="Telegram 二维码"> | <img src="../contact/whatsapp-link.png" width="160" alt="WhatsApp 二维码"> | <img src="../contact/wechat.png" width="160" alt="WeChat 二维码"> |
