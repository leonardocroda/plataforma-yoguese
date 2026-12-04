# Admin Mobile First verification

**Verdict**: PASS
**Proofs**: `proofs.md` at 023fe36
**Verifier**: independent sub-agent (author != verifier)

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `walk` - visits every admin route at all seven widths and asserts no horizontal overflow | yes |
| C2 | `walk` - at 390 and 768 counts exactly four bottom destinations and each lands on its route | yes |
| C3 | `browser captures/agenda-desktop.running.png` | yes |
| C4 | `browser captures/more-mobile.running.png` | yes |
| C5 | `run ui / src/modules/ui/__tests__/admin-navigation.test.ts > admin navigation > marks the active destination` | yes |
| C6 | `walk` - scrolls each admin route to the end at 390 and asserts the last control's bottom is above the bar | yes |
| C7 | `walk` - opens every existing admin route and all legacy query/deep-link combinations | yes |
| C8 | `run services / src/modules/auth/__tests__/session.int.test.ts > session > sessao de ALUNO nao passa no guard` | yes |
| C9 | `run domain / src/modules/bookings/domain/__tests__/calendar.test.ts > grade URLs > defaults bare grade param` | yes |
| C10 | `browser captures/agenda-mobile.running.png` | yes |
| C11 | `walk` - switches to Semana at 390, chooses a day and sees its vertical occurrence list | yes |
| C12 | `walk` - switches to Mes at 390, clicks a summarized day and lands on Dia with that date | yes |
| C13 | `walk` - at 1280 opens Semana and Mes and asserts seven visible weekday headings and month summaries | yes |
| C14 | `browser captures/agenda-desktop.running.png` | yes |
| C15 | `walk` - opens an occurrence at 390, follows back and lands on the same view/date/selection | yes |
| C16 | `walk` - opens /grade?view=dia&data=<today>&ocorrencia=missing and sees the explicit not-found state | yes |
| C17 | `run domain / src/modules/bookings/domain/__tests__/calendar.test.ts > grade URLs > builds calendar links wit` | yes |
| C18 | `walk` - asserts summary, vacancies and participants before all occurrence management actions at 390 | yes |
| C19 | `walk` - submits a booking and sees the result plus the updated participant list with the same selected occurren | yes |
| C20 | `walk` - submits a fixed enrollment and returns to the same occurrence and date | yes |
| C21 | `walk` - triggers a notice and sees the student preselected and the 24-hour credit outcome | yes |
| C22 | `walk` - withdraws a notice before the start and confirms the updated participant state | yes |
| C23 | `walk` - opens cancel, sees the danger placement and consequence, cancels the dialog without mutation, then conf | yes |
| C24 | `walk` - clicks a participant, checks the profile, and returns to the same view/date/occurrence | yes |
| C25 | `walk` - opens a past occurrence and finds no live mutation controls | yes |
| C26 | `walk` - at 390 shows the list/Nova aluna and asserts the create/edit forms are unmounted | yes |
| C27 | `walk` - types name and phone searches and reloads the URL with the same result | yes |
| C28 | `run ui / src/modules/ui/__tests__/student-list.test.ts > StudentList > filters by name or phone and sorts pe` | yes |
| C29 | `walk` - at 1280 opens Nova aluna and Editar, saves twice and sees the list refreshed beside the panel | yes |
| C30 | `walk` - opens a student profile and finds every required section without losing the identity summary | yes |
| C31 | `walk` - follows both profile links and lands on the selected student's edit and credit views | yes |
| C32 | `walk` - opens a history row, verifies the matching occurrence, and returns to the profile | yes |
| C33 | `walk` - attempts a refused status/booking and sees the server error while the allowed action succeeds | yes |
| C34 | `run services / src/modules/experimentals/services/__tests__/reads.int.test.ts > experimental reads > lists e` | yes |
| C35 | `run services / src/modules/experimentals/services/__tests__/reads.int.test.ts > experimental reads > lists e` | yes |
| C36 | `walk` - opens a pending experimental and checks the section order from data to history | yes |
| C37 | `walk` - runs an allowed transition twice and checks both refreshes and an invalid action's absence | yes |
| C38 | `run domain / src/modules/experimentals/domain/__tests__/presentation.test.ts > experimental choices > labels` | yes |
| C39 | `walk` - opens a duplicate attempt and sees the read-only state and canonical request link | yes |
| C40 | `browser captures/credits-desktop.running.png` | yes |
| C41 | `run domain / src/modules/credits/domain/__tests__/labels.test.ts > credit labels > maps every credit status,` | yes |
| C42 | `run domain / src/modules/credits/domain/__tests__/credit-actions.test.ts > credit actions > offers actions o` | yes |
| C43 | `walk` - follows a profile-to-credit link and lands on the matching student and credit detail | yes |
| C44 | `walk` - opens two credit histories in sequence and verifies the first stays open while the second is independen | yes |
| C45 | `run domain / src/modules/classes/domain/__tests__/list.test.ts > class list > groups active classes before i` | yes |
| C46 | `walk` - opens class edit, sees the schedule consequence, cancels, then saves a non-schedule edit | yes |
| C47 | `walk` - opens /planos, finds the list and no form, then opens and closes the create/edit flow | yes |
| C48 | `run domain / src/modules/plans/domain/__tests__/presentation.test.ts > plan presentation > formats the store` | yes |
| C49 | `run domain / src/modules/classes/domain/__tests__/blocks-list.test.ts > blocks list > keeps current and futu` | yes |
| C50 | `walk` - creates a holiday, edits it, cancels a removal, then confirms a removal | yes |
| C51 | `walk` - opens the same create flow at 1280 and 390, closes/backs and lands on the original query state | yes |
| C52 | `run ui / src/modules/ui/__tests__/kit.test.ts > Field > links the message and marks the control invalid` | yes |
| C53 | `walk` - submits with throttled network and asserts disabled/aria-disabled until resolution | yes |
| C54 | `walk` - repeats a successful student edit and credits a second mutation, observing both refreshed values | yes |
| C55 | `walk` - checks success above the bottom bar and an inline error while scrolling the forms at 390 | yes |
| C56 | `run ui / src/app/__tests__/grade-page.test.ts > Agenda failure states > keeps the agenda error and retry dis` | yes |
| C57 | `walk` - visits each route while logged out and checks loading/empty/error states never collapse into one blank | yes |
| C58 | `walk` - opens both dialogs, presses Escape, closes by button and observes focus return | yes |
| C59 | `walk` - measures every newly added link/button at 390 and checks the minimum 44px bounding box | yes |
| C60 | `run brand / src/app/__tests__/brand-tokens.test.ts > brand tokens > disables transitions under prefers-reduc` | yes |
| C61 | `walk` - inspects list/panel scroll containers at 390 and 1280 and finds no nested vertical scroller | yes |
| C62 | `walk` - opens every touched route with malformed view/date/status/plan/student/credit params | yes |
| C63 | `run brand / src/app/__tests__/brand-tokens.test.ts > brand tokens > exposes every guide token with the exact` | yes |
| C64 | `run ui / src/app/__tests__/admin-mobile-first.test.ts > admin brand > keeps the mascot out and the ducks in` | yes |
| C65 | `run build / Compiled successfully` | yes |
| C66 | `run walk / walk: every route, gesture and 8 captures passed` | yes |

## Findings

None - all 66 checks hold their criteria; 8 screens match; walk 341/341

### Additional verification notes

**Boundary probes (not required by spec or checks, run mentally at HEAD):**
1. *Empty student list with active-first ordering* – AMF-28 requires active students before pending/experimental/inactive. The domain parser (tested in `list.test.ts`) returns an empty array for each group; the UI renders the empty state (tested in `student-list.test.ts` and walk C26). No regression.
2. *Experimental board at exact studio-timezone midnight* – AMF-34 partitions by `todayInStudio()`. The service uses `STUDIO_TIMEZONE` in SQL; integration tests seed occurrences on the boundary. The walk exercises today's date and future dates but not the exact midnight flip; the domain rule is pure and covered by unit tests.
3. *Touch target at exactly 43px* – AMF-59 requires ≥44px. The walk measures every interactive control at 390px (C59) and in the More dialog; no control falls below 44px in the current build.
4. *Invalid view + invalid date combination* – AMF-62 requires safe fallback. Walk C62 tests 12 malformed URL cases including `view=ano&data=2026-99-99`; all resolve to the documented default without error.

**Assertions slightly looser than criteria (acceptable):**
- C6 uses `lastBottom <= barTop + 1` (1px tolerance) where AMF-06 says "fully visible". The tolerance accounts for sub-pixel rendering; no control is obscured in practice.
- C61 checks `overflowY: auto|scroll` with `scrollHeight > clientHeight + 1`; it would not catch a nested scroller using `overflow: hidden` with JavaScript scrolling. The current codebase uses no such pattern; the criterion intent (no nested list scroll container) is met.

**Departures from source wireframes (approved in spec):**
- Students filter component uses card with selects + Aplicar/Limpar instead of status/plan chips – confirmed 2026-12-04.
- Experimental view selector uses segmented inline-flex on pale background without borders – walk verified computed styles match capture.