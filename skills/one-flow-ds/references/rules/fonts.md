<!-- СГЕНЕРИРОВАНО из references/rules.json (scripts/build-rules.mjs). Руками не править: текст — дословно с досок Figma, выгрузка 2026-12-02. -->

> Доска «fonts», страница `fonts`, узел `247:881`. Если правило расходится с компонентом — действует `components/*.md` (раздел «Расхождения в Figma») и `decisions.md`.

# web

Onest · web, desktop from 1024 px. Text styles web/display … web/caption-2 follow brandbook 4.2; the -medium and -semibold styles are the same size with more weight for controls.

- **display** — 72 / 76 · ExtraBold · −3 % · Every process, one flow
- **large-title** — 48 / 56 · Bold · −2.5 % · People overview
- **title-1** — 36 / 44 · Bold · −2 % · Quarterly performance review
- **title-2** — 28 / 36 · Bold · −1.5 % · Leave requests waiting for you
- **title-3** — 22 / 28 · SemiBold · −1 % · Product sync, 10:00–10:30
- **headline** — 18 / 26 · SemiBold · Onboarding plan for 3 new hires
- **body** — 16 / 24 · Regular · Aziza approved your leave for 10–14 November. Your tasks were reassigned to Bekzod.
- **callout** — 16 / 24 · Regular · Sign in with your work email to see your first-week tasks.
- **subheadline** — 14 / 20 · Regular · Last edited by Timur Yusupov, 2 minutes ago
- **footnote** — 14 / 20 · Regular · Synced with People at 09:41
- **caption-1** — 12 / 16 · Medium · +1 % · Due today · 3 comments
- **caption-2** — 12 / 16 · Medium · +2 % · OF-02847 · PEOPLE OPS
- **body-medium** — 16 / 24 · Medium · Dilnoza Karimova
- **body-semibold** — 16 / 24 · SemiBold · Send request
- **subheadline-medium** — 14 / 20 · Medium · Department
- **subheadline-semibold** — 14 / 20 · SemiBold · Approve
- **caption-1-semibold** — 12 / 16 · SemiBold · +1 % · Border radius
- **overline** — 12 / 16 · Medium · +8 % · Ready-made filters

# web-m

Onest · web, mobile below 640 px. Titles get smaller, text styles stay the same; between 640 and 1024 px titles are interpolated.

- **display** — 44 / 48 · ExtraBold · −3 % · Every process, one flow
- **large-title** — 34 / 40 · Bold · −2.5 % · People overview
- **title-1** — 28 / 34 · Bold · −2 % · Quarterly performance review
- **title-2** — 24 / 30 · Bold · −1.5 % · Leave requests waiting for you
- **title-3** — 20 / 26 · SemiBold · −1 % · Product sync, 10:00–10:30
- **headline** — 18 / 24 · SemiBold · Onboarding plan for 3 new hires
- **body** — 16 / 24 · Regular · Aziza approved your leave for 10–14 November. Your tasks were reassigned to Bekzod.
- **callout** — 16 / 24 · Regular · Sign in with your work email to see your first-week tasks.
- **subheadline** — 14 / 20 · Regular · Last edited by Timur Yusupov, 2 minutes ago
- **footnote** — 14 / 20 · Regular · Synced with People at 09:41
- **caption-1** — 12 / 16 · Medium · +1 % · Due today · 3 comments
- **caption-2** — 12 / 16 · Medium · +2 % · OF-02847 · PEOPLE OPS

# app

Onest · app, iOS and Android. Points on iOS, sp on Android at the default text size; everything scales with Dynamic Type and Android font scale.

- **large-title** — 34 / 40 · Bold · −2 % · Hi, Dilnoza
- **title-1** — 28 / 34 · Bold · −1.5 % · My tasks
- **title-2** — 22 / 28 · Bold · −1 % · Product sync
- **title-3** — 20 / 26 · SemiBold · −0.5 % · Approvals
- **headline** — 18 / 24 · SemiBold · Approve October payroll
- **body** — 16 / 22 · Regular · Your accounts are ready. Your first-week tasks are in Tasks.
- **callout** — 16 / 22 · Regular · Meet starts in 12 minutes
- **subheadline** — 14 / 20 · Regular · Aziza N. · Leave · 5 days
- **footnote** — 14 / 20 · Regular · Last synced 2 minutes ago
- **caption-1** — 12 / 16 · Medium · +1 % · Due today
- **caption-2** — 12 / 16 · Medium · +2 % · OF-02847

# mono

JetBrains Mono · everything people compare: IDs, time, sums, codes and figures that must line up.

- **title-2** — 28 / 36 · Bold · `13:45 · 36°`
- **title-3** — 22 / 28 · Bold · `21 min · 4827`
- **body** — 16 / 24 · Regular · `OF-02847 · 08:52 · 92.4% · 2026-10-25`
- **body-medium** — 16 / 24 · Medium · `OF-02847 · 08:52 · 92.4% · 2026-10-25`
- **subheadline** — 14 / 20 · Regular · `OF-02847 · 08:52 · 92.4% · 2026-10-25`
- **subheadline-medium** — 14 / 20 · Medium · `OF-02847 · 08:52 · 92.4% · 2026-10-25`
- **caption-1** — 12 / 16 · Regular · `OF-02847 · 08:52 · 92.4% · 2026-10-25`
- **caption-1-medium** — 12 / 16 · Medium · `OF-02847 · 08:52 · 92.4% · 2026-10-25`
- **caption-2** — 12 / 16 · Medium · `OF-02847 · 16`

# rules

- **Floors** — Paragraph text is never below 16 px (body). caption-2 is for labels and IDs only, never sentences. In the app nothing goes below 11.
- **Weights** — Titles 600–800, text 400, button labels 600. Field label — subheadline-medium, field value — body. Chips, tabs and table headers — subheadline-medium. Status pill and counter — caption-1.
- **Overline** — Group titles and kickers — web/overline: JetBrains Mono 12/16, capitals, +8 %.
- **Figures** — Time, IDs, sums and figures in tables that are compared — mono styles, so the digits line up.
- **Tracking** — Comes with the style: from −3 % on display to +2 % on caption-2. Never set by eye.
- **Static weights** — The brandbook weights 650 (title-2) and 750 (display) do not exist as static styles of Onest: here they are Bold and ExtraBold.
- **Languages** — Russian runs about 20 % longer than English — leave room in buttons and titles. Uzbek Latin uses ʻ (U+02BB) in Oʻ and Gʻ.
