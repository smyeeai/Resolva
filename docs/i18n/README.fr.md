# Resolva

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

Un espace de support multilingue pour le chat web et les e-mails.

Les captures montrent des données de démonstration. La langue se règle dans les paramètres. Les messages et contenus personnalisés restent dans leur langue d’origine.

## Fonctionnalités

- Boîte unifiée — Filtrez par responsable, état et canal, recherchez des messages et planifiez un suivi.
- Conversations — Répondez, ajoutez des notes internes, attribuez, étiquetez, résolvez et rouvrez.
- Clients — Modifiez les profils et consultez les conversations associées.
- Équipe — Invitez des membres, configurez l’attribution automatique et les délais, voyez qui répond.
- Libre-service — Intégrez le chat, publiez des articles et recueillez les évaluations.
- Exploitation — Consultez les rapports, configurez les alertes et vérifiez les sauvegardes PostgreSQL.

## Captures

**Réception**

![Réception](../screenshots/inbox.png)

<details>
<summary>Autres captures</summary>

**Clients**

![Clients](../screenshots/contacts.png)

**Rapports**

![Rapports](../screenshots/reports.png)

**Réglages**

![Réglages](../screenshots/settings.png)

**Mobile**

![Mobile](../screenshots/mobile.png)

</details>

## Démarrage local

Installez Node.js 24+, Docker Desktop avec Compose et PowerShell sous Windows. Clonez le dépôt, entrez dans son dossier et exécutez les commandes ci-dessous. Le script crée les secrets manquants et démarre la base et l’application. Ouvrez http://127.0.0.1:4317/#register pour créer le premier espace.

```powershell
git clone https://github.com/smyeeai/Resolva.git Resolva
cd Resolva
npm ci
.\trial-init.ps1
```

## Premiers pas

1. Créez un espace et connectez-vous.
2. Ouvrez l’aperçu visiteur dans les réglages, envoyez une demande et répondez depuis la boîte.
3. Invitez votre équipe et configurez les canaux.

## Structure

Le serveur Node.js stocke comptes, conversations et pièces jointes dans PostgreSQL. Le même service fournit le tableau de bord, le chat et l’accueil. Compose lance la base sur le port 55437.

## Commandes utiles

Avec la base active, npm start lance l’application. npm run backup crée et vérifie une sauvegarde chiffrée. npm run preflight vérifie les prérequis. Exécutez les tests sur une instance locale isolée.

## Configuration et limites

Configurez séparément les e-mails de support, de vérification et le service IA facultatif. Le courrier nécessite IMAP TLS, SMTP et des identifiants valides. L’IA exige un fournisseur HTTPS et une confirmation. localhost est accessible uniquement sur le poste. HTTPS public, analyse des fichiers et notifications sur appareils réels nécessitent une configuration et une validation supplémentaires. Protégez secrets et sauvegardes. Ce projet est sous [licence MIT](../../LICENSE).

## Contact

| Telegram | WhatsApp | WeChat |
|---|---|---|
| [@nizouge](https://t.me/nizouge) | [Discuter sur WhatsApp](https://wa.me/8615820208828) | Identifiant WeChat: `nizouge` |
| <img src="../contact/telegram-link.png" width="160" alt="Telegram Code QR"> | <img src="../contact/whatsapp-link.png" width="160" alt="WhatsApp Code QR"> | <img src="../contact/wechat.png" width="160" alt="WeChat Code QR"> |
