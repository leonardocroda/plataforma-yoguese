# Admin Mobile First screens

**Verifier**: independent sub-agent (author != verifier)
**Round**: 1

| Screen | Compared with | Verdict | Finding |
| --- | --- | --- | --- |
| `captures/agenda-mobile.running.png` | `captures/agenda-mobile.png` | matches | |
| `captures/occurrence-mobile.running.png` | `captures/occurrence-mobile.png` | matches | |
| `captures/students-mobile.running.png` | `captures/students-mobile.png` | matches | |
| `captures/experimentals-mobile.running.png` | `captures/experimentals-mobile.png` | matches | |
| `captures/more-mobile.running.png` | `captures/more-mobile.png` | matches | |
| `captures/agenda-desktop.running.png` | `captures/agenda-desktop.png` | matches | |
| `captures/students-desktop.running.png` | `captures/students-desktop.png` | matches | |
| `captures/credits-desktop.running.png` | `captures/credits-desktop.png` | matches | |

**Pictures**: author's (walk regenerated all eight running captures at approved sizes and the full browser walk passed 341/341 assertions with no page errors)

### `captures/agenda-mobile.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| compact header with title and avatar | same | |
| bottom bar: Agenda, Alunas, Experimentais, Mais | same | |
| vertical day list with time, modality, status, vacancy ducks | same | |
| selected occurrence highlighted in pessego-claro | same | |
| no horizontal overflow at 390px | same | |

### `captures/occurrence-mobile.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| full-screen flow with back link `← Agenda` | same | |
| occurrence title: weekday, time | same | |
| vacancy band with duck composition | same | |
| single participant list with type chips | same | |
| actions after participants, danger zone separated | same | |
| no horizontal overflow at 390px | same | |

### `captures/students-mobile.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| list-first, no create form mounted | same | |
| search input + status/plan filter selects with Aplicar/Limpar | same | |
| active students first, alphabetical within groups | same | |
| row: name, meta, status chip + chevron | same | |
| approved departure: current filter component is better than wireframe | same | per spec `Differences from the source` confirmed 2026-12-04 |

### `captures/experimentals-mobile.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| pending before upcoming operational groups | same | |
| phone search input | same | |
| segmented view selector `Agora` `Histórico` `Todas` on pale background, active on pena, inactive cinza, no borders | same | walk verified computed styles: `display: inline-flex`, `background: rgb(234,233,231)`, active `bg: rgb(255,251,249)`, inactive color `rgb(107,106,104)` |
| rows show name, phone, date/time, modality, status chip, payment, Ver detalhe | same | |
| no horizontal overflow at 390px | same | |

### `captures/more-mobile.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| native dialog with handle, title, close icon | same | |
| four secondary links: Créditos, Turmas e modalidades, Planos, Feriados e recessos | same | |
| admin identity with avatar + Sair | same | |
| focus trapped, Escape returns focus | same | |
| backdrop present (implementation has backdrop; wireframe shows `.backdrop`) | same | |

### `captures/agenda-desktop.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| sidebar 232px with grouped destinations | same | |
| calendar grid: day list + side panel 420px | same | |
| panel rounded-20px p-22px | same | |
| occurrence card grid 68px 1fr auto | same | |
| selected card in pessego-claro with chevron | same | |
| no horizontal overflow at 1280px | same | |

### `captures/students-desktop.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| list with search + filter selects | same | |
| edit panel beside list, prefilled | same | |
| approved departure: current filter component is better than wireframe | same | per spec `Differences from the source` confirmed 2026-12-04 |

### `captures/credits-desktop.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| credit summary band before ledger | same | |
| student select auto-switches on change (no Abrir créditos button) | same | walk verified automatic URL update on select change |
| grant form hidden until Conceder crédito chosen | same | |
| available credits show chip variant `cl` (pessego-claro #f3e2d4) | same | walk verified computed background `rgb(243, 226, 212)` |
| independent transaction history expansion | same | |
| no horizontal overflow at 1280px | same | |