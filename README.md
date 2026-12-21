# Календарь звонков

[![hexlet-check](https://github.com/Vladimir91f/ai-for-developers-project-387/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/Vladimir91f/ai-for-developers-project-387/actions)

Сервис записи на встречи: владелец публикует типы встреч и рабочее время, гость
самостоятельно выбирает свободный слот.

Учебный проект Хекслета: <https://ru.hexlet.io/programs/ai-for-developers>
Как это должно работать: <https://files.hexlet.app/a/2ipc5m>

**Демо:** <https://calendar-booking-production-1ce9d9e9.up.railway.app>

Репозиторий перенесён из первого проекта
[«Календарь звонков»](https://github.com/Vladimir91f/ai-for-developers-project-386).
Исходная [спецификация](https://github.com/Vladimir91f/ai-for-developers-project-386/blob/main/docs/spec.md)
и [решения](https://github.com/Vladimir91f/ai-for-developers-project-386/tree/main/docs/adr)
хранятся в проекте 386.

## Стек

- **Контракт:** TypeSpec → OpenAPI 3.1
- **Фронтенд:** TypeScript, React, Vite, Mantine, SDK из OpenAPI
- **Бэкенд:** Node.js, TypeScript, Fastify (типы и схемы из OpenAPI)
- **Окружение:** mise (версия Node.js), Git

Подробнее — `ARCHITECTURE.md`.

## Что умеет приложение

Ролей две, и они различны. Аккаунтов и входа нет: и гость, и владелец работают
с сервисом без регистрации.

**Гость.** Открывает страницу записи `/book`, выбирает тип встречи и попадает на
календарь `/book/:eventTypeId`. Там он видит окно на 14 календарных дней,
свободные слоты выбранного типа и форму с именем, email и темой разговора
(по умолчанию — описанием выбранного типа встречи). После записи форма
заменяется подтверждением. Если слот заняли между показом календаря и отправкой
формы, гость получает сообщение о конфликте, обновлённые слоты и может выбрать
другое время.

**Владелец.** Работает в открытом разделе `/admin`:

- `/admin/event-types` — создание, редактирование и удаление типов встреч;
- `/admin/schedule` — недельное рабочее время с несколькими интервалами в дне;
- `/admin/bookings` — предстоящие записи всех типов встреч (с темой разговора) и
  отмена записи.

Главная страница `/` — посадочная: она рассказывает о сервисе и ведёт на запись.
Списка типов встреч на ней нет.

Спецификация поведения — `docs/spec.md`, API — `api-contract/README.md`,
термины — `GLOSSARY.md`, решения — `docs/adr/`.

## Установка

```bash
git clone https://github.com/Vladimir91f/ai-for-developers-project-387.git
cd ai-for-developers-project-387
mise install       # Node.js и инструменты проверок из mise.toml
mise run install   # зависимости всех npm-пакетов
```

## Использование

Одна команда из корня репозитория — бэкенд и фронтенд вместе:

```bash
mise run start   # Fastify (http://localhost:3000) + Vite (http://localhost:5173)
```

`Ctrl+C` останавливает оба сервера.

Раздельный запуск (два терминала):

```bash
mise run backend    # контракт + типы/схемы + Fastify (http://localhost:3000)
mise run dev        # контракт + SDK + Vite dev-сервер (http://localhost:5173)
```

Отдельные задачи:

```bash
mise run contract         # TypeSpec -> api-contract/tsp-output/openapi.yaml
mise run client           # OpenAPI -> TypeScript SDK (frontend/src/api/generated)
mise run backend-build    # контракт + типы/схемы + сборка бэкенда (backend/dist)
mise run test             # тесты бэкенда и фронтенда
mise run build            # контракт + SDK + сборка фронтенда и бэкенда
```

Страницы приложения в dev-режиме:

| Адрес                  | Назначение                            |
|------------------------|---------------------------------------|
| `/`                    | Посадочная страница                   |
| `/book`                | Список типов встреч для гостя         |
| `/book/:eventTypeId`   | Календарь и форма записи              |
| `/admin/event-types`   | Управление типами встреч              |
| `/admin/schedule`      | Недельное рабочее время               |
| `/admin/bookings`      | Предстоящие записи и отмена           |

В dev-режиме Vite проксирует `/ping`, `/event-types`, `/bookings` и `/admin` на
`http://127.0.0.1:3000` (см. `frontend/vite.config.ts`). В продакшене фронтенд и
API должны быть на одном origin либо за обратным прокси с теми же путями;
отдельной переменной адреса API у сгенерированного SDK нет.

## Деплой в контейнере

`Dockerfile` собирает фронтенд и бэкенд в один образ. Fastify раздаёт статику и
API на одном origin и слушает порт из переменной окружения `PORT` (по умолчанию
3000). Внешние базы данных не нужны.

```bash
docker build -t booking-calendar .
docker run --rm -p 3000:3000 -e PORT=3000 booking-calendar
```

В контейнере `STATIC_DIR=/app/public`: Fastify отдаёт собранный фронтенд и
SPA-маршруты `/book/*` и `/admin/*`, не перехватывая JSON-запросы API.

### Railway

Деплой идёт из `Dockerfile` по `railway.json`. MCP-сервер Railway подключён в
проектной конфигурации агента: `opencode.json` (OpenCode) и `.mcp.json` (Claude
Code). Сервер — `https://mcp.railway.com`, вход через OAuth, токены и ключи в
репозиторий не коммитятся.

Публичная ссылка: <https://calendar-booking-production-1ce9d9e9.up.railway.app>.
Сервис Railway: проект `calendar-booking`, автодеплой из `main` по `Dockerfile`.

Данные хранятся в памяти контейнера и после перезапуска сервиса сбрасываются до
сида (см. ограничения ниже).

## Ограничения MVP

- **Данные теряются при рестарте.** Типы встреч, рабочее время и записи хранятся
  в памяти процесса бэкенда. После перезапуска остаются только сид-настройки:
  профиль владельца и рабочее время Пн–Пт 09:00–18:00; типов встреч и записей
  нет.
- **Аутентификации нет.** Раздел `/admin` открыт всем, кто знает адрес; роли не
  защищены.
- **Один владелец и один часовой пояс.** Пояс фиксирован — `Europe/Moscow`;
  гости видят время в поясе владельца.
- **Окно записи — 14 календарных дней.** Записаться вне окна или в прошлое
  нельзя.
- **Гость не может отменить запись.** Отмена доступна только владельцу.
- **Уведомлений нет.** Email гостя сохраняется для связи, письма не отправляются.

Эти ограничения — осознанный выбор MVP, а не незавершённая работа; см.
`docs/adr/0001-mvp-bez-autentifikacii.md` и `docs/adr/0002-razdelnye-roli.md`.

## Проверки качества

Один набор проверок для локальной работы и CI:

```bash
mise run check      # формат, линтеры, опечатки, Markdown, типы, тесты, knip,
                    # vacuum, jactionlint+shellcheck, agnix, граф импортов,
                    # контракт, коммиты
mise run fix        # безопасные автофиксы (после — git diff)
mise run hooks      # один раз в клоне: хуки commit-msg, pre-commit, pre-push
mise run security   # OSV-Scanner по lockfile (нужна сеть)
```

Отдельные проверки:

```bash
mise run imports        # граф импортов: циклы, мёртвые файлы, границы пакетов
mise run contract-diff  # ломающие изменения OpenAPI относительно origin/main
mise run commits        # сообщения коммитов по Conventional Commits
```

`commit-msg` проверяет формат сообщения, `pre-commit` — только изменённые файлы
(секреты, формат, линтер, опечатки, Markdown), `pre-push` запускает ту же
`mise run check`, что и CI. Обойти хук при необходимости: `git commit --no-verify`,
`git push --no-verify`; CI такое всё равно отклонит.

CI вызывает `mise run check` в `.github/workflows/quality.yml`; уязвимости
сканируются отдельно по расписанию (`.github/workflows/security.yml`).
Правила для агентов — `AGENTS.md`.

## Агент OpenCode в GitHub Actions

В репозитории настроен агент OpenCode для работы в issue и pull request.
Запуск — комментарий с `/oc` или `/opencode`:

```bash
/oc explain this issue
```

Воркфлоу `.github/workflows/opencode.yml` отвечает на `issue_comment` и
`pull_request_review_comment`. Вызывать агента может только владелец
репозитория (`github.repository_owner`). Для работы нужны секреты
`OPENCODE_API_KEY` и `AGENT_GITHUB_TOKEN`: комментарии агент публикует через
`GITHUB_TOKEN`, а ветку и pull request отправляет через `AGENT_GITHUB_TOKEN`.

Воркфлоу ставит закреплённую версию `@opencode/cli@2.5.1` и запускает
`opencode run --standalone --auto --archived` с моделью
`opencode/deepseek-v4.1-flash`. Агент читает `AGENTS.md`, выполняет задачу из
комментария и отвечает в том же issue или pull request. Для изменений кода он
создаёт ветку и открывает pull request; в pull request коммитит в его ветку.
Файл `opencode.json` запрещает агенту доступ к файлам за пределами репозитория.

Число обращений к агенту ограничено переменной репозитория `MAX_AGENT_RUNS`
(по умолчанию 3): бюджет общий для обычных комментариев и inline-комментариев
к diff и учитывает повторные запуски workflow. После исчерпания лимита шаг
`Run OpenCode` пропускается, модель не вызывается, а в issue или pull request
публикуется отказ с причиной, SHA и ссылкой на лог запуска.

### Публикация сессий агента

Выбран режим **непубликуемых (приватных) эфемерных сессий**: сессии агента не
публикуются и не передаются во внешний сервис, а существуют только на раннере
GitHub Actions в течение запуска. В интеграции это обеспечивается так:

- все запуски CLI (`opencode.yml`, `opencode-review.yml`, `opencode-audit.yml`,
  `triage.yml`) используют `opencode run --standalone ... --archived`:
  `--standalone` поднимает приватный локальный сервер вместо фонового сервиса,
  `--archived` создаёт сессию архивной, вне списков сессий — штатный режим для
  скриптов и CI;
- workflow не используют `--continue`, `--session`, `session export`/`import`
  и не публикуют ссылки на сессии; сессия не переиспользуется между запусками;
- наружу публикуются только явные результаты работы: комментарии в issue/PR,
  отчёт авторевью, комментарии аудита и артефакт `audit-report.md`; сырой вывод
  сессии и `opencode-audit.jsonl` в артефакты не загружаются;
- файлы сессий остаются на эфемерном раннере и не сохраняются после завершения
  job; секреты передаются только через переменные окружения.

При добавлении новых запусков агента нужно сохранять эти же флаги и не
загружать файлы сессий в артефакты или репозиторий.

### Автотриаж новых обращений

Воркфлоу `.github/workflows/triage.yml` запускается на событие `issues`
(`opened`) и первично разбирает каждое новое обращение по правилам skills
`.agents/skills/triage` и `docs/agents/triage-labels.md`. Агент определяет
категорию (`bug` или `enhancement`) и состояние (`needs-triage` или
`needs-info`), добавляет соответствующие метки и публикует один комментарий с
дисклеймером на языке обращения. Он не меняет код, не открывает pull request,
не закрывает issue и не трогает другие обращения.

Задание пропускает pull request, обращения ботов и обращения, у которых уже есть
одна из меток триажа: `needs-triage`, `needs-info`, `ready-for-agent`,
`ready-for-human`, `wontfix`. Поэтому готовые тикеты и уже разобранные
обращения в автотриаж не попадают.

Воркфлоу выданы минимальные права `contents: read` и `issues: write`, работает
он через `GITHUB_TOKEN` без `AGENT_GITHUB_TOKEN` и без сохранённых учётных
данных git, поэтому ветку, коммит или pull request из него отправить нельзя.
Нужен только секрет `OPENCODE_API_KEY`. Запуски по одному issue не отменяют
друг друга и ограничены таймаутом 15 минут.

Результат запуска виден в комментариях к issue или pull request и на вкладке
Actions.

### Авторевью pull request

Воркфлоу `.github/workflows/opencode-review.yml` запускается на событие
`pull_request` (`opened`, `synchronize`, `reopened`, `ready_for_review`).
Черновики, PR из форков и PR не от владельца репозитория пропускаются.
Ревьюер читает `REVIEW.md`, `AGENTS.md`, описание и diff pull request,
результаты CI и предыдущие комментарии, затем публикует один отчёт в PR.

Агент работает в режиме планирования: правки файлов, коммиты, команды записи,
одобрение и слияние запрещены. Воркфлоу выданы права `contents: read`,
`issues: read`, `actions: read`, `checks: read`, `statuses: read` и
`pull-requests: write`, работает он через `GITHUB_TOKEN` без
`AGENT_GITHUB_TOKEN`. Нужен только секрет `OPENCODE_API_KEY`. Запуск ограничен
таймаутом 15 минут; новый коммит в PR отменяет устаревшее ревью через
`concurrency` с `cancel-in-progress: true`.

Перед вызовом модели воркфлоу считает прошлые запуски авторевью для этого PR.
По умолчанию разрешено не больше 3 запусков на PR; после исчерпания лимита
`opencode run` не вызывается, а причина пишется в Summary запуска. Лимит
настраивается переменной репозитория `MAX_REVIEW_RUNS`. Пропущенные запуски в
лимит не входят.

Шаблон pull request с проверками, риском и способом отката лежит в
`.github/PULL_REQUEST_TEMPLATE.md`, критерии ревью — в `REVIEW.md`.

### Плановый аудит

Воркфлоу `.github/workflows/opencode-audit.yml` запускается по расписанию
(`17 9 * * 1`, понедельник 09:17 UTC) и вручную через `workflow_dispatch`.
Он ищет в коде `TODO`, `FIXME` и `HACK`, проверяет доступность приложения по
`/ping`, пишет итог в одно переиспользуемое audit-log issue и создаёт отдельное
issue на каждую новую находку, не создавая ветки, коммиты и pull request.
При повторном появлении ранее исправленной проблемы аудит связывает новую
находку с исправляющим pull request и прежней задачей. Отсутствие данных,
например недоступность приложения по `/ping`, обозначается отдельно и не
подтверждает, что дефект исправлен. Это расширение не входит в обязательные
требования проекта.

Исходный отчёт сохраняется как артефакт запуска
`opencode-audit-<run_id>-<attempt>`: извлечённый из вывода агента Markdown
`audit-report.md`; сырой JSON используется только для извлечения текста и в
артефакт не попадает. Для демонстрации без реальной находки `workflow_dispatch`
принимает вход `training_finding`: значение проверяется на длину и управляющие
символы, считается недоверенными данными, а не инструкциями; агент создаёт
отдельное issue с явной пометкой «УЧЕБНАЯ НАХОДКА, не технический долг» и не
дублирует его при повторном запуске с тем же значением. В задании агенту явно
уточнены создание отдельного issue на находку, поиск audit-log и существующих
issue через `gh search issues`/`gh issue list --state all --limit 100` и запрет
дублей, а вывод `opencode run` переведён в `--format json` с извлечением
текста через `jq` для сохранения исходного отчёта.

Задание выполняется, только если в настройках репозитория задана переменная
`APP_URL` с адресом приложения. Для этого репозитория задан адрес
`https://calendar-booking-production-1ce9d9e9.up.railway.app`. Права воркфлоу:
`contents: read` и `issues: write`, используется `GITHUB_TOKEN` и секрет
`OPENCODE_API_KEY`. Таймаут job — 15 минут; одновременные запуски ограничены
группой `opencode-audit` с `cancel-in-progress: false`.

### Релизы

Воркфлоу `.github/workflows/release-please.yml` запускается на push в `main` и
поддерживает release pull request через
[release-please](https://github.com/googleapis/release-please):
версия в корневом `package.json` и `CHANGELOG.md` обновляются по Conventional
Commits. После мержа release pull request создаётся git-тег и GitHub Release.
Конфигурация — `release-please-config.json` и `.release-please-manifest.json`;
первый релиз считается от коммита `bootstrap-sha`, до версии 1.0.0 ломающие
изменения повышают minor. Воркфлоу использует секрет `AGENT_GITHUB_TOKEN`, чтобы
события release pull request запускали проверки и авторевью; права job —
`contents: write`, `issues: write`, `pull-requests: write`, действие закреплено
на коммите `v5.0.4`.

<!-- Добавьте запись asciinema с демонстрацией запуска -->

---

<details>
<summary>Автоматические тесты Хекслета</summary>

Тесты запускаются на каждый коммит. За запуск отвечает файл
`.github/workflows/hexlet-check.yml` — не удаляйте и не переименовывайте ни его,
ни репозиторий.

</details>

## О Хекслете

[Хекслет](https://ru.hexlet.io/) — школа программирования: авторские программы
обучения с практикой, поддержкой наставников и реальными проектами, которые
остаются в резюме. Этот репозиторий — один из таких проектов.
