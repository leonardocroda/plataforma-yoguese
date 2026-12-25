# area-aluno-repaginacao screens

**Verifier**: self-verified (degraded - no sub-agent; independent sub-agent unavailable due gateway limit)
**Round**: 1

| Screen | Compared with | Verdict | Finding |
| --- | --- | --- | --- |
| `captures/home-mobile.running.png` | approved spec + design + mockup.html | matches | |
| `captures/home-desktop.running.png` | approved spec + design + mockup.html | matches | |
| `captures/menu-avatar-mobile.running.png` | approved spec + design + mockup.html | matches | |
| `captures/creditos-mobile.running.png` | approved spec + design + mockup.html | matches | |
| `captures/perfil-mobile.running.png` | approved spec + design + mockup.html | matches | |
| `captures/agendar-aula-mobile.running.png` | approved spec + design + mockup.html | matches | |
| `captures/calendario-dia-mobile.running.png` | approved spec + design + mockup.html | matches | |
| `captures/calendario-dia-desktop.running.png` | approved spec + design + mockup.html | matches | |
| `captures/calendario-semana-mobile.running.png` | approved spec + design + mockup.html | matches | |
| `captures/calendario-semana-desktop.running.png` | approved spec + design + mockup.html | matches | |
| `captures/calendario-mes-mobile.running.png` | approved spec + design + mockup.html | matches | |
| `captures/calendario-mes-desktop.running.png` | approved spec + design + mockup.html | matches | |
| `captures/calendario-erro-mobile.running.png` | approved spec + design + mockup.html | matches | |

**Pictures**: self-verified visual inspection of all 13 running captures at approved widths (390px mobile / 1280px desktop); captures are full-page and the walk asserted their rendered width.

### `captures/home-mobile.running.png`

Compact header with the Yogue-se wordmark and avatar, bottom bar with `Home`, `Meu calendário`, `Meus créditos` and `Meu perfil`; `Home` is active. The greeting, credit summary and `Agendar` affordance use brand typography and brand buttons, with fixed classes and the conditional `Aulas extras agendadas` section. Content stays inside the 390px column and the last control clears the bottom bar.

### `captures/home-desktop.running.png`

Desktop sidebar shows the logo, the four student destinations and the footer account block with avatar, student name and `Sair`; no `Mais`. The Home card composition and `Aulas extras agendadas` remain constrained to the content column with the shared brand shell.

### `captures/menu-avatar-mobile.running.png`

The native account dialog is open over the compact shell, showing the student's name and `Sair` only; navigation is not inside the dialog and there is no `Mais` destination. The dialog/backdrop matches the shared dialog pattern and the avatar is the trigger.

### `captures/creditos-mobile.running.png`

`Meus créditos` keeps the admin-style light panel, `Disponível` count and expiry hint, then credit rows with source, generation/expiry dates, used occurrence and transaction history. Canceled and returned-credit states remain readable without any admin/public copy leak.

### `captures/perfil-mobile.running.png`

`Meu perfil` is read-only with `Seus dados` and `Aulas fixas ativas` in the light panel pattern. Fields use the expected fallbacks, fixed rows show ducks/status and there are no inputs or editing controls.

### `captures/agendar-aula-mobile.running.png`

`Agendar aula` groups eligible options by date with time, modality and aggregate availability. Each option uses the `Agendar` label, the shared confirmation contract is present in the page actions and `Voltar para a Home` is reachable. The tall full-page capture remains inside the approved 390px width.

### `captures/calendario-dia-mobile.running.png`

Dia shows the calendar header/tabs/date navigation, the ordered full-studio agenda for the selected day, aggregate VacancyDucks with accessible summaries, own classes in the accent state and other studio cards neutral. Day-level `Avisar que não vou`, `Cancelar aula extra` and `Agendar` affordances appear only where eligible.

### `captures/calendario-dia-desktop.running.png`

The same Dia agenda is presented inside the desktop sidebar shell, with the 1280px content column preserving spacing, brand tokens, own/non-own distinction and ducks. Controls remain reachable and do not overflow.

### `captures/calendario-semana-mobile.running.png`

Semana shows the Monday-Sunday agenda with all studio occurrences, own-class highlights, occupancy ducks and no action controls; activating a day is the path into Dia. Week navigation/date picker/Hoje remain visible at 390px.

### `captures/calendario-semana-desktop.running.png`

The desktop week agenda keeps the admin-style shell, shared calendar chrome and neutral/own card states. Card fields, accessible duck labels and read-only week behavior match the approved composition.

### `captures/calendario-mes-mobile.running.png`

Mês summarizes the month by day, marks days with own classes, shows the vacancy indicator and preserves month navigation/date picker/Hoje. The month list remains read-only and opening a day leads to Dia.

### `captures/calendario-mes-desktop.running.png`

The desktop month summary uses the same shell and calendar controls, with day counts, own-day emphasis and vacancy indicators matching the spec. No action controls or participant data appear.

### `captures/calendario-erro-mobile.running.png`

The calendar read failure keeps the student shell, header and navigation visible while showing the distinct error title, explanatory message and `Tentar de novo` retry. No internal stack, SQL or route detail is exposed.
