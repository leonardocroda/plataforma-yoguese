# admin-mobile-first verification

**Verdict**: FAIL
**Proofs**: `proofs.md` at 21a6a4a
**Verifier**: independent sub-agents (author != verifier), sliced review with Kimi and `nvidia/minimaxai/minimax-m3.1-flash#thinking`

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `walk.mjs` route/viewport matrix, 10 routes at seven widths | yes |
| C2 | `walk.mjs` compact shell at 390/768 | no - counts four links but does not assert all labels/destinations or visit each |
| C3 | `captures/agenda-desktop.running.png` | yes |
| C4 | `captures/more-mobile.running.png` | yes |
| C5 | `admin-navigation.test.ts` active destination | no - visual active treatment is not asserted unique |
| C6 | `walk.mjs` bottom-bar clearance matrix | yes |
| C7 | `walk.mjs` routes/deep links | no - Mês and its deep link are absent |
| C8 | `session.int.test.ts` ALUNO guard | no - no unauthenticated/admin mutation refusal in the selected proof |
| C9 | `calendar.test.ts` bare Dia/today | yes |
| C10 | `captures/agenda-mobile.running.png` | yes |
| C11 | `walk.mjs` Semana mobile | no - does not choose a day or assert its vertical occurrence list |
| C12 | `walk.mjs` Mês mobile | no - Mês navigation and summarized-day selection are absent |
| C13 | `walk.mjs` desktop Semana/Mês | no - desktop month grid and seven headings are not asserted |
| C14 | `captures/agenda-desktop.running.png` | yes |
| C15 | `walk.mjs` occurrence mobile | no - Voltar does not prove view/date/selection restoration |
| C16 | `walk.mjs` invalid occurrence | no - copy is `A aula não foi encontrada`, not the required `A aula não encontrada` |
| C17 | `calendar.test.ts` selection-free calendar links | yes |
| C18 | `captures/occurrence-mobile.running.png` and walk order | no - the selected proof needs an explicit summary/participants/actions order assertion |
| C19 | `walk.mjs` booking submission | no - does not assert updated participants and unchanged view/selection |
| C20 | `walk.mjs` fixed-enrollment flow | no - opens but never submits |
| C21 | `walk.mjs` attendance notice | no - never submits or asserts the 24-hour result |
| C22 | `walk.mjs` withdrawal | no - gesture and participant result are absent |
| C23 | `walk.mjs` destructive occurrence actions | no - Cancelar aula is dismissed but never confirmed |
| C24 | `walk.mjs` participant/profile return | no - clicks Ver cadastro and does not assert view/data restoration |
| C25 | `walk.mjs` past occurrence | no - no past occurrence or absent mutation controls |
| C26 | `captures/students-mobile.running.png` | no - image cannot prove the form is unmounted |
| C27 | `walk.mjs` student search | no - no mixed-case fragment, phone URL persistence or e-mail fallback proof |
| C28 | `students/domain/list.test.ts` | no - explicit status/plan controls are not asserted |
| C29 | `walk.mjs` desktop student create/edit | yes |
| C30 | `walk.mjs` ordered student profile sections | yes |
| C31 | `walk.mjs` profile edit/credit links | no - spec requires profile `aluno=<id>`, implementation/walk use `aluna` |
| C32 | `walk.mjs` history navigation | no - only first row and no return to profile |
| C33 | `walk.mjs` allowed/refused student actions | no - no refused mutation and persistent error |
| C34 | `captures/experimentals-mobile.running.png` | no - capture cannot prove exhaustive groups and today boundary |
| C35 | `experimentals/services/reads.int.test.ts` | no - does not exercise histórico/todas or cross-group phone attempts |
| C36 | `walk.mjs` experimental detail markers | no - person/occurrence/payment content is not asserted |
| C37 | `walk.mjs` experimental transitions | no - refusal/change/reschedule/cancel/no-show and availability matrix absent |
| C38 | `experimentals/domain/presentation.test.ts` | no - only Sunday/Monday labels are exact |
| C39 | `walk.mjs` duplicate/canonical | no - canonical href is not compared with duplicateOfId |
| C40 | `captures/credits-desktop.running.png` and credit DOM | yes |
| C41 | `credits/domain/labels.test.ts` all enum members | yes |
| C42 | `credits/domain/credit-actions.test.ts` and walk | no - blank reason refusal is not exercised |
| C43 | `walk.mjs` profile-to-credit deep link | no - same `aluno`/`aluna` departure as C31 |
| C44 | `walk.mjs` independent credit histories | no - initial closed state and why/when/what are not asserted |
| C45 | `classes/domain/list.test.ts` | yes |
| C46 | `walk.mjs` class schedule edit | no - consequence does not explicitly bind old-schedule cancellation and credit generation |
| C47 | `walk.mjs` plans list | no - active-before-inactive order is not asserted |
| C48 | `plans/domain/presentation.test.ts` | yes |
| C49 | `classes/domain/blocks-list.test.ts` | yes |
| C50 | `walk.mjs` block operations | no - closure removal consequence is not asserted |
| C51 | `walk.mjs` responsive workflow | no - mobile close/back and exact 1024 case are absent |
| C52 | `ui/kit.test.ts` Field markup | no - no invalid submit and first-error focus |
| C53 | `walk.mjs` pending plan create | no - no second-submit attempt, request count or pending label |
| C54 | `walk.mjs` consecutive student/credit mutations | yes |
| C55 | `walk.mjs` feedback | no - feedback geometry and inline server error at 390 are not asserted |
| C56 | `admin-mobile-first.test.ts` source substrings | no - no executed Agenda failure, empty exclusion or retry |
| C57 | `walk.mjs` route states | no - sampled routes do not prove every route and logged-out coverage is single-route |
| C58 | `walk.mjs` More/holiday dialogs | no - no initial focus or Tab/Shift+Tab containment |
| C59 | `walk.mjs` touch targets | no - inputs/selects, dynamic routes, workflows and focus rings are omitted |
| C60 | `brand-tokens.test.ts` and walk reduced motion | no - selectors and panels/dialogs/feedback are not bound to the proof |
| C61 | `walk.mjs` nested-scroll scan | yes |
| C62 | `walk.mjs` invalid params | no - dynamic/repeated params are missing and Grade fallback is too loose |
| C63 | `brand-tokens.test.ts` and `brand-font.test.ts` | yes |
| C64 | `admin-mobile-first.test.ts` and `vacancy-ducks.test.ts` | yes |
| C65 | `proofs.md` Build rows: build/lint/82 files/533 tests | yes |
| C66 | `proofs.md` Run walk: 271/271, eight sizes, no page error | yes |

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| C2 shell destinations are under-specified | `walk.mjs:235-252` | Assert all four labels/hrefs at 390/768 and visit each destination | |
| C5 visual active state is not unique | `admin-navigation.test.ts:150-158` | Assert exactly one visual active treatment in each navigation | |
| C7/C12 Mês is not exercised | no `view=mes` in `walk.mjs` | Add mobile Mês summary/day/deep-link gestures | |
| C8 mutation authorization is missing from the selected proof | `session.int.test.ts:72-76` | Prove unauthenticated and ALUNO mutation refusal | |
| C11 mobile day selection is missing | `walk.mjs:334-355` | Choose a Semana day and assert its vertical occurrences | |
| C13 desktop calendar grids are missing | `walk.mjs` | Assert seven Semana headings and aligned Mês summaries at 1280 | |
| C15 occurrence back state is not restored | `walk.mjs:359-379` | Follow Voltar and assert exact view/data/occurrence | |
| C16 required no-selection copy differs | `grade/page.tsx:234-240` | Render and assert `A aula não encontrada` | |
| C18 action ordering is not explicit | `walk.mjs:417-424` | Assert summary, ducks, participants, then all management actions | |
| C19 booking result is shallow | `walk.mjs:1211-1215` | Assert participant added and same view/date/occurrence | |
| C20 fixed enrollment is never submitted | `walk.mjs:399-406` | Submit a valid fixed enrollment and assert returned occurrence/date | |
| C21 notice is never submitted | `walk.mjs:407-412` | Submit and assert the 24-hour credit result | |
| C22 withdrawal is absent | `walk.mjs` | Withdraw before start and assert updated participant state | |
| C23 cancellation is never confirmed | `walk.mjs:417-443` | Confirm cancellation and assert occurrence state | |
| C24 participant return is incomplete | `walk.mjs:1261-1274` | Click participant name and restore exact Grade URL | |
| C25 past occurrence is absent | `walk.mjs` | Open past occurrence and assert no live mutation controls | |
| C26 unmounted create form is not proven by the capture | C26 proof | Assert no create/edit form in mobile DOM | |
| C27 search coverage is incomplete | `walk.mjs:737-761` | Add mixed-case fragment, phone URL persistence and e-mail fallback | |
| C28 explicit filter controls are not tested | `students/domain/list.test.ts` | Assert status/plan labels/options plus AND/order in one proof | |
| C31/C43 profile credit parameter departs from spec | `alunos/[id]/page.tsx:97` | Emit `/creditos?aluno=<id>` from the profile and preserve canonical `aluna` selection elsewhere | |
| C32 history back path is not exercised | `walk.mjs:1242-1275` | Validate every row href and follow Voltar back to profile | |
| C33 refusal/error is absent | `walk.mjs` | Attempt a server-refused booking and assert persistent inline error | |
| C34 initial experimental membership is not exhaustive | capture-only proof | Add service proof for every pending, past exclusion and today boundary | |
| C35 history/todas and cross-group search are incomplete | `reads.int.test.ts:168-249` | Exercise both views and a phone with pending/upcoming/history attempts | |
| C36 detail content is shallow | `walk.mjs:527-537` | Assert person, occurrence, status, payment, actions and history content/order | |
| C37 transition coverage is incomplete | `walk.mjs:589-664` | Exercise allowed refusal/change/reschedule/cancel/no-show/payment/conversion and invalid absence | |
| C38 weekday labels are incomplete | `presentation.test.ts:9-30` | Assert Tuesday-Saturday exact labels too | |
| C39 canonical link is not exact | `walk.mjs:527-554` | Compare href with the stored canonical request ID and return path | |
| C42 blank reason is not refused | `credit-actions.test.ts` metadata only | Submit blank reason and assert server refusal | |
| C44 history state/content is incomplete | `walk.mjs:1390-1407` | Assert initial independent closed/open states and reason/date/transition content | |
| C46 class consequence is too loose | `walk.mjs:820-965` | Assert old-schedule future cancellation and credit generation explicitly | |
| C47 plan ordering is unasserted | `walk.mjs:1029-1081` | Assert active section precedes inactive | |
| C50 closure unblock consequence is missing | `walk.mjs:1083-1182` | Assert the period and unblock consequence | |
| C51 mobile/1024 workflow restoration is incomplete | `walk.mjs:792-816` | Exercise same create flow at 390/1024/1280 and restore origin | |
| C52 first-error focus is unproven | `ui/kit.test.ts` SSR only | Submit invalid fields and assert focus/ARIA in browser | |
| C53 duplicate pending submission is unproven | `walk.mjs:1563-1583` | Attempt second submit, count one POST and assert short pending label | |
| C55 feedback visibility/error is incomplete | `walk.mjs` | Measure status above bottom bar and read a server error at 390 | |
| C56 Agenda failure is not executed | `admin-mobile-first.test.ts:35-43` | Render failure without empty copy and click Agenda retry | |
| C57 route states/auth are sampled | `walk.mjs` | Cover every route's loading/empty/error contract and logged-out refusal | |
| C58 dialog keyboard containment is unproven | `walk.mjs` | Assert initial focus and Tab/Shift+Tab containment for both dialogs | |
| C59 target/focus-ring coverage is incomplete | `walk.mjs:1518-1546` | Measure all changed controls/routes/workflows and focus ring | |
| C60 reduced-motion assertions are too broad | `brand-tokens.test.ts:90-108` | Bind universal CSS selectors and all affected component states | |
| C62 malformed/repeated/dynamic params are incomplete | `walk.mjs:1585-1601` | Add dynamic/repeated/cross-student cases and exact Grade fallback | |
| Capacity 12 admin mini-grid is unproven | `agenda-overview.tsx:108`, `vacancy-ducks.test.ts` | Prove real capacity reaches the admin mini-grid with 12 ducks | |
| Nested `<main>` landmarks | every admin page nests main inside the admin layout main | Replace page-level mains with non-landmark containers | |

## Own examples

- Capacity 12 is correctly passed by the current Agenda source, but the admin mini-grid proof does not pin 12 rendered slots; added as a finding.
- Repeated `status`/`plan`/`aluna` parameters safely fall back in current source, but repeated-student and cross-student-credit browser cases are absent; added to C62.
