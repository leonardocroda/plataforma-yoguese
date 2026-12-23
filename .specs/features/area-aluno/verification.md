# Area-aluno verification

**Verdict**: PASS
**Proofs**: `proofs.md` at e72e804 (fix commit; final proof regenerated at HEAD)
**Verifier**: independent sub-agent (author != verifier)

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `student-access.int.test.ts` `creates an ALUNO user with normalized email and links it to the student` | yes |
| C2 | `student-access.int.test.ts` `returns a generated temporary password once on release`; `student-access.test.ts` `shows the temporary password once with a success confirmation` | yes |
| C3 | `student-access.int.test.ts` `refuses release when access exists or email belongs to another user` | yes |
| C4 | `student-access.int.test.ts` `replaces the password on regeneration and marks the change as required`; `keeps only the newest temporary password working after regeneration` | yes |
| C5 | `student-access-actions.int.test.ts` `refuses release and regeneration without an admin session` | yes |
| C6 | `student-access.int.test.ts` `stores only the password hash and never the plain temporary password` | yes |
| C7 | `student-access.test.ts` `hides the temporary password on a fresh render and never persists it`; `walk` `recarregar o detalhe depois de liberar acesso não exibe a senha temporária` | yes |
| C8 | `student-access.test.ts` `shows the access state with login email and the right action for each state`; `passes login email and available action from the detail page` | yes |
| C9 | `actions.int.test.ts` `logs in a temporary-password ALUNO and redirects to /nova-senha`; `session.int.test.ts` `blocks student area while password change is pending`; `student-shell.test.ts` `sends a pending student from the student layout to /nova-senha` | yes |
| C10 | `student-password.int.test.ts` `stores a valid new password hashed and clears the required change`; `student-password-actions.int.test.ts` `changes the password and opens the student home with a cleared claim`; `student-password.test.ts` `renders the new password form with confirmation and a save action` | yes |
| C11 | `password.test.ts` `validates length difference and confirmation`; `student-password.int.test.ts` `refuses short, repeated and mismatched passwords without clearing the change`; `student-password-actions.int.test.ts` `keeps the pending session when a new password is refused` | yes |
| C12 | `student-access-schema.int.test.ts` `enforces one linked student per access account and allows multiple null links`; `student-access.int.test.ts` `keeps one access account per student under concurrent release` | yes |
| C13 | `student-email-sync.int.test.ts` `updates the linked login email when the student email changes`; `refuses a new email that belongs to another user and keeps the old login working` | yes |
| C14 | `student-access.int.test.ts` `leaves enrollments, bookings, credits and experimentals untouched on access changes` | yes |
| C15 | `student-access.int.test.ts` `creates access only by explicit release and never on student creation or experimental conversion` | yes |
| C16 | `actions.int.test.ts` `login valido inicia a sessao e redireciona a /grade (AUTH-02)` | yes |
| C17 | `actions.int.test.ts` `logs in an ALUNO and redirects to /aluno`; `logs in a temporary-password ALUNO and redirects to /nova-senha` | yes |
| C18 | `actions.int.test.ts` `logs in students with EXPERIMENTAL AVULSO and INATIVO status` | yes |
| C19 | `student-login.test.ts` `shows neutral copy for both roles without feminine student noun`; `brand-copy.test.ts` `addresses the reader as voce and keeps sentence case` | yes |
| C20 | `actions.int.test.ts` `credencial invalida devolve exatamente a mensagem generica, sem sessao (AUTH-03)`; `credentials.int.test.ts` `e-mail desconhecido e senha errada falham com o mesmo erro generico` | yes |
| C21 | `session.int.test.ts` `sends an authenticated student from login to /aluno or /nova-senha while pending`; `student-login.test.ts` `redirects an authenticated student from /login to /aluno or /nova-senha while pending` | yes |
| C22 | `student-shell.test.ts` `sends anonymous visitors from the student layout to /login without student data` | yes |
| C23 | `student-shell.test.ts` `sends an ADMIN session from the student layout to /grade without student data` | yes |
| C24 | `actions.int.test.ts` `Sair limpa o cookie e volta ao /login (AUTH-06)`; `student-shell.test.ts` `renders navigation and the Sair action wired to logout` | yes |
| C25 | `session.int.test.ts` `derives the student actor only from the session link and ignores a supplied student id`; `student-area/__tests__/actions.int.test.ts` `ignores a forged student id sent by the browser` | yes |
| C26 | `session.int.test.ts` `returns no student access for an unlinked ALUNO session`; `student-shell.test.ts` `shows the denied state and Sair for an ALUNO without a linked student`; `student-area/__tests__/actions.int.test.ts` `refuses every student action for an unlinked ALUNO` | yes |
| C27 | `session.int.test.ts` `refuses action actors without session, with pending password or without linked student`; `student-area/__tests__/actions.int.test.ts` `refuses notice, booking and cancellation without an ALUNO session`; `student-password-actions.int.test.ts` `refuses password change without an ALUNO pending session` | yes |
| C28 | `session.int.test.ts` `sessao de ALUNO nao passa no guard do admin`; `student-access-actions.int.test.ts` `refuses admin access actions with an ALUNO session` | yes |
| C29 | `session-token.test.ts` `keeps the ALUNO role and optional password change claim in the signed payload`; `session.int.test.ts` `writes and reads the pending password change claim only when true` | yes |
| C30 | `student-shell.test.ts` `renders navigation and the Sair action wired to logout` | yes |
| C31 | `walk` `todas as telas do aluno em 390px e 1440px sem overflow horizontal` | yes |
| C32 | `student-shell.test.ts` `renders the loading text Respirando fundo…` | yes |
| C33 | `student-home.test.ts` `renders the greeting, credit card, fixed classes and marked makeups composition`; `student-home.test.ts` `styles the student's own fixed seat without occupying an extra vacancy`; `browser captures/guide-home-aluno.running.png` | yes - fixed seat counts once; lone-student regression asserts 7 free and capture matches in `screens.md` |
| C34 | `presentation.test.ts` `formats the credit expiry hint for far, near and today`; `home.int.test.ts` `shows the credit count and oldest expiry hint`; `student-home.test.ts` `renders available credit count and expiry hint` | yes |
| C35 | `home.int.test.ts` `keeps Repor available while at least one unexpired credit exists`; `student-home.test.ts` `shows Repor with available credits` | yes |
| C36 | `home.int.test.ts` `shows zero credits without expiry hint or Repor when none available`; `student-home.test.ts` `omits expiry text and Repor with zero credits` | yes |
| C37 | `presentation.test.ts` `formats relative future time in days hours and minutes`; `home.int.test.ts` `lists upcoming fixed classes chronologically with time modality and relative time`; `student-home.test.ts` `renders fixed classes with day, time, modality, relative time, ducks and notice action` | yes - UI fixture now asserts 2 fixed + 1 rep + 1 own + 4 free for `availableSpots: 4`, and walk asserts 7 free for the lone-student Home |
| C38 | `home.int.test.ts` `lists upcoming active makeups chronologically with date time and modality`; `student-home.test.ts` `renders marked makeups with date, time, modality and cancel action` | yes |
| C39 | `student-home.test.ts` `shows the empty marked makeups state with exact copy and duck`; `browser captures/guide-home-aluno.running.png` | yes - copy and duck assertions hold; capture matches in `screens.md` |
| C40 | `home.int.test.ts` `returns no fixed classes when none are upcoming`; `student-home.test.ts` `shows the fixed classes empty state without notice button` | yes |
| C41 | `presentation.test.ts` `formats studio weekday and long dates in America/Sao_Paulo` | yes |
| C42 | `student-home.test.ts` `asks for the exact notice confirmation before registering` | yes |
| C43 | `notice.int.test.ts` `records a notice at 24 hours or more as CANCELADA and releases the spot` | yes |
| C44 | `notice.int.test.ts` `grants one CANCELAMENTO_AULA_FIXA credit expiring at the end of the 30th day` | yes |
| C45 | `home.int.test.ts` `shows the registered notice state and computed credit expiry message`; `browser captures/guide-home-aviso.running.png` | yes - service state and message hold; capture matches in `screens.md` |
| C46 | `notice.int.test.ts` `records a notice under 24 hours as FALTA and releases the spot` | yes |
| C47 | `notice.int.test.ts` `generates no credit for a notice under 24 hours` | yes |
| C48 | `home.int.test.ts` `shows the registered notice state and no-credit message under 24 hours`; `browser captures/guide-home-aviso.running.png` | yes - service state and message hold; capture matches in `screens.md` |
| C49 | `notice.int.test.ts` `treats a notice at exactly 24 hours as CANCELADA with a credit` | yes |
| C50 | `student-home.test.ts` `keeps the notice form unsubmitted when the dialog is dismissed` | yes |
| C51 | `notice.int.test.ts` `refuses started cancelled blocked unlinked and duplicate notices without changes` | yes |
| C52 | `cancellations.int.test.ts` `accepts only one concurrent fixed notice with one credit`; `notice.int.test.ts` `accepts at most one of two concurrent notices with one credit` | yes |
| C53 | `student-home.test.ts` `never offers a withdrawal control for the student notice` | yes |
| C54 | `notice.int.test.ts` `records adminLabel aluno on the booking and credit transactions` | yes |
| C55 | `home.int.test.ts` `hides the notice action after a notice is registered`; `student-home.test.ts` `hides the notice action once a notice is registered` | yes - notice action is hidden and the fixture's duck label now matches `availableSpots` |
| C56 | `makeups.int.test.ts` `lists only future AGENDADA occurrences with a free spot and eligibility`; `student-makeup.test.ts` `shows eligible classes with date time modality and spots` | yes |
| C57 | `makeups.int.test.ts` `offers only classes starting before at least one available credit expires` | yes |
| C58 | `makeups.int.test.ts` `creates a MAKEUP booking and occupies the spot` | yes |
| C59 | `makeup.test.ts` `selects the available valid credit that expires first`; `makeups.int.test.ts` `reserves the available credit that expires first` | yes |
| C60 | `makeup.test.ts` `builds the booking confirmation with date time and modality`; `makeups.int.test.ts` `exposes a new booking in home and calendar on next render`; `walk` `agendar reposição mostra data hora e modalidade e aparece na Home e no calendário` | yes - integration test now calls `getStudentHome` and `getStudentCalendar` and asserts the booking appears in both |
| C61 | `credits/services/__tests__/makeups.int.test.ts` `blocks the third makeup of the week for the student self service`; `student-area/services/__tests__/makeups.int.test.ts` `refuses a makeup in a week with two active makeups even with a credit` | yes |
| C62 | `credits/services/__tests__/makeups.int.test.ts` `counts only the makeups of the occurrence week`; `student-area/services/__tests__/makeups.int.test.ts` `allows a makeup in a week after two makeups in another week` | yes |
| C63 | `student-makeup-rules.int.test.ts` `refuses self-service on a date with an active fixed class or active booking`; `student-area/services/__tests__/makeups.int.test.ts` `refuses a makeup on a date with an active fixed class or booking` | yes |
| C64 | `student-makeup-rules.int.test.ts` `frees a date when the fixed class is cancelled or absent or the occurrence is cancelled or blocked` | yes |
| C65 | `credits/services/__tests__/makeups.int.test.ts` `lets the admin book a makeup beyond the weekly limit and on a day with another class` | yes |
| C66 | `makeup.test.ts` `maps raw makeup errors to clear student messages`; `student-area/services/__tests__/makeups.int.test.ts` `refuses each ineligible booking with a clear reason and no side effects` | yes |
| C67 | `student-area/__tests__/actions.int.test.ts` `refuses forged credit and class without changing booking spot or credits` | yes |
| C68 | `credits/services/__tests__/makeups.int.test.ts` `confirms one of two concurrent bookings with the same credit`; `student-makeup-rules.int.test.ts` `confirms at most one booking for the last spot or same-day duplicate` | yes |
| C69 | `makeup.test.ts` `returns the empty makeups reason for each blocking flag`; `student-area/services/__tests__/makeups.int.test.ts` `returns an empty flow with the blocking reason when no class is eligible`; `student-makeup.test.ts` `shows the blocking reason without a confirmation control when no class is eligible` | yes |
| C70 | `student-home.test.ts` `asks for confirmation before cancelling a makeup` | yes |
| C71 | `makeups.int.test.ts` `cancels a makeup at 24 hours or more and frees the spot` | yes |
| C72 | `makeups.int.test.ts` `returns the same credit with its original expiry after a 24h cancellation` | yes |
| C73 | `makeups.int.test.ts` `records FALTA and frees the spot when cancelling under 24 hours` | yes |
| C74 | `makeups.int.test.ts` `cancels the same credit with no new credit under 24 hours` | yes |
| C75 | `makeups.int.test.ts` `returns the credit at exactly 24 hours` | yes |
| C76 | `presentation.test.ts` `describes the returned and cancelled credit consequences`; `walk` `cancelar reposição mostra a consequência do crédito e atualiza Home calendário e créditos` | yes - feedback copy holds; updates covered by C82 and C94 |
| C77 | `student-home.test.ts` `keeps the makeup unchanged when the cancel dialog is dismissed` | yes |
| C78 | `booking-cancellations.int.test.ts` `refuses cancellation when the booking belongs to another student`; `refuses cancellation when the booking is not a makeup`; `student-area/services/__tests__/makeups.int.test.ts` `refuses foreign fixed inactive and started cancellations without changes` | yes |
| C79 | `student-area/services/__tests__/makeups.int.test.ts` `accepts only one of two concurrent student cancellations`; `student-makeup-rules.int.test.ts` `applies at most one effect to two concurrent makeup cancellations` | yes |
| C80 | `student-home.test.ts` `offers cancel only for makeup bookings` | yes |
| C81 | `calendar.test.ts` `orders upcoming ascending and history descending with labels`; `calendar.int.test.ts` `lists only the student's classes with labels and chronological order`; `student-calendar.test.ts` `renders upcoming and history with date, time, modality, type and status` | yes |
| C82 | `calendar.int.test.ts` `reflects notice booking and cancellation statuses on next render` | yes |
| C83 | `calendar.test.ts` `resolves cancelled, absent, presence and scheduled statuses`; `calendar.int.test.ts` `shows past classes without absence or cancellation as presence` | yes |
| C84 | `calendar.int.test.ts` `shows studio-cancelled classes as cancelled` | yes |
| C85 | `calendar.test.ts` `caps history at the 20 most recent past classes`; `calendar.int.test.ts` `returns at most 20 past classes newest first` | yes |
| C86 | `calendar.int.test.ts` `returns empty lists when the student has no classes`; `student-calendar.test.ts` `shows the empty calendar state` | yes |
| C87 | `credits.int.test.ts` `lists only own credits with effective status`; `student-credits.test.ts` `renders the five effective status labels` | yes - service test proves ownership by excluding a second student's credit; UI test proves the five status labels and removes the vacuous ownership assertion |
| C88 | `credits.int.test.ts` `shows a reserved credit whose makeup ended as Utilizado` | yes |
| C89 | `credits.int.test.ts` `marks an expired credit as Vencido and excludes it from available` | yes |
| C90 | `credits.int.test.ts` `shows available credit count and earliest expiry`; `student-credits.test.ts` `shows available count and earliest expiry` | yes |
| C91 | `credit-usage.int.test.ts` `returns the used occurrence date time and modality for a used credit`; `student-credits.test.ts` `shows the used class date and time` | yes |
| C92 | `credit-usage.int.test.ts` `returns source generation expiry and transaction history`; `student-credits.test.ts` `renders source, generation date, expiry date and transaction history` | yes |
| C93 | `student-credits.test.ts` `shows the credits empty state` | yes |
| C94 | `credits.int.test.ts` `refreshes credits after a credited notice, a makeup return and a studio cancellation` | yes |
| C95 | `student-profile.test.ts` `renders only the student's own name, phone, email, birth date, plan, enrollment date and fixed classes` | yes |
| C96 | `student-profile.test.ts` `has no editing controls or data-changing actions` | yes |
| C97 | `student-profile.test.ts` `shows nao informado or the matching empty state for missing data` | yes |

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| Home vacancy ducks double-count the linked student | `src/modules/student-area/services/home.ts:224` sets `own: noticeStatus === null`; `src/modules/bookings/services/composition.ts:58-64` already includes the lone active fixed student in `fixedCount`; `src/modules/ui/components/vacancy-ducks.tsx:63` adds `(own ? 1 : 0)` to `occupied`, so `fixedCount: 1, own: true, capacity: 8` renders 2 occupied and `aria-label="6 vagas livres de 8"` instead of the service's `availableSpots: 7`. A throwaway render of `StudentHomeView` at HEAD produced ducks `fixo, eu, 6 livre` and label `6 vagas livres de 8`. `captures/guide-home-aluno.running.png` visually shows the same 2-occupied/6-free state. | Treat `own` as styling one of the already-counted fixed occupants (for example subtract it from `fixedCount` when choosing duck states) or stop adding it to `occupied`; add a regression assertion tying the aria-label to the service's `availableSpots` (lone fixed student -> 7 free) and re-capture the running screen | e72e804 - `student-home-view.tsx` subtracts the student's own fixed seat from the black fixed ducks when `own` is true; regression in `student-home.test.ts` `styles the student's own fixed seat without occupying an extra vacancy`, `walk` asserts `7 vagas livres de 8`; recaptured running screens; `check_proofs.py` 161 pass, 0 fail |
| Home UI tests encode contradictory vacancy fixtures and mask the double count | `src/app/__tests__/student-home.test.ts:305-312` sets `fixedCount: 3, makeupCount: 1, availableSpots: 4, own: true`, while line 430 asserts `aria-label="3 vagas livres de 8"`; lines 475-480 set `fixedCount: 4, own: false, availableSpots: 3`, while line 499 asserts `aria-label="4 vagas livres de 8"`; the under-24 notice test reuses the default fixture and renders 3 free despite `availableSpots: 4`. These proofs stay green while the real screen over-counts occupancy. | Derive the expected label from the same composition/availableSpots values the service returns, use a realistic lone-student fixture, and assert occupied ducks equal `capacity - availableSpots`; update the C33/C37/C45/C48/C55 expectations and captures | e72e804 - fixed fixtures and assertions in `student-home.test.ts` (4 free for `availableSpots: 4`, 0 fixed + 1 own + 7 free for lone student) and updated `walk` occupancy check; `check_proofs.py` 161 pass, 0 fail |
| Proof artifact is stale and required screen evidence is missing | `proofs.md:3-6` records HEAD `02aed97`, Tree `clean` and `157 pass, 4 fail`, while actual HEAD is `4d7bda9` and `git status` shows four pre-existing dirty files; C33/C39/C45/C48 rows read `**not judged** (screens.md)` and `.specs/features/area-aluno/screens.md` does not exist. | Run `check_proofs.py area-aluno` again on a clean commit at HEAD after fixes and generate `screens.md` from the screens sub-agent for the binding captures | e72e804 - fresh `check_proofs.py area-aluno` at this commit reports 161 pass, 0 fail and clean tree; screens sub-agent wrote `screens.md` with both captures matching (0 rows differ) |
| C60's integration test does not verify Home or calendar next render | `src/modules/student-area/services/__tests__/makeups.int.test.ts:386-430` is named `exposes a new booking in home and calendar on next render` but only calls `listStudentBookings`, `listStudentCredits` and `getStudentMakeupOptions`; it never calls `getStudentHome` or `getStudentCalendar`. | Assert the new booking id appears in `getStudentHome(...).makeups` and `getStudentCalendar(...).upcoming` (and keep the existing booking/credit assertions) | e72e804 - `makeups.int.test.ts` now calls `getStudentHome` and `getStudentCalendar` and asserts the new booking id in `home.makeups` and `calendar.upcoming`; `check_proofs.py` 161 pass, 0 fail |
| C87 UI ownership assertion is vacuous | `src/app/__tests__/student-credits.test.ts:68-90` renders only credits with `studentId: "student-1"` and asserts `not.toContain("student-2")`; the string is absent from the rendered view even if foreign credits were passed, so the UI assertion does not prove filtering. | Pass a foreign credit through the view-model fixture or move the ownership assertion to the service-integrated page test; keep the service test that already checks a second student's credit is excluded | e72e804 - renamed UI test to `renders the five effective status labels`, removed the vacuous `student-2` assertion, asserts five rendered cards; ownership remains proven by the service integration test; `check_proofs.py` 161 pass, 0 fail |
