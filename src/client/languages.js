const locales=['简体中文','English','Español','Français','Deutsch','Português','繁體中文','日本語','한국어']
const labels=`收件箱|Inbox|Bandeja|Réception|Posteingang|Entrada|收件匣|受信箱|받은편지함
我的待办|Assigned to me|Mis tareas|Mes tâches|Meine Aufgaben|Minhas tarefas|我的待辦|自分の担当|내 업무
未分配|Unassigned|Sin asignar|Non attribué|Nicht zugewiesen|Sem responsável|未指派|未割り当て|미배정
稍后跟进|Snoozed|Pospuestas|Reportées|Zurückgestellt|Adiadas|稍後跟進|後で対応|나중에
已解决|Resolved|Resueltas|Résolues|Gelöst|Resolvidas|已解決|解決済み|해결됨
渠道|Channels|Canales|Canaux|Kanäle|Canais|管道|チャネル|채널
在线聊天|Live chat|Chat web|Chat en ligne|Livechat|Chat online|線上聊天|チャット|실시간 채팅
电子邮件|Email|Correo|E-mail|E-Mail|E-mail|電子郵件|メール|이메일
客户|Contacts|Contactos|Contacts|Kontakte|Contatos|客戶|連絡先|고객
统计|Reports|Informes|Rapports|Berichte|Relatórios|統計|レポート|보고서
设置|Settings|Ajustes|Réglages|Einstellungen|Ajustes|設定|設定|설정
搜索会话|Search conversations|Buscar conversaciones|Rechercher|Unterhaltungen suchen|Pesquisar conversas|搜尋對話|会話を検索|대화 검색
待处理|Open|Pendiente|À traiter|Offen|Aberta|待處理|未対応|처리 대기
等客户|Waiting|En espera|En attente|Wartend|Aguardando|等客戶|返信待ち|응답 대기
稍后跟进|Snoozed|Pospuesta|Reportée|Zurückgestellt|Adiada|稍後跟進|後で対応|나중에
已解决|Resolved|Resuelta|Résolue|Gelöst|Resolvida|已解決|解決済み|해결됨
设置跟进|Snooze|Posponer|Reporter|Zurückstellen|Adiar|設定跟進|後で対応|알림 예약
解决|Resolve|Resolver|Résoudre|Lösen|Resolver|解決|解決|해결
重开|Reopen|Reabrir|Rouvrir|Öffnen|Reabrir|重開|再開|재개
客户详情|Contact details|Datos del cliente|Coordonnées|Kontaktdetails|Dados do cliente|客戶詳情|顧客情報|고객 정보
今天|Today|Hoy|Aujourd’hui|Heute|Hoje|今天|今日|오늘
回复|Reply|Responder|Répondre|Antwort|Responder|回覆|返信|답장
内部备注|Note|Nota|Note|Notiz|Nota|內部備註|社内メモ|내부 메모
显示或隐藏译文|Toggle translation|Ver traducción|Traduction|Übersetzung|Tradução|切換譯文|翻訳を切り替え|번역 전환
输入回复…|Write a reply…|Escribe una respuesta…|Votre réponse…|Antwort schreiben…|Escreva uma resposta…|輸入回覆…|返信を入力…|답장 입력…
仅团队成员可见…|Team only…|Solo para el equipo…|Équipe uniquement…|Nur für das Team…|Só para a equipe…|僅團隊可見…|チームのみ…|팀만 볼 수 있음…
发送|Send|Enviar|Envoyer|Senden|Enviar|傳送|送信|보내기
添加备注|Add note|Añadir nota|Ajouter|Hinzufügen|Adicionar|新增備註|メモを追加|메모 추가
发送并解决|Send and resolve|Enviar y resolver|Envoyer et résoudre|Senden und lösen|Enviar e resolver|傳送並解決|送信して解決|보내고 해결
关闭|Close|Cerrar|Fermer|Schließen|Fechar|關閉|閉じる|닫기
筛选会话|Filter|Filtrar|Filtrer|Filtern|Filtrar|篩選對話|絞り込み|필터
新邮件|New email|Nuevo correo|Nouveau message|Neue E-Mail|Novo e-mail|新郵件|新規メール|새 이메일
暂无会话|No conversations|Sin conversaciones|Aucune conversation|Keine Unterhaltungen|Sem conversas|沒有對話|会話なし|대화 없음
快捷回复|Quick replies|Respuestas rápidas|Réponses rapides|Schnellantworten|Respostas rápidas|快速回覆|定型文|빠른 답장
附件|Attach|Adjuntar|Joindre|Anhang|Anexar|附件|添付|첨부
表情|Emoji|Emoji|Emoji|Emoji|Emoji|表情|絵文字|이모지
语言|Language|Idioma|Langue|Sprache|Idioma|語言|言語|언어
位置|Location|Ubicación|Lieu|Ort|Local|位置|所在地|위치
来源|Source|Origen|Source|Quelle|Origem|來源|流入元|출처
负责人|Assignee|Agente|Agent|Bearbeiter|Agente|負責人|担当者|담당자
状态|Status|Estado|État|Status|Estado|狀態|状態|상태
标签|Tags|Etiquetas|Étiquettes|Tags|Etiquetas|標籤|タグ|태그
主题|Subject|Asunto|Objet|Betreff|Assunto|主旨|件名|제목
请选择未来时间|Choose a future time|Elige una hora futura|Choisissez une date future|Spätere Zeit wählen|Escolha uma hora futura|請選擇未來時間|未来の日時を指定|미래 시간 선택
模拟发送|Simulated send|Envío simulado|Envoi simulé|Simulierter Versand|Envio simulado|模擬傳送|送信デモ|모의 전송
访客端预览|Widget preview|Vista del chat|Aperçu du chat|Chatvorschau|Prévia do chat|訪客端預覽|プレビュー|채팅 미리보기`.split('\n').map(s=>s.split('|'))

labels.push(...`登录 Resolva|Sign in|Iniciar sesión|Connexion|Anmelden|Entrar|登入 Resolva|ログイン|로그인
创建账号|Create account|Crear cuenta|Créer un compte|Konto erstellen|Criar conta|建立帳號|アカウント作成|계정 만들기
工作空间|Workspace|Espacio de trabajo|Espace de travail|Arbeitsbereich|Espaço de trabalho|工作空間|ワークスペース|워크스페이스
验证邮箱|Verify email|Verificar correo|Vérifier l’adresse|E-Mail bestätigen|Verificar e-mail|驗證信箱|メール確認|이메일 인증
本地演示，不会创建真实账号或发送邮件。|Local demo. No account or email will be created or sent.|Demo local sin cuentas ni envíos reales.|Démo locale sans compte ni envoi réel.|Lokale Demo ohne Konto oder E-Mail-Versand.|Demo local sem conta ou envio real.|本機示範，不會建立帳號或寄信。|デモのため登録や送信は行いません。|데모로 가입 및 발송이 되지 않습니다.
演示验证码|Demo code|Código de prueba|Code de démo|Democode|Código de teste|示範驗證碼|デモコード|데모 코드
企业名称|Company name|Empresa|Entreprise|Firma|Empresa|企業名稱|会社名|회사명
继续|Continue|Continuar|Continuer|Weiter|Continuar|繼續|次へ|계속
进入工作空间|Open workspace|Abrir espacio|Ouvrir l’espace|Arbeitsbereich öffnen|Abrir espaço|進入工作空間|開始する|시작하기
返回|Back|Volver|Retour|Zurück|Voltar|返回|戻る|뒤로
体验收件箱|Explore inbox|Ver bandeja|Voir la boîte|Posteingang ansehen|Ver caixa de entrada|體驗收件匣|受信箱を試す|받은편지함 체험
全部渠道|All channels|Todos los canales|Tous les canaux|Alle Kanäle|Todos os canais|全部管道|すべてのチャネル|모든 채널
搜索姓名、邮箱或标签|Search name, email or tag|Buscar nombre, correo o etiqueta|Nom, adresse ou étiquette|Name, E-Mail oder Tag|Nome, e-mail ou etiqueta|搜尋姓名、信箱或標籤|名前・メール・タグで検索|이름, 이메일, 태그 검색
会话总数|Total conversations|Conversaciones|Conversations|Unterhaltungen|Conversas|對話總數|会話数|전체 대화
体验账号流程|Account demo|Demo de cuenta|Démo du compte|Kontodemo|Demo da conta|體驗帳戶流程|アカウントのデモ|계정 데모`.split('\n').map(s=>s.split('|')))
