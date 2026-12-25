# Resolva

[English](README.md) · [简体中文](docs/i18n/README.zh-CN.md) · [Español](docs/i18n/README.es.md) · [Français](docs/i18n/README.fr.md) · [Deutsch](docs/i18n/README.de.md) · [Português](docs/i18n/README.pt.md) · [繁體中文](docs/i18n/README.zh-TW.md) · [日本語](docs/i18n/README.ja.md) · [한국어](docs/i18n/README.ko.md)

A multilingual workspace for website chat and email support.

Screenshots show sample data in the demo workspace. Interface language can be changed in Settings. Customer messages and custom content retain their original language.

## Features

- Unified inbox — Filter by owner, status and channel, search messages and schedule follow-ups.
- Conversations — Reply, add internal notes, assign, tag, resolve and reopen.
- Contacts — Edit customer profiles and view related conversations.
- Team — Invite members, configure automatic assignment and response timers, and see active replies.
- Self-service — Embed the chat widget, publish help articles and collect ratings.
- Operations — View reports, configure alerts and verify PostgreSQL backups.

## Screenshots

**Inbox**

![Inbox](docs/screenshots/inbox.png)

<details>
<summary>More screenshots</summary>

**Contacts**

![Contacts](docs/screenshots/contacts.png)

**Reports**

![Reports](docs/screenshots/reports.png)

**Settings**

![Settings](docs/screenshots/settings.png)

**Mobile**

![Mobile](docs/screenshots/mobile.png)

</details>

## Local setup

Install Node.js 24+, Docker Desktop with Compose and PowerShell on Windows. Clone the repository, enter its directory and run the commands below. The initialization script creates missing local secrets and starts the database and app. Open http://127.0.0.1:4317/#register to create the first workspace.

```powershell
git clone https://github.com/smyeeai/Resolva.git Resolva
cd Resolva
npm ci
.\trial-init.ps1
```

## Getting started

1. Create a workspace and sign in.
2. Open Settings → visitor preview and send a test question. Return to the inbox to reply.
3. Invite teammates and configure your channels in Settings.

## Project structure

The Node.js server uses PostgreSQL for accounts, conversations and attachments. The browser workspace, visitor widget and public home are served by the same local process. Docker Compose runs the database on port 55437.

## Repository layout

```text
src/client/    Interface source and templates
src/server/    Server modules and SQL
tests/         Automated tests
docs/i18n/     Translated READMEs
docs/guides/   Setup and operating guides
docs/screenshots/  Product images
```

See the [documentation index](docs/README.md) for guides and translations.

## Useful commands

npm start starts the local app when the database is running. npm run backup creates and verifies an encrypted backup. npm run preflight checks deployment prerequisites. Tests may create temporary databases; run them on an isolated local instance.

## Configuration and limits

Configure support email, account verification email and optional AI separately in Settings. Email requires IMAP TLS, SMTP and valid credentials. AI translation and drafts require an HTTPS provider and user confirmation. Localhost is accessible on the host only. Public HTTPS, malware scanning and real-device push delivery need separate configuration and validation. Keep secrets and backups private. Licensed under the [MIT License](LICENSE).

## Contact

| Telegram | WhatsApp | WeChat |
|---|---|---|
| [@nizouge](https://t.me/nizouge) | [Chat on WhatsApp](https://wa.me/8615820208828) | WeChat ID: `nizouge` |
| <img src="docs/contact/telegram-link.png" width="160" alt="Telegram QR code"> | <img src="docs/contact/whatsapp-link.png" width="160" alt="WhatsApp QR code"> | <img src="docs/contact/wechat.png" width="160" alt="WeChat QR code"> |
