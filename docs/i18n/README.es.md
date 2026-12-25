# Resolva

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

Un espacio de soporte multilingüe para chats web y correos.

Las capturas muestran datos de ejemplo. El idioma se cambia en Ajustes; los mensajes y contenidos personalizados conservan su idioma.

## Funciones

- Bandeja unificada — Filtra por responsable, estado y canal, busca mensajes y programa seguimientos.
- Conversaciones — Responde, añade notas internas, asigna, etiqueta, resuelve y reabre casos.
- Clientes — Edita perfiles y consulta conversaciones relacionadas.
- Equipo — Invita miembros, configura asignación automática y tiempos de respuesta y ve quién responde.
- Autoservicio — Inserta el chat, publica artículos de ayuda y recoge valoraciones.
- Operaciones — Consulta informes, configura avisos y verifica copias de PostgreSQL.

## Capturas

**Bandeja**

![Bandeja](../screenshots/inbox.png)

<details>
<summary>Más capturas</summary>

**Clientes**

![Clientes](../screenshots/contacts.png)

**Informes**

![Informes](../screenshots/reports.png)

**Ajustes**

![Ajustes](../screenshots/settings.png)

**Móvil**

![Móvil](../screenshots/mobile.png)

</details>

## Inicio local

Instala Node.js 24+, Docker Desktop con Compose y PowerShell en Windows. Clona el repositorio, entra en su carpeta y ejecuta los comandos siguientes. El script crea secretos locales si faltan e inicia la base de datos y la aplicación. Abre http://127.0.0.1:4317/#register para crear el primer espacio.

```powershell
git clone https://github.com/smyeeai/Resolva.git Resolva
cd Resolva
npm ci
.\trial-init.ps1
```

## Primeros pasos

1. Crea un espacio e inicia sesión.
2. En Ajustes abre la vista del visitante, envía una consulta y responde desde la bandeja.
3. Invita al equipo y configura los canales.

## Estructura

El servidor Node.js guarda cuentas, conversaciones y archivos en PostgreSQL. La aplicación local sirve el panel, el chat y la página de inicio. Compose ejecuta la base en el puerto 55437.

## Comandos útiles

Con la base activa, npm start inicia la aplicación. npm run backup crea y verifica una copia cifrada. npm run preflight comprueba los requisitos. Ejecuta las pruebas en una instancia local aislada.

## Configuración y límites

Configura por separado el correo de soporte, el de verificación y la IA opcional. El correo requiere IMAP TLS, SMTP y credenciales válidas. La IA requiere un proveedor HTTPS y confirmación. localhost solo funciona en el equipo local. HTTPS público, análisis de archivos y notificaciones en dispositivos reales requieren configuración y validación adicionales. Protege claves y copias. El proyecto utiliza la [licencia MIT](../../LICENSE).

## Contacto

| Telegram | WhatsApp | WeChat |
|---|---|---|
| [@nizouge](https://t.me/nizouge) | [Chatear en WhatsApp](https://wa.me/8615820208828) | ID de WeChat: `nizouge` |
| <img src="../contact/telegram-link.png" width="160" alt="Telegram Código QR"> | <img src="../contact/whatsapp-link.png" width="160" alt="WhatsApp Código QR"> | <img src="../contact/wechat.png" width="160" alt="WeChat Código QR"> |
