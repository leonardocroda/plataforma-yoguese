# area-aluno-calendario-unico screens

**Verifier**: self-verified (degraded - no independent sub-agent available; the sub-agent dispatch hit the free-usage limit observed in this session)
**Round**: 1

| Screen | Compared with | Verdict | Finding |
| --- | --- | --- | --- |
| `captures/aula-nao-encontrada-mobile.running.png` | approved spec + design + mockup.html | matches | |
| `captures/calendario-dia-mobile.running.png` | approved spec + design + mockup.html | matches | |
| `captures/calendario-erro-mobile.running.png` | approved spec + design + mockup.html | matches | |
| `captures/calendario-mes-desktop.running.png` | approved spec + design + mockup.html | matches | |
| `captures/calendario-semana-desktop.running.png` | approved spec + design + mockup.html | matches | |
| `captures/dialogo-agendar-mobile.running.png` | approved spec + design + mockup.html | matches | |
| `captures/login-desktop.running.png` | approved spec + design + mockup.html | matches | |
| `captures/pagina-unica-desktop.running.png` | approved spec + design + mockup.html | matches | |
| `captures/painel-agendar-desktop.running.png` | approved spec + design + mockup.html | matches | |
| `captures/painel-aula-propria-mobile.running.png` | approved spec + design + mockup.html | matches | |
| `captures/painel-aviso-registrado-desktop.running.png` | approved spec + design + mockup.html | matches | |
| `captures/painel-bloqueada-desktop.running.png` | approved spec + design + mockup.html | matches | |
| `captures/perfil-mobile.running.png` | approved spec + design + mockup.html | matches | |

**Pictures**: self-verified visual inspection of all 13 running captures at approved widths (390px mobile / 1280px desktop); captures are full-page and the walk asserted their rendered width.

### `captures/aula-nao-encontrada-mobile.running.png`

Mobile student shell, compact credits summary and the `Aula não encontrada` state with `Voltar`; the overview stays reachable and no panel action is offered.

### `captures/calendario-dia-mobile.running.png`

Mobile `Meu calendário` page with compact credits summary, Hoje, Dia/Semana/Mês tabs, weekday selector and white day cards with per-type labels, status chips only on own active bookings, ducks and no inline controls.

### `captures/calendario-erro-mobile.running.png`

Compact credits summary stays visible while the calendar area shows the error state with `Não foi possível carregar o calendário` and `Tentar de novo`.

### `captures/calendario-mes-desktop.running.png`

Desktop student shell (brand sidebar + avatar) with compact credits summary, calendar controls with Mês active and the month grid of weekday headers and day cells with white cards, own-day indicators and counts.

### `captures/calendario-semana-desktop.running.png`

Desktop student shell with compact credits summary, calendar controls with Semana active and the seven day columns of white cards, per-type labels and own-class indicators.

### `captures/dialogo-agendar-mobile.running.png`

Mobile confirmation dialog `Agendar aula` with the exact text `Você usará 1 crédito para agendar esta aula. Deseja confirmar?` and the buttons `Voltar` / `Confirmar agendamento`.

### `captures/login-desktop.running.png`

Desktop login screen with the Yogue-se brand, e-mail and password fields and the `Entrar` button.

### `captures/pagina-unica-desktop.running.png`

Desktop `/aluno` single page: brand sidebar with `SUA ÁREA` (`Meu calendário` active, `Meu perfil`), footer avatar + name + `Sair`, compact credits summary above the complete calendar (default Semana view with controls and white cards), with no Home content and no bottom bar.

### `captures/painel-agendar-desktop.running.png`

Desktop Dia overview on the left and the occurrence panel in the right column for a free makeup class, with modality/date/status, duck availability, `SUA RESERVA`/class informational content and the `Agendar` button.

### `captures/painel-aula-propria-mobile.running.png`

Mobile occurrence panel occupying the page with `Voltar`, `Segunda, 06h`, `Fixa`, the `Agendada` chip only on the own active booking, ducks, `SUA RESERVA` and `Avisar que não vou`; no participants list.

### `captures/painel-aviso-registrado-desktop.running.png`

Desktop Dia overview + right panel for an own class with a registered notice: the disabled `Aviso registrado` button and the exact registered-notice message, with no duplicate action.

### `captures/painel-bloqueada-desktop.running.png`

Desktop Dia overview + right panel for a studio-blocked session: `Bloqueada` chip, informational content `Esta turma está bloqueada pelo estúdio nesta data.` and no action controls.

### `captures/perfil-mobile.running.png`

Mobile `Meu perfil` page inside the two-destination student shell with the student's own profile data.
