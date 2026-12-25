# Resolva

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

Ein mehrsprachiger Support-Arbeitsplatz für Webchat und E-Mail.

Die Bilder zeigen Beispieldaten. Die Sprache lässt sich in den Einstellungen ändern. Nachrichten und eigene Inhalte behalten ihre Originalsprache.

## Funktionen

- Gemeinsamer Posteingang — Nach Zuständigkeit, Status und Kanal filtern, Nachrichten suchen und Wiedervorlagen setzen.
- Gespräche — Antworten, interne Notizen hinzufügen, zuweisen, markieren, lösen und erneut öffnen.
- Kunden — Profile bearbeiten und zugehörige Gespräche einsehen.
- Team — Mitglieder einladen, automatische Zuweisung und Antwortzeiten konfigurieren, aktive Eingaben sehen.
- Selbsthilfe — Webchat einbetten, Hilfeartikel veröffentlichen und Bewertungen erfassen.
- Betrieb — Berichte ansehen, Benachrichtigungen einrichten und PostgreSQL-Sicherungen prüfen.

## Screenshots

**Posteingang**

![Posteingang](../screenshots/inbox.png)

<details>
<summary>Weitere Screenshots</summary>

**Kunden**

![Kunden](../screenshots/contacts.png)

**Berichte**

![Berichte](../screenshots/reports.png)

**Einstellungen**

![Einstellungen](../screenshots/settings.png)

**Mobil**

![Mobil](../screenshots/mobile.png)

</details>

## Lokaler Start

Installieren Sie Node.js 24+, Docker Desktop mit Compose und PowerShell unter Windows. Klonen Sie das Repository, wechseln Sie in den Projektordner und führen Sie die folgenden Befehle aus. Das Skript erstellt fehlende lokale Geheimnisse und startet Datenbank und Anwendung. Öffnen Sie http://127.0.0.1:4317/#register für den ersten Arbeitsbereich.

```powershell
git clone https://github.com/smyeeai/Resolva.git Resolva
cd Resolva
npm ci
.\trial-init.ps1
```

## Erste Schritte

1. Arbeitsbereich erstellen und anmelden.
2. In den Einstellungen die Besucheransicht öffnen, eine Anfrage senden und im Posteingang antworten.
3. Team einladen und Kanäle konfigurieren.

## Projektstruktur

Der Node.js-Server speichert Konten, Gespräche und Anhänge in PostgreSQL. Derselbe lokale Dienst liefert Arbeitsfläche, Chat und Startseite. Compose betreibt die Datenbank auf Port 55437.

## Nützliche Befehle

Bei laufender Datenbank startet npm start die Anwendung. npm run backup erstellt und prüft eine verschlüsselte Sicherung. npm run preflight prüft Voraussetzungen. Tests auf einer isolierten lokalen Instanz ausführen.

## Konfiguration und Grenzen

Richten Sie Support-Mail, Verifizierungsmail und optionale KI getrennt ein. E-Mail benötigt IMAP TLS, SMTP und gültige Zugangsdaten. KI benötigt einen HTTPS-Anbieter und eine Bestätigung. localhost ist nur auf diesem Rechner erreichbar. Öffentliches HTTPS, Dateiscans und Push auf echten Geräten erfordern weitere Einrichtung und Prüfung. Geheimnisse und Sicherungen vertraulich behandeln. Das Projekt steht unter der [MIT-Lizenz](../../LICENSE).

## Kontakt

| Telegram | WhatsApp | WeChat |
|---|---|---|
| [@nizouge](https://t.me/nizouge) | [Auf WhatsApp chatten](https://wa.me/8615820208828) | WeChat-ID: `nizouge` |
| <img src="../contact/telegram-link.png" width="160" alt="Telegram QR-Code"> | <img src="../contact/whatsapp-link.png" width="160" alt="WhatsApp QR-Code"> | <img src="../contact/wechat.png" width="160" alt="WeChat QR-Code"> |
