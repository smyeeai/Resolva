# Resolva

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

Web チャットとメールをまとめる多言語カスタマーサポート作業画面です。

画面例にはデモデータを使用しています。言語は設定で変更できます。メッセージと独自コンテンツは原文のままです。

## 主な機能

- 統合受信箱 — 担当者、状態、チャネルで絞り込み、検索や対応予約ができます。
- 会話管理 — 返信、社内メモ、割り当て、タグ付け、解決、再開ができます。
- 顧客情報 — 連絡先を編集し、関連する会話を確認できます。
- チーム — 招待、自動割り当て、応答時間の設定、入力中の表示に対応します。
- セルフサービス — チャットの埋め込み、ヘルプ記事の公開、満足度評価の収集ができます。
- 運用 — レポート、通知設定、PostgreSQL のバックアップと検証を利用できます。

## 画面例

**受信箱**

![受信箱](../screenshots/inbox.png)

<details>
<summary>その他の画面</summary>

**顧客**

![顧客](../screenshots/contacts.png)

**レポート**

![レポート](../screenshots/reports.png)

**設定**

![設定](../screenshots/settings.png)

**モバイル**

![モバイル](../screenshots/mobile.png)

</details>

## ローカル起動

Windows に Node.js 24 以降、Compose 対応の Docker Desktop、PowerShell を用意します。リポジトリを複製してディレクトリに移動し、以下を実行します。スクリプトは不足する秘密情報を作成し、DB とアプリを起動します。http://127.0.0.1:4317/#register で最初のワークスペースを作成します。

```powershell
git clone https://github.com/smyeeai/Resolva.git Resolva
cd Resolva
npm ci
.\trial-init.ps1
```

## 使い始める

1. ワークスペースを作成してログインします。
2. 設定から訪問者プレビューを開き、質問を送信して受信箱で返信します。
3. メンバーを招待し、チャネルを設定します。

## 構成

Node.js サーバーはアカウント、会話、添付ファイルを PostgreSQL に保存します。同じローカルサービスが作業画面、チャット、ホームを提供します。Compose はポート 55437 で DB を実行します。

## 便利なコマンド

DB 起動中は npm start でアプリを起動します。npm run backup は暗号化バックアップを作成して検証します。npm run preflight は前提条件を確認します。テストは隔離したローカル環境で実行してください。

## 設定と制限

サポートメール、認証メール、任意の AI サービスは個別に設定します。メールには IMAP TLS、SMTP、有効な認証情報が必要です。AI は HTTPS プロバイダーと利用者の確認を必要とします。localhost は端末内のみで利用できます。公開 HTTPS、ファイルスキャン、実機への通知配信は別途設定と検証が必要です。秘密情報とバックアップを保管してください。[MIT ライセンス](../../LICENSE)を採用しています。

## 連絡先

| Telegram | WhatsApp | WeChat |
|---|---|---|
| [@nizouge](https://t.me/nizouge) | [WhatsApp で連絡](https://wa.me/8615820208828) | WeChat ID: `nizouge` |
| <img src="../contact/telegram-link.png" width="160" alt="Telegram QR コード"> | <img src="../contact/whatsapp-link.png" width="160" alt="WhatsApp QR コード"> | <img src="../contact/wechat.png" width="160" alt="WeChat QR コード"> |
