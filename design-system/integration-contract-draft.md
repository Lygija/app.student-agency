# Student Agency App — stage 5: черновик контракта интеграции
Дата проверки: 30.12.2026. Состояние: PROPOSAL, не включено в приложение.
Checkpoint: stage 4, local 3f2e958, HANDOFF d0363e0d. Remote baseline dc55d308.
Никаких подключений, миграций, новых зависимостей, запросов к клиентским данным или изменений production.

## 1. Проверенные источники
Supabase Student Agency: канонический programs (31 строка); active=true у всех.
recruitment_status: recruiting 23, coming_soon 1, paused 4, closed 3.
Пять program_group: work_abroad 17, internship 6, work_and_travel 4, au_pair 3, study_and_work 1.
Вакансии (112) — самостоятельный операционный реестр, не определяет статус программы.
programs.code: 0/31 подходят текущему Slug; 31/31 имеют простой код (буквы, цифры, дефис, подчёркивание);
замена "_" на "-" сохраняет уникальность текущих 31 кодов. Оригинальный code сохранять для серверного поиска.
15 записей suggest_only_on_request=true; не смешивать с универсальными рекомендациями без согласования.
Все числа — агрегаты на момент проверки, не обещание постоянного состава.

## 2. Сопоставление существующего контракта
| Поле Expo / раздел | Источник Supabase | Ограничение / решение |
|---|---|---|
| slug | programs.code | Проекция "_" → "-", проверка уникальности всего набора; канонический code не менять |
| title | programs.name | Проверить ограничение длины, ошибки без исходных значений |
| directionId | programs.program_group | 5 канонических групп; соответствие существующим визуальным направлениям и локализация на утверждение |
| country | program_countries → countries | 30/31 имеют ровно одну первичную страну, 2 многострановые; не терять дополнительные страны |
| flag | countries.code | Правило представления кода и флага на утверждение; неизвестное не подменять |
| summary | programs.description_short / подтверждённые program_sections | 26/31 без короткого описания; не дописывать факты генерацией |
| term | reviewed program_requirements/sections | Нет универсальной колонки срока, проверить единицы и вид требования; отсутствие — неизвестно |
| ageMin/ageMax | program_requirements, age, approved | У 28/31 есть хотя бы одна одобренная возрастная запись; это не доказывает наличие обоих числовых пределов |
| englishMin | program_requirements, english_level, approved | 17/31 имеют запись; нельзя автоматически считать остальные "none" |
| student | student_status, student_or_graduate и смежные правила | 11/31 имеют approved student_status; очная/заочная/выпускник не сводятся без потерь к fulltime/any |
| periods | program_requirements/sections | Нет общего поля периода; отсутствие не равно "any" |
| recruitment | programs.recruitment_status, is_active | recruiting → open, coming_soon → soon; paused и closed нельзя незаметно объединять; waitlist не наблюдался |
| steps | program_application_steps | 159 записей confirmed, сортировать step_number; лимиты UI и свёртывание утверждаются |
| popular | programs.priority / отдельная редакционная настройка | Не объявлять популярностью без согласованного правила |
| FAQ | faq_entries / faq_programs | 371 verified + ready + !needs_review; 29 pending_review. Публикация дополнительно требует проверки срока, scope, прав, PII и цен. 21 faq_categories; assignments пока 0, не трактовать topic как новое утверждённое назначение |
| анкета / подбор | qualification_fields, program_qualification_fields, qualification_flows, program_requirements | 19 полей, 4 flows, 151 связей; не копировать ограниченный демо-подбор как финальное решение |
| кабинет / идентичность | clients, client_identities, qualification_sessions | Существуют, закрытые для обычных ролей; не считать email с клиента доказательством личности, CRM/аккаунт требуют согласованного контракта |

Текущий ProgramSchema требует непустые summary/term, числовые ageMin/ageMax,
englishMin, student, periods. Прямой маппинг выдуманными defaults приведёт
к ложному "Подходит" и неверной отправке заявок. Предложение: сначала чтение каталога
с отдельным явно неизвестным состоянием требований; затем согласовать UI и canonical fit.
Текущая domain/fit.ts остаётся только демонстрацией. Нельзя считать отсутствие
вакансии закрытием программы или неизвестное требование отсутствием требования.
Цены не включать, реальные контакты и политику не публиковать без утверждения.

## 3. Безопасность доступа (read-only проверка)
В public 133 таблицы (обычные/partitioned), 98 без RLS. Автоматический list_tables
предупреждает о публичной доступности, однако SQL-проверка effective table/column grants
для SELECT/INSERT/UPDATE/DELETE показала 0 из 98 с соответствующими правами anon
и 0 из 98 с правами authenticated. Для programs, FAQ, стран, требований, шагов,
вакансий, clients, client_identities, qualification_sessions, openline_transcripts,
client_chat_log отдельно проверены anon SELECT/INSERT/UPDATE/DELETE=false,
authenticated SELECT=false. Не утверждаем полную безопасность: RPC, views,
другие схемы, настройки Data API и маршруты других сервисов отдельно не проверены.
Не открывать текущие таблицы и не включать RLS массово: можно нарушить рабочие сервисы.
Согласовать существующий защищённый серверный слой / минимальную read-only
публичную проекцию, ограниченную полями, без service_role/секретов в клиенте.
Проекция для каталога и FAQ только по утверждённому whitelist; без raw transcript,
qualification sessions, внутренних заметок, цен, source_ref и credential.
Документация: https://supabase.com/docs/guides/api/securing-your-api

## 4. Консультант — существующий n8n
Workflow StzQOMoEbsHb4IFq active=true, activeVersionId 70644792-f500-4ca1-ba44-e3059f2d3048.
Существующий вход "Веб-чат (сайт)" Chat Trigger, public=true,
responseMode=lastNode; MCP описывает вход chatInput. Граф:
Веб-чат → AI-First Runtime → AI-First: Telegram? (false) →
AI-First: Website? (true) → Ответ клиенту.
Runtime yaV4VXkGPAbZ9w7b active=true существует отдельно; новый агент не нужен.
Верифицированы только метаданные активной версии. Точное HTTP body/response,
CORS, auth/session ownership, лимиты, timeout, история, отсутствие побочных эффектов
и E2E ответ не проверены. Не считать MCP direct execution форматом публичного HTTP.
Внешний чат из мобильного клиента потребует явного контракта входа/выхода,
канонической изоляции сессий, проверки авторизации (не доверять email из Session),
ограничений на частоту и длину и PII-free логов. Не дублировать Runtime, не менять
Telegram/Bitrix маршруты, не запускать production POST/тестовый диалог без согласования.
VitaService.send уже существует; текущий Session={email} и VitaReply={text}
недостаточны для подтверждённой серверной идентичности. Мок не является авторизацией.

## 5. Локальный offline spike
src/data/integration/catalogBoundary.ts — кандидат строгой проекции только code,
name, recruitment_status, is_active, suggest_only_on_request. Это НЕ HTTP-адаптер
и НЕ новый публичный API; в приложении не импортируется, dataSource остаётся mock.
Синтетические тесты проверяют нормализацию, уникальность, все 4 canonical статуса,
inactive, request-only, fail-closed на неизвестном статусе, лишние поля/неверные входы,
пустой ответ без демо-подстановки. enrollmentOpen означает лишь открытый набор,
не пригодность человека и не разрешение на реальную запись.
Реальные строки не выгружались. Полная проверка npm run verify: 16 suites / 265 PASS.
Stage 4 визуальный checkpoint остаётся неизменным.

## 6. Следующие разрешённые этапы (проект решения)
1. Owner review: соответствие групп, paused, request-only, неизвестных требований,
   политика контента/FAQ, выбор существующего серверного слоя. Никакого изменения БД.
2. Изолированная read-only staging-проекция: отдельно подтвердить права и политику,
   отсутствие чувствительных полей, корректность всех 31 кодов, status parity, empty/error/retry.
   Адаптер за ProgramRepository / withValidation только после утверждения.
3. Подключить каталог в отдельном staging-профиле; mock в демо, никогда молча
   не заменять ошибку live источника вымышленными данными. Проверить multi-country,
   неизвестные правила, поиск и offline. При ошибке — отключить новый профиль.
4. Отдельно согласовать безопасный синтетический E2E чата: собрать фактический HTTP
   contract, две изолированные test sessions, malformed/timeout/rate limit, отсутствие
   CRM/Telegram операций. Затем адаптер VitaService в staging; при сбое откат флага.
5. Auth и кабинет после подтверждения identity/ownership, защита от cross-account/IDOR;
   заявки, consent, idempotency, CRM и отмена — отдельный этап и согласование владельца.
6. GitHub: ранее create branch 403, не повторять до восстановления разрешённого доступа.
   Подготовленный cumulative patch — один раз на baseline dc55d308; не накладывать
   на него stage1–4 повторно. Только review branch/Draft PR, не main/production.

Acceptance: no network in demo; live mode only in isolated approved staging;
no hidden fallback; no secrets/PII; actual catalog counts not hardcoded;
all status/slug contract tests and prior UI tests pass.
