# Resolva

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

Um espaço de suporte multilíngue para chat web e e-mail.

As imagens mostram dados de exemplo. O idioma pode ser alterado nas configurações. Mensagens e conteúdo personalizado mantêm o idioma original.

## Recursos

- Caixa unificada — Filtre por responsável, status e canal, busque mensagens e programe acompanhamentos.
- Conversas — Responda, adicione notas internas, atribua, marque, resolva e reabra casos.
- Clientes — Edite perfis e veja conversas relacionadas.
- Equipe — Convide membros, configure atribuição automática e prazos e veja quem responde.
- Autoatendimento — Incorpore o chat, publique artigos e receba avaliações.
- Operações — Consulte relatórios, configure avisos e verifique backups do PostgreSQL.

## Capturas

**Caixa de entrada**

![Caixa de entrada](../screenshots/inbox.png)

<details>
<summary>Mais capturas</summary>

**Clientes**

![Clientes](../screenshots/contacts.png)

**Relatórios**

![Relatórios](../screenshots/reports.png)

**Configurações**

![Configurações](../screenshots/settings.png)

**Celular**

![Celular](../screenshots/mobile.png)

</details>

## Início local

Instale Node.js 24+, Docker Desktop com Compose e PowerShell no Windows. Clone o repositório, entre na pasta e execute os comandos abaixo. O script cria segredos locais ausentes e inicia o banco e o aplicativo. Abra http://127.0.0.1:4317/#register para criar o primeiro espaço.

```powershell
git clone https://github.com/smyeeai/Resolva.git Resolva
cd Resolva
npm ci
.\trial-init.ps1
```

## Primeiros passos

1. Crie um espaço e entre.
2. Abra a prévia do visitante nas configurações, envie uma consulta e responda pela caixa de entrada.
3. Convide a equipe e configure os canais.

## Estrutura

O servidor Node.js armazena contas, conversas e anexos no PostgreSQL. O serviço local oferece painel, chat e página inicial. O Compose executa o banco na porta 55437.

## Comandos úteis

Com o banco ativo, npm start inicia o aplicativo. npm run backup cria e verifica uma cópia criptografada. npm run preflight verifica os requisitos. Execute testes em uma instância local isolada.

## Configuração e limites

Configure separadamente o e-mail de suporte, o de verificação e a IA opcional. O e-mail requer IMAP TLS, SMTP e credenciais válidas. A IA exige um provedor HTTPS e confirmação. localhost só é acessível no computador local. HTTPS público, verificação de arquivos e notificações em dispositivos reais exigem configuração e validação adicionais. Proteja chaves e backups. O projeto usa a [licença MIT](../../LICENSE).

## Contato

| Telegram | WhatsApp | WeChat |
|---|---|---|
| [@nizouge](https://t.me/nizouge) | [Conversar no WhatsApp](https://wa.me/8615820208828) | ID do WeChat: `nizouge` |
| <img src="../contact/telegram-link.png" width="160" alt="Telegram Código QR"> | <img src="../contact/whatsapp-link.png" width="160" alt="WhatsApp Código QR"> | <img src="../contact/wechat.png" width="160" alt="WeChat Código QR"> |
