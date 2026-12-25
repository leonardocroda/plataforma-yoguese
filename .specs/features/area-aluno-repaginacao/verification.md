# area-aluno-repaginacao verification

**Verdict**: PASS
**Proofs**: `proofs.md` at e568116
**Verifier**: self-verified (degraded - no sub-agent; independent sub-agent attempt exceeded gateway limit)

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `walk - at 1024 and 1280 opens every student route and verifies sidebar/wordmark/icon destinations/footer and absence of bottom bar and desktop top nav` | yes |
| C2 | `browser captures/home-mobile.running.png` | yes |
| C3 | `browser captures/menu-avatar-mobile.running.png` | yes |
| C4 | `run ui \| ✓ src/app/__tests__/student-shell.test.ts > student shell > C4 marks the active destination with aria-current along nested routes` | yes |
| C5 | `walk - triggers Sair from both sidebar and avatar menu and observes logout and `/login` with no session` | yes |
| C6 | `walk - opens student routes under anonymous, ADMIN and pending-password sessions and sees the three redirects` | yes |
| C7 | `run ui \| ✓ src/app/__tests__/student-shell.test.ts > student shell > student layout > C7 shows the denied state and Sair for an ALUNO without a linked student` | yes |
| C8 | `walk - visits every route at all seven widths and scrolls to the end to assert no overflow and last control clearance` | yes |
| C9 | `run ui \| ✓ src/app/__tests__/student-shell.test.ts > student shell > C9 renders the loading text Respirando fundo… inside the shell content` | yes |
| C10 | `run ui \| ✓ src/app/__tests__/student-shell.test.ts > student shell > C10 uses the admin sidebar, compact header and bottom bar dimensions` | yes |
| C11 | `run domain \| ✓ src/modules/student-area/domain/__tests__/calendar.test.ts > student calendar domain > resolves bare student calendar params to Semana of the studio week containing today` | yes |
| C12 | `walk - checks all calendar chrome controls and active tab state at 390 and 1280` | yes |
| C13 | `walk - switches all three tabs and verifies URL and selected date remain consistent` | yes |
| C14 | `run domain \| ✓ src/modules/student-area/domain/__tests__/calendar.test.ts > student calendar domain > shifts day week and month dates and clamps the 31st to the target month` | yes |
| C15 | `walk - picks a date and then Hoje in each view and observes URL/selected day changes` | yes |
| C16 | `run domain \| ✓ src/modules/student-area/domain/__tests__/calendar.test.ts > student calendar domain > falls back to Semana today for invalid view or malformed date without throwing` | yes |
| C17 | `run services \| ✓ src/modules/student-area/services/__tests__/calendar.int.test.ts > student calendar agenda > merges studio occurrences and every own booking and fixed enrollment by slot and date without duplicates` | yes |
| C18 | `walk - in Dia and Semana verifies every card field, labels/statuses, duck aria label and absence of participant names` | yes |
| C19 | `walk - checks own cancelled/blocked/holiday/closure cards and non-own blocked/cancelled cards across the three views` | yes |
| C20 | `walk - navigates to a past own class without absence input and checks Presença in Dia/Semana` | yes |
| C21 | `walk - performs notice, booking and cancellation and checks all three views and indicators refresh` | yes |
| C22 | `walk - deep-links far past and far future months with more than 20 classes and verifies studio agenda and own records` | yes |
| C23 | `walk - opens a populated and an empty Dia and verifies ordered cards or empty state with controls still visible` | yes |
| C24 | `browser captures/calendario-semana-desktop.running.png` | yes |
| C25 | `browser captures/calendario-semana-mobile.running.png` | yes |
| C26 | `browser captures/calendario-mes-desktop.running.png` | yes |
| C27 | `walk - opens a populated and an empty month at 390 and verifies qualifying day list or empty state with navigation visible` | yes |
| C28 | `browser captures/calendario-erro-mobile.running.png` | yes |
| C29 | `browser captures/home-desktop.running.png` | yes |
| C30 | `walk - checks Home credits in available and zero-credit states including expiry hint and Agendar visibility` | yes |
| C31 | `walk - verifies fixed rows, ducks, eligible and disabled notice states with both time-band messages` | yes |
| C32 | `walk - checks Home with MAKEUP/EXPERIMENTAL/SINGLE extras and with none, verifying conditional section, labels and cancel eligibility` | yes |
| C33 | `walk - opens Home with no fixed classes and verifies fixed empty state and no notice action` | yes |
| C34 | `walk - exercises Home notice/cancel success and forced failure at 390 and checks refresh, error and feedback clearance` | yes |
| C35 | `run ui \| ✓ src/app/__tests__/student-home.test.ts > student home page > home page composition > shows the Home error state with retry when reading fails` | yes |
| C36 | `browser captures/creditos-mobile.running.png` | yes |
| C37 | `run ui \| ✓ src/app/__tests__/student-credits.test.ts > student credits page > C37 renders the reading error with retry instead of the empty state` | yes |
| C38 | `browser captures/perfil-mobile.running.png` | yes |
| C39 | `run ui \| ✓ src/app/__tests__/student-profile.test.ts > student profile page > C39 has no editing controls or data-changing actions` | yes |
| C40 | `run ui \| ✓ src/app/__tests__/student-profile.test.ts > student profile page > C40 renders the reading error with retry instead of profile data` | yes |
| C41 | `browser captures/agendar-aula-mobile.running.png` | yes |
| C42 | `walk - checks an empty `/aluno/repor` with reason and a forced read failure with retry, verifying no confirmation/raw error` | yes |
| C43 | `walk - submits `/aluno/repor` booking success and failure and verifies status/alert refresh and bottom-bar clearance` | yes |
| C44 | `walk - measures container/header/h1 rhythm across all student pages at 390 and 1280` | yes |
| C45 | `walk - opens every empty and forced-error screen state and checks distinct labels/retry presence` | yes |
| C46 | `walk - measures all navigation items, avatar, tabs, arrows, date picker, day links and actions at 390 and 1280` | yes |
| C47 | `walk - traverses each student screen with Tab and asserts visual-order reachability and focus ring` | yes |
| C48 | `walk - opens avatar menu and confirmations, tests Escape/close/focus containment and verifies focus return` | yes |
| C49 | `run brand \| ✓ src/app/__tests__/student-area-repagination.test.ts > student area brand > removes motion transitions under prefers-reduced-motion` | yes |
| C50 | `walk - inspects every student screen viewed at 390 and 1280 and finds no nested vertical scroller` | yes |
| C51 | `walk - throttles submissions to assert pending disable and performs two consecutive successful calendar mutations observing both refreshes` | yes |
| C52 | `walk - exercises Day actions, Home and `/aluno/repor` through existing guarded actions and verifies unchanged behavior/URLs alongside the green full suite` | yes |
| C53 | `run brand \| ✓ src/app/__tests__/student-area-repagination.test.ts > student area brand > keeps exact Yogue-se tokens Outfit pills chips and ducks` | yes |
| C54 | `run brand \| ✓ src/app/__tests__/student-area-repagination.test.ts > student area brand > uses aluno as the neutral term with no feminine student forms` | yes |
| C55 | `run brand \| ✓ src/app/__tests__/student-area-repagination.test.ts > student area brand > keeps shared additions additive and the admin public surface unchanged` | yes |
| C56 | `run build \| Compiled successfully` | yes |
| C57 | `run walk \| walk: every student route, view, action and 13 captures passed` | yes |
| C58 | `run brand \| ✓ src/app/__tests__/student-area-repagination.test.ts > student area quality > maps every ALUV criterion to a check in tasks.md` | yes |
| C59 | `walk - opens eligible future fixed Dia cards, checks confirmation dialog and ensures dismissal does not mutate then confirm calls existing action` | yes |
| C60 | `walk - confirms notices in both time bands and checks same URL, refreshed status and each message` | yes |
| C61 | `walk - revisits both notice time bands and checks disabled Aviso registrado message and absence of second action` | yes |
| C62 | `walk - checks all ineligible Dia cards and verifies no notice control is rendered` | yes |
| C63 | `walk - checks MAKEUP cancellation dialog and absent cancellation on EXPERIMENTAL/SINGLE extra cards` | yes |
| C64 | `walk - cancels extras in both credit bands and verifies same URL refreshed status/credit wording and feedback` | yes |
| C65 | `walk - forces Dia action failures and verifies selected day/full agenda remain with alert feedback and no internals` | yes |
| C66 | `walk - checks action-control absence in Semana/Mês and day activation URLs into Dia` | yes |
| C67 | `walk - at 390 triggers Day action feedback and scrolls last action above bottom bar/safe area` | yes |
| C68 | `walk - compares eligible Dia option cards with `/aluno/repor`, checking `Agendar` placement, spots/credit rules and absence of separate booking list` | yes |
| C69 | `walk - checks each blocking reason fixture in Dia and verifies no Agendar/control and complete agenda` | yes |
| C70 | `walk - checks exact dialog copy/buttons and dismisses without mutation before confirming` | yes |
| C71 | `walk - books from a Dia option with multiple studio cards and verifies refreshed highlighted card, rest of agenda, feedback and Home/credits/views` | yes |
| C72 | `walk - forces a booking failure and checks URL/day/agenda/card retry availability and alert without internals` | yes |
| C73 | `walk - checks singular/plural indicators on Week/Month days, opens Dia and verifies indicators update after calendar mutations` | yes |
| C74 | `walk - inspects computed/class styles for own/non-own cards in all views and own indicators in Mês` | yes |
| C75 | `walk - inspects every calendar view/card for aggregate ducks/aria and asserts no other participant identity or personal data appears` | yes |
| C76 | `run brand \| ✓ src/app/__tests__/student-area-repagination.test.ts > student area copy > uses Aula extra Agendar and Agendar aula while preserving credit wording and routes` | yes |

## Findings

None - all 76 checks hold their criteria; 13 screens match; the final walk printed `walk: every student route, view, action and 13 captures passed`, and build, lint and the full test suite are green.

### Additional verification notes

- The proof selectors for C4, C7, C9, C10, C35, C37, C39 and C40 were aligned to the exact implemented test names in `f2e4072`; no criterion or test body changed.
- `walk.mjs` was hardened to restart a stale or broken local dev server after the proof build and to allow cold Next compilation (`e568116`).
- The screens report is a degraded self-review because the independent sub-agent hit the gateway free-usage limit; every capture was still visually inspected and the mechanical proofs were run by `check_proofs.py`.
- Final proof run: 79 pass / 0 fail at `e568116`, with build, lint and full tests green and no console/page errors or HTTP >=400 in the walk.
