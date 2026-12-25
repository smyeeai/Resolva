# Resolva

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

Resolva 是多語言客服工作台，將網站即時聊天與電子郵件集中在同一個收件匣。

截圖使用示範資料。可在設定切換語言。訊息和自訂內容保留原文。

## 主要功能

- 統一收件匣 — 依負責人、狀態和管道篩選，搜尋訊息並設定稍後跟進。
- 對話處理 — 回覆、加入內部備註、指派、加上標籤、解決或重新開啟對話。
- 客戶資料 — 檢視及編輯客戶資料，查看相關歷史對話。
- 團隊協作 — 邀請成員、設定自動分配與回應計時，查看同事正在回覆的提示。
- 自助服務 — 嵌入網站聊天元件、發布說明文章並收集滿意度評分。
- 營運管理 — 查看報表、設定通知，備份並驗證 PostgreSQL 資料庫。

## 產品截圖

**收件匣**

![收件匣](../screenshots/inbox.png)

<details>
<summary>更多介面截圖</summary>

**客戶資料**

![客戶資料](../screenshots/contacts.png)

**統計報告**

![統計報告](../screenshots/reports.png)

**設定**

![設定](../screenshots/settings.png)

**手機介面**

![手機介面](../screenshots/mobile.png)

</details>

## 本機啟動

Windows 需安裝 Node.js 24 以上、支援 Compose 的 Docker Desktop 和 PowerShell。複製儲存庫並進入目錄後執行下列命令。初始化腳本只在缺少時建立本機密鑰，並啟動資料庫和應用程式。開啟 http://127.0.0.1:4317/#register 建立第一個工作空間。

```powershell
git clone https://github.com/smyeeai/Resolva.git Resolva
cd Resolva
npm ci
.\trial-init.ps1
```

## 快速體驗

1. 建立工作空間並登入。
2. 在設定開啟訪客預覽，傳送測試問題，再回收件匣回覆。
3. 邀請團隊成員並設定管道。

## 專案結構

Node.js 服務透過 PostgreSQL 儲存帳號、對話和附件。本機服務提供工作台、訪客聊天與首頁。Compose 在 55437 連接埠執行資料庫。

## 常用命令

資料庫執行時，npm start 啟動應用程式。npm run backup 建立並驗證加密備份。npm run preflight 檢查部署條件。請在隔離的本機執行測試。

## 設定與使用範圍

分別設定客服信箱、帳號驗證信箱與選用的 AI 服務。郵件需要 IMAP TLS、SMTP 和有效憑證。AI 需要 HTTPS 供應商及使用者確認。localhost 僅能在本機存取。公開 HTTPS、檔案掃描及真實裝置推播需另行設定和驗證。請保管好密鑰與備份。本專案採用 [MIT 授權](../../LICENSE)。

## 聯絡我

| Telegram | WhatsApp | WeChat |
|---|---|---|
| [@nizouge](https://t.me/nizouge) | [透過 WhatsApp 聯絡](https://wa.me/8615820208828) | 微信 ID: `nizouge` |
| <img src="../contact/telegram-link.png" width="160" alt="Telegram 行動條碼"> | <img src="../contact/whatsapp-link.png" width="160" alt="WhatsApp 行動條碼"> | <img src="../contact/wechat.png" width="160" alt="WeChat 行動條碼"> |
