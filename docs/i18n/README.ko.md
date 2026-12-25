# Resolva

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

웹 채팅과 이메일을 통합하는 다국어 고객 지원 작업 공간입니다.

화면은 예시 데이터를 사용합니다. 설정에서 언어를 바꿀 수 있습니다. 메시지와 사용자 지정 콘텐츠는 원문을 유지합니다.

## 주요 기능

- 통합 받은편지함 — 담당자, 상태, 채널별로 필터링하고 검색하며 후속 일정을 지정합니다.
- 대화 관리 — 답장, 내부 메모, 담당자 지정, 태그, 해결 및 다시 열기를 지원합니다.
- 고객 정보 — 연락처를 수정하고 관련 대화를 확인합니다.
- 팀 협업 — 구성원 초대, 자동 배정, 응답 시간 설정 및 입력 중 표시를 지원합니다.
- 셀프서비스 — 채팅을 삽입하고 도움말을 게시하며 만족도 평가를 수집합니다.
- 운영 — 보고서, 알림 설정, PostgreSQL 백업 및 검증을 제공합니다.

## 화면 예시

**받은편지함**

![받은편지함](../screenshots/inbox.png)

<details>
<summary>추가 화면</summary>

**고객**

![고객](../screenshots/contacts.png)

**보고서**

![보고서](../screenshots/reports.png)

**설정**

![설정](../screenshots/settings.png)

**모바일**

![모바일](../screenshots/mobile.png)

</details>

## 로컬 시작

Windows에 Node.js 24 이상, Compose가 포함된 Docker Desktop, PowerShell을 설치합니다. 저장소를 복제하고 폴더로 이동한 뒤 아래 명령을 실행합니다. 스크립트는 없는 비밀값을 만들고 데이터베이스와 앱을 시작합니다. http://127.0.0.1:4317/#register 에서 첫 작업 공간을 만듭니다.

```powershell
git clone https://github.com/smyeeai/Resolva.git Resolva
cd Resolva
npm ci
.\trial-init.ps1
```

## 시작하기

1. 작업 공간을 만들고 로그인합니다.
2. 설정에서 방문자 미리보기를 열어 질문을 보내고 받은편지함에서 답장합니다.
3. 팀원을 초대하고 채널을 설정합니다.

## 프로젝트 구성

Node.js 서버는 계정, 대화, 첨부 파일을 PostgreSQL에 저장합니다. 로컬 서비스가 작업 화면, 채팅, 홈을 제공합니다. Compose는 포트 55437에서 데이터베이스를 실행합니다.

## 유용한 명령

데이터베이스가 실행 중이면 npm start로 앱을 시작합니다. npm run backup은 암호화 백업을 만들고 검증합니다. npm run preflight는 배포 요건을 검사합니다. 테스트는 격리된 로컬 인스턴스에서 실행하세요.

## 설정 및 제한

지원 이메일, 계정 인증 이메일, 선택적 AI 서비스를 각각 설정합니다. 이메일에는 IMAP TLS, SMTP, 유효한 자격 증명이 필요합니다. AI에는 HTTPS 공급자와 사용자 확인이 필요합니다. localhost는 해당 컴퓨터에서만 접근할 수 있습니다. 공개 HTTPS, 파일 검사, 실제 기기 푸시 전달은 별도 설정과 검증이 필요합니다. 비밀값과 백업을 안전하게 보관하세요. [MIT 라이선스](../../LICENSE)를 사용합니다.

## 연락처

| Telegram | WhatsApp | WeChat |
|---|---|---|
| [@nizouge](https://t.me/nizouge) | [WhatsApp으로 연락](https://wa.me/8615820208828) | 위챗 ID: `nizouge` |
| <img src="../contact/telegram-link.png" width="160" alt="Telegram QR 코드"> | <img src="../contact/whatsapp-link.png" width="160" alt="WhatsApp QR 코드"> | <img src="../contact/wechat.png" width="160" alt="WeChat QR 코드"> |
