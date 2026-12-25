# Repaginação da Área do Aluno Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Spec**: `.specs/features/area-aluno-repaginacao/spec.md`
**Design**: `.specs/features/area-aluno-repaginacao/design.md`
**Status**: Approved
**Approved**: 2026-12-24 - user: "go!"
**Build**: `npm run build; npm run lint; npm test`
**Run domain**: `npx vitest run src/modules/student-area/domain/__tests__/calendar.test.ts src/modules/student-area/domain/__tests__/makeup.test.ts src/modules/student-area/domain/__tests__/presentation.test.ts --reporter=verbose`
**Run ui**: `npx vitest run src/modules/ui/__tests__/icon.test.ts src/app/__tests__/student-action-feedback.test.ts src/app/__tests__/student-page.test.ts src/app/__tests__/student-avatar-menu.test.ts src/app/__tests__/student-shell.test.ts src/app/__tests__/student-home.test.ts src/app/__tests__/student-credits.test.ts src/app/__tests__/student-profile.test.ts src/app/__tests__/student-makeup.test.ts src/app/__tests__/makeup-booking-action.test.ts src/app/__tests__/student-calendar.test.ts src/app/__tests__/student-calendar-date-picker.test.ts src/app/__tests__/student-calendar-nav.test.ts src/app/__tests__/student-calendar-card.test.ts src/app/__tests__/student-calendar-views.test.ts src/app/__tests__/student-calendar-view.test.ts --reporter=verbose`
**Run services**: `npx vitest run src/modules/student-area/services/__tests__/makeups.int.test.ts src/modules/student-area/services/__tests__/calendar.int.test.ts src/modules/student-area/services/__tests__/home.int.test.ts --reporter=verbose`
**Run brand**: `npx vitest run src/app/__tests__/brand-tokens.test.ts src/app/__tests__/brand-font.test.ts src/app/__tests__/brand-copy.test.ts src/modules/ui/__tests__/vacancy-ducks.test.ts src/app/__tests__/student-area-repagination.test.ts --reporter=verbose`
**Run build**: `npm run build; npm run lint; npm test`
**Run walk**: `node .specs/features/area-aluno-repaginacao/walk.mjs`

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: `vitest.config.ts` (`*.test.ts` = unit, `*.int.test.ts` = integration with disposable Postgres via Testcontainers), `README.md` (Docker required for integration; UI components are asserted as markup with `react-dom/server`), `package.json` (no component runner or Playwright dependency; browser walks use the existing `playwright-core` + local dev server precedent). Strong defaults applied for unguided layers.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------- | -------------------- | ---------------- | ----------- |
| Domain / business logic (URL resolution, calendar windows, labels, status, occupancy mapping, copy/error mapping) | unit | Every branch 1:1 with ALUV-11..22, 24..27, 35, 54, 59..64, 66, 68..69, 73..76; month clamps, invalid params, both notice time bands, own/non-own status and occupancy included/excluded cases | `src/modules/student-area/domain/__tests__/*.test.ts` | `Run domain` |
| UI components, pages and presentational views | unit (markup via `react-dom/server`) | Every state, landmark, label, aria attribute, active destination, dialog/feedback shape, empty/error/pending/read-only branch; no participant names in markup | `src/app/__tests__/*.test.ts`, `src/modules/ui/__tests__/*.test.ts` | `Run ui` |
| Services and read models (calendar agenda, windowed makeup options, Home extras) | integration (Postgres Testcontainers) | Every query path and new shape: complete studio agenda, own merge/dedupe, inactive/ended enrollments, arbitrary windows without 20-cap, option eligibility windows, all non-fixed booking types; existing rules remain green | `src/modules/student-area/services/__tests__/*.int.test.ts` | `Run services` |
| Routes and screens | e2e (browser walk against local dev server, existing `playwright-core` precedent) | Every student route and shell control at 320/360/390/768/1024/1280/1440, Dia/Semana/Mês, actions, confirmations, failures, feedback above bottom bar, captures for every screen state | `.specs/features/area-aluno-repaginacao/walk.mjs` | `Run walk` |
| Brand, copy and source guards | unit | Exact tokens/Outfit, neutral `aluno` voice, forbidden legacy copy absent, additive shared UI, admin/public unchanged surface, 76 criteria mapped to checks | `src/app/__tests__/*.test.ts` | `Run brand` |
| Database schema / migrations | none - no table, column, constraint or migration is added | Existing schema suite stays green; no new migration | `src/db/__tests__` | `npm test` |

## Gate Check Commands

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | After unit-only tasks | `npx vitest run <focused unit test files from the task> --reporter=verbose` |
| Full | After service/integration tasks | `npm test` |
| Build | After route, wiring, type-contract or cleanup tasks | `npm run build; npm run lint; npm test` |

---

## Execution Plan

Phases are ordered and run sequentially - each phase completes before the next begins, and tasks within a phase execute in order. Every arrow below is one declared `Depends on`.

```
Phase 1:  T2 -> T3
          T6 -> T7
          T4 -> T8
          T7 -> T8

Phase 2:  T5 -> T9
          T2 -> T10
          T2 -> T11
          T5 -> T11
          T2 -> T12
          T5 -> T12
          T6 -> T13
          T12 -> T13
          T3 -> T14
          T13 -> T14
          T3 -> T15
          T9 -> T15
          T10 -> T15
          T11 -> T15
          T3 -> T16
          T15 -> T16

Phase 3:  T1 -> T18
          T17 -> T18
          T18 -> T19
          T3 -> T20
          T3 -> T21
          T20 -> T21
          T3 -> T22
          T3 -> T23
          T22 -> T23

Phase 4:  T3 -> T25
          T4 -> T25
          T24 -> T25
          T4 -> T26
          T10 -> T26
          T11 -> T26
          T12 -> T26
          T4 -> T27
          T26 -> T27
          T4 -> T28
          T26 -> T28
          T4 -> T29
          T3 -> T30
          T25 -> T30
          T27 -> T30
          T28 -> T30
          T29 -> T30
          T3 -> T31
          T4 -> T31
          T8 -> T31
          T30 -> T31
          T8 -> T32
          T31 -> T32

Phase 5:  T14 -> T33
          T16 -> T33
          T18 -> T33
          T19 -> T33
          T21 -> T33
          T23 -> T33
          T30 -> T33
          T31 -> T33
          T32 -> T33
          T33 -> T34
```

---

## Task Breakdown

### T1: Add student navigation icons

**What**: Add the additive `home` and `perfil` icons to the existing icon registry, keeping every existing icon path and rendering rule unchanged.
**Where**: `src/modules/ui/components/icon.tsx`
**Depends on**: None
**Reuses**: existing `IconName`, `ICON_PATHS` and 20px stroke conventions
**Requirement**: ALUV-01, ALUV-02, ALUV-04, ALUV-46, ALUV-47, ALUV-55

**Done when**:

- [x] `home` and `perfil` are valid names and render an accessible 20px `currentColor` SVG with stroke matching the existing icon set
- [x] Existing icon names and markup are byte-for-byte unchanged in `src/modules/ui/__tests__/icon.test.ts`
- [x] Quick gate passes: `npx vitest run src/modules/ui/__tests__/icon.test.ts --reporter=verbose`
- [x] Test count: all existing icon tests plus the new icon assertions pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T2: Shared student action feedback provider

**What**: Create the page-scoped feedback context that stores a mutation result outside refreshable card subtrees and renders one shared `ActionFeedback` region.
**Where**: `src/app/(aluno)/aluno/student-action-feedback.tsx`
**Depends on**: None
**Reuses**: `src/modules/ui/components/action-feedback.tsx`
**Requirement**: ALUV-34, ALUV-43, ALUV-51, ALUV-65, ALUV-71, ALUV-72

**Done when**:

- [x] `StudentActionFeedbackProvider` renders its children plus exactly one `ActionFeedback` and exposes the reporting callback through context
- [x] `useStudentActionFeedback()` returns `null` outside a provider so pure/standalone clients keep local feedback fallback
- [x] Success and error report updates remain visible when the originating child unmounts after `router.refresh()`
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-action-feedback.test.ts --reporter=verbose`
- [x] Test count: provider rendering, fallback hook and report update cases pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T3: Student page frame

**What**: Create the shared `StudentPage` wrapper combining the feedback provider with the single vertical page rhythm used by every student screen.
**Where**: `src/app/(aluno)/aluno/student-page.tsx`
**Depends on**: T2
**Reuses**: T2 `StudentActionFeedbackProvider`
**Requirement**: ALUV-44, ALUV-45, ALUV-46, ALUV-50

**Done when**:

- [x] `StudentPage` wraps children in the shared `flex min-w-0 flex-col gap-7` rhythm and the feedback provider
- [x] The shell remains the only horizontal padding/max-width owner; the page wrapper introduces no nested scroll container and no second `main`
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-page.test.ts src/app/__tests__/student-action-feedback.test.ts --reporter=verbose`
- [x] Test count: layout/provider markup plus no-scroll assertions pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T4: Student calendar pure domain contract

**What**: Extend the student calendar domain with pure URL/window/period helpers, labels, status rules, availability/own/class indicator formatters, occupancy-to-duck mapping and notice-message support, while keeping legacy exports temporarily so this task has a green gate.
**Where**: `src/modules/student-area/domain/calendar.ts`
**Depends on**: None
**Reuses**: `src/modules/bookings/domain/calendar.ts` (`resolveCalendarWindow`, `weekStartOf`, `weekEndOf`, `monthBoundsOf`, `monthGridDates`), `src/modules/classes/domain/occurrences.ts`, existing `resolveCalendarStatus` and `src/modules/student-area/domain/presentation.ts`
**Requirement**: ALUV-11, ALUV-12, ALUV-13, ALUV-14, ALUV-15, ALUV-16, ALUV-17, ALUV-18, ALUV-19, ALUV-20, ALUV-22, ALUV-24, ALUV-25, ALUV-26, ALUV-27, ALUV-35, ALUV-59, ALUV-61, ALUV-62, ALUV-63, ALUV-66, ALUV-68, ALUV-69, ALUV-73, ALUV-74, ALUV-75

**Done when**:

- [x] `resolveStudentCalendarParams` resolves bare/invalid `view`/`data` to `Semana` on `todayInStudio()` and valid values to the matching window; `buildStudentCalendarHref` and `shiftStudentCalendarDate` cover ±1 day, ±7 days, ±1 month and month-end clamping (including 31st to a shorter month and year boundaries)
- [x] `formatStudentCalendarPeriod`, `studentOwnTypeLabel` (`Fixa`/`Aula extra`), own/non-own status labels, singular/plural indicators (`1 turma com vaga`, `N turmas com vaga`, `1 sua aula`, `N suas aulas`, `1 aula`, `N aulas`) cover every branch
- [x] `occupancyDuckProps` subtracts one from the matching owned bin and passes `own` when the student is included; it leaves aggregate counts untouched with `own=false` when excluded/cancelled/foreign
- [x] The notice-message helper covers both at-least-24h credit and under-24h no-credit bands
- [x] Named tests used by checks C11, C14 and C16 cover every case above, and legacy tests remain green
- [x] Quick gate passes: `npx vitest run src/modules/student-area/domain/__tests__/calendar.test.ts --reporter=verbose`
- [x] Test count: all existing calendar domain tests plus the new branch cases pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T5: Student copy and credit feedback messages

**What**: Update the student-area presentation copy to `Aula extra`/`Agendar` and expose one shared `noticeRegisteredMessage` helper for Home and calendar notices.
**Where**: `src/modules/student-area/domain/presentation.ts`
**Depends on**: None
**Reuses**: `absenceCreditExpiresAt`, `formatDayMonth`, `formatLongDate`, `hourLabel` and existing credit wording
**Requirement**: ALUV-32, ALUV-34, ALUV-43, ALUV-54, ALUV-60, ALUV-61, ALUV-64, ALUV-76

**Done when**:

- [x] `makeupBookedMessage` returns `Aula extra agendada para <date>, às <time> - <modality>.`
- [x] `cancelMakeupFeedback` preserves all credit return/no-credit/late branches while saying `Aula extra cancelada` and keeping `crédito de reposição` wording where allowed
- [x] `noticeRegisteredMessage` returns the existing at-least-24h credit message and under-24h no-credit message without exposing raw enums
- [x] Quick gate passes: `npx vitest run src/modules/student-area/domain/__tests__/presentation.test.ts --reporter=verbose`
- [x] Test count: all existing presentation tests plus both notice bands and booked/cancel copy cases pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T6: Student makeup empty and error copy

**What**: Replace student-visible `Reposição`/`repor` terminology in makeup empty/error messages with `Aula extra`/`Agendar aula`, preserving every eligibility reason and raw error mapping.
**Where**: `src/modules/student-area/domain/makeup.ts`
**Depends on**: None
**Reuses**: existing `emptyMakeupReason` flag priority and `mapStudentMakeupError` internal compatibility matching
**Requirement**: ALUV-32, ALUV-41, ALUV-42, ALUV-54, ALUV-63, ALUV-68, ALUV-69, ALUV-76

**Done when**:

- [x] Every `MAKEUP_EMPTY_MESSAGES` value and `STUDENT_MAKEUP_ERROR_MESSAGES` value uses neutral student wording and `Aula extra`/`Agendar aula`; only allowed `crédito de reposição` credit wording remains
- [x] Internal raw error matching still detects existing server/database phrases and maps each to its explicit user message
- [x] `ALUV-76` copy assertions in `src/app/__tests__/student-area-repagination.test.ts` remain satisfied by these constants
- [x] Quick gate passes: `npx vitest run src/modules/student-area/domain/__tests__/makeup.test.ts --reporter=verbose`
- [x] Test count: all existing makeup domain tests plus updated message/mapping branch cases pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T7: Windowed makeup option eligibility

**What**: Refactor the internal makeup options collector to accept a date window and export `getStudentMakeupOptionsInWindow`, without changing the public `getStudentMakeupOptions` result shape or any credit/booking rule.
**Where**: `src/modules/student-area/services/makeups.ts`
**Depends on**: T6
**Reuses**: existing `listActiveSlots`, `getComposition`, `listStudentCredits`, `selectEarliestValidCredit`, weekly/day limits and `bookMakeupAsStudent`
**Requirement**: ALUV-21, ALUV-52, ALUV-68, ALUV-69, ALUV-73, ALUV-76

**Done when**:

- [x] `getStudentMakeupOptions` preserves its current contract, reason priority and option ordering
- [x] `getStudentMakeupOptionsInWindow(db, studentId, window, now)` returns only eligible options inside the intersection of the requested window and `[todayInStudio(now), latest credit expiry]`, returning empty quickly outside that range
- [x] Integration cases cover no credit, past/out-of-expiry windows, eligible future window, weekly limit, same-day active class, full occurrence and unavailable/cancelled occurrences
- [x] Full gate passes: `npm test`
- [x] Test count: existing `makeups.int.test.ts` tests plus the new window cases pass; no test removed or skipped

**Tests**: integration
**Gate**: full

---

### T8: Sanitized full-studio agenda read model

**What**: Replace the old 20-class own-only calendar reader with `getStudentCalendarAgenda` over the selected Dia/Semana/Mês window: load studio occurrences, own bookings/enrollments and windowed makeup options, merge/dedupe/tag statuses/occupancy/actions, and return only sanitized aggregate data.
**Where**: `src/modules/student-area/services/calendar.ts`
**Depends on**: T4, T7
**Reuses**: `listOccurrences`, `getComposition`, `getOccurrenceComposition`, `getStudentMakeupOptionsInWindow`, `todayInStudio`, `occurrenceDates`, `addDays`, `resolveCalendarStatus`, existing action eligibility rules
**Requirement**: ALUV-17, ALUV-18, ALUV-19, ALUV-20, ALUV-21, ALUV-22, ALUV-23, ALUV-24, ALUV-25, ALUV-26, ALUV-27, ALUV-28, ALUV-35, ALUV-59, ALUV-60, ALUV-61, ALUV-62, ALUV-63, ALUV-64, ALUV-65, ALUV-68, ALUV-69, ALUV-70, ALUV-71, ALUV-72, ALUV-73, ALUV-74, ALUV-75

**Done when**:

- [x] `listOccurrences` runs first over the requested window; only sanitized fields (`key`, slot, date, times, modality, capacity, session status, aggregate counts and `availableSpots`) leave the service, with no participant names, identities, notices or other students' data
- [x] All active studio slots in the window are returned; own occurrences from active/inactive fixed enrollments and every booking type/status are merged by `classSlotId|date` with deterministic de-duplication and ordering; ended fixed enrollments add no future occurrences and far past/future windows have no 20-class limit
- [x] Own status uses existing `resolveCalendarStatus`/own labels (`Fixa`/`Aula extra`, `Agendada`/`Presença`/`Cancelada`/`Falta`); non-own occurrences use `Agendada`/`Bloqueada`/`Cancelada`; blocked/studio-cancelled own occurrences become `Cancelada` with Month own indication retained
- [x] Occupancy is computed from aggregate composition, including virtual own history and included/excluded own duck handling, with accessible vacancy summary data and no identities
- [x] Dia action fields are populated only under existing rules: future `FIXED` eligible notice, already-registered disabled notice state/message, future active `MAKEUP` `Agendada` cancellation, and option map attached to matching card; other booking types have no cancellation and ineligible days expose no options
- [x] Errors from occurrence, own-data or option reads propagate so the page can render the explicit error/retry state instead of an empty period
- [x] Integration tests replace the old 20-cutoff assertions with complete-studio, merge/dedupe, ended-enrollment, far-window, occupancy/no-names, status, notice/action, option-indicator and failure-propagation cases
- [x] Full gate passes: `npm test`
- [x] Test count: rewritten `calendar.int.test.ts` covers every listed case and adds the new branches; no existing relevant test is silently removed or skipped

**Tests**: integration
**Gate**: full

---

### T9: Home extras query for all non-fixed bookings

**What**: Extend the Home read model so `makeups` contains all future active non-fixed bookings of type `MAKEUP`, `EXPERIMENTAL` or `SINGLE` with `bookingType`, ordered chronologically, and reuse the shared notice message helper.
**Where**: `src/modules/student-area/services/home.ts`
**Depends on**: T5
**Reuses**: existing student/credits/fixed-composition queries, `noticeRegisteredMessage`, `studioDateTimeToInstant`
**Requirement**: ALUV-30, ALUV-32, ALUV-34, ALUV-35, ALUV-52, ALUV-76

**Done when**:

- [x] `UpcomingMakeup` includes `bookingType: "MAKEUP" | "EXPERIMENTAL" | "SINGLE"`; the query returns only `ATIVA` bookings with `sessionStatus === "AGENDADA"` and future start in chronological order
- [x] Fixed-class notice messages come from the shared domain helper with both bands unchanged
- [x] Integration cases cover each extra type, inactive/cancelled/past/blocked exclusions, chronological ordering and empty extras
- [x] Full gate passes: `npm test`
- [x] Test count: existing `home.int.test.ts` tests plus the new booking-type/exclusion cases pass; no test removed or skipped

**Tests**: integration
**Gate**: full

---

### T10: Notice action with persistent feedback

**What**: Wire `NoticeAction` to report its success/error state to the page feedback provider before refreshing, while preserving the existing confirmation, hidden fields, pending guard, error mapping and local fallback.
**Where**: `src/app/(aluno)/aluno/notice-action.tsx`
**Depends on**: T2
**Reuses**: `notifyFixedAbsenceAction`, `NoticeActionView`, `ConfirmDialog`, `ActionFeedback`, `useStudentActionFeedback`
**Requirement**: ALUV-31, ALUV-34, ALUV-59, ALUV-60, ALUV-61, ALUV-62, ALUV-65

**Done when**:

- [x] Confirmation remains required before calling the action; dismiss never submits; pending disables the confirm button
- [x] When a provider exists, the success/error feedback is reported before `router.refresh()` and the provider owns the visible feedback; standalone view tests still show local feedback
- [x] The pure view copy/states and error feedback remain unchanged except for provider delegation
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-home.test.ts src/app/__tests__/student-action-feedback.test.ts --reporter=verbose`
- [x] Test count: existing Home/notice tests plus provider delegation cases pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T11: Cancel extra action and copy

**What**: Update `CancelMakeupAction`/`CancelMakeupActionView` to the `Cancelar aula extra` terminology and report mutation feedback through the page provider while keeping confirmation, action payload and refresh behavior.
**Where**: `src/app/(aluno)/aluno/cancel-makeup-action.tsx`
**Depends on**: T2, T5
**Reuses**: `cancelMakeupAction`, `ConfirmDialog`, `ActionFeedback`, `useStudentActionFeedback`
**Requirement**: ALUV-23, ALUV-24, ALUV-25, ALUV-32, ALUV-34, ALUV-63, ALUV-64, ALUV-65, ALUV-76

**Done when**:

- [x] Trigger/title read `Cancelar aula extra`, confirmation remains `Confirmar cancelamento`, cancel label is `Manter aula extra` and consequence keeps credit wording
- [x] Success uses `Aula extra cancelada` message from T5; failure preserves mapped error in `role="alert"`; pending disables confirm
- [x] Provider delegation survives the action control disappearing after refresh; local fallback remains for isolated pure-view tests
- [x] Update `src/app/__tests__/student-home.test.ts` and `src/app/__tests__/student-makeup.test.ts` copy/trigger assertions to the new labels and verify action wiring
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-home.test.ts src/app/__tests__/student-makeup.test.ts --reporter=verbose`
- [x] Test count: all updated cancellation/feedback tests pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T12: Shared makeup booking action component

**What**: Add the pure confirmation view and client action component shared by `/aluno/repor` and eligible Dia cards, using the exact `Agendar aula` dialog, credit consequence, pending guard, feedback reporting and refresh.
**Where**: `src/app/(aluno)/aluno/repor/makeup-booking-action.tsx`
**Depends on**: T2, T5
**Reuses**: `bookMakeupAction`, `ConfirmDialog`, `ActionFeedback`, `useStudentActionFeedback`, `makeupBookedMessage`
**Requirement**: ALUV-28, ALUV-30, ALUV-31, ALUV-32, ALUV-33, ALUV-43, ALUV-51, ALUV-68, ALUV-70, ALUV-71, ALUV-72, ALUV-76

**Done when**:

- [x] `MakeupBookingActionView` renders a hidden form with `classSlotId`/`date`/`creditId`, trigger `Agendar`, title `Agendar aula`, body `Você usará 1 crédito para agendar esta aula. Deseja confirmar?`, `Confirmar agendamento` and `Voltar`
- [x] `MakeupBookingAction` calls the existing `bookMakeupAction` only on confirm, disables confirm while pending, reports mapped errors/success to the provider (or local fallback) and calls `router.refresh()` on success without changing URL
- [x] Multiple action instances use deterministic unique form/dialog ids so cards and `/aluno/repor` options do not collide
- [x] Markup tests cover confirmation exact copy, unsubmitted dismiss, pending/disabled, success message `Aula extra agendada para ...`, failure error and provider delegation
- [x] Quick gate passes: `npx vitest run src/app/__tests__/makeup-booking-action.test.ts --reporter=verbose`
- [x] Test count: all listed pure/action cases pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T13: `/aluno/repor` options view with shared action

**What**: Refactor the makeup booking view to use the shared `MakeupBookingAction` per option, keep date grouping and spots wording, and apply the repaginated light-list layout without duplicating actions.
**Where**: `src/app/(aluno)/aluno/repor/makeup-booking.tsx`
**Depends on**: T6, T12
**Reuses**: `MakeupBookingAction`, `groupMakeupOptionsByDate`, existing `MakeupOption`/`spotsLabel` behavior
**Requirement**: ALUV-41, ALUV-42, ALUV-43, ALUV-45, ALUV-46, ALUV-68, ALUV-70, ALUV-76

**Done when**:

- [x] Options remain grouped by date with time, modality, free/total spots and one `Agendar` action per option using T12; no separate duplicate booking form/state remains
- [x] Empty state uses `Nenhuma aula disponível para agendar` plus the supplied reason and renders no confirmation control
- [x] `MakeupBookingView` remains a pure testable export with the new `Aula extra`/`Agendar` labels; update `src/app/__tests__/student-makeup.test.ts` expectations and action-wiring assertions
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-makeup.test.ts src/app/__tests__/makeup-booking-action.test.ts --reporter=verbose`
- [x] Test count: all updated grouping/empty/dialog/feedback tests pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T14: Repaginate `/aluno/repor` route

**What**: Wire `/aluno/repor` through `StudentPage` and the shared admin `PageHeader`/`StatePanel`, with `Agendar aula` header, description, return link and read-error retry.
**Where**: `src/app/(aluno)/aluno/repor/page.tsx`
**Depends on**: T3, T13
**Reuses**: `getStudentMakeupOptions`, `requireStudentPageActor`, `PageHeader`, `StatePanel`, `StudentPage`
**Requirement**: ALUV-41, ALUV-42, ALUV-43, ALUV-44, ALUV-45, ALUV-52, ALUV-76

**Done when**:

- [x] Header has one `h1` `Agendar aula`, description `Escolha uma aula com vaga livre para usar um crédito.`, shared page spacing/panels and `Voltar para a Home` link
- [x] Empty options show the empty state without confirmation; read failure shows an error state with retry to `/aluno/repor` and no internal message
- [x] Update `src/app/__tests__/student-makeup.test.ts` page assertions for title, description, layout, empty state and error retry; add walk assertions for `/aluno/repor` options, confirmation, feedback and empty/error states
- [x] Build gate passes: `npm run build; npm run lint; npm test`
- [x] Test count: all updated page markup tests pass and the walk scenarios are recorded for T34; no test removed or skipped

**Tests**: e2e
**Gate**: build

---

### T15: Repaginate student Home view

**What**: Replace the guide-style Home composition with `StudentPage` + `PageHeader`, light panels/list rows, the credits summary, fixed classes with ducks/notice states, and the conditional `Aulas extras agendadas` section using `Aula extra`/`Agendar`.
**Where**: `src/app/(aluno)/aluno/student-home-view.tsx`
**Depends on**: T3, T9, T10, T11
**Reuses**: `PageHeader`, `VacancyDucks`, `Chip`, `NoticeAction`, `CancelMakeupAction`, `makeupBookedMessage` labels, existing Home presentation helpers
**Requirement**: ALUV-29, ALUV-30, ALUV-31, ALUV-32, ALUV-33, ALUV-34, ALUV-44, ALUV-45, ALUV-46, ALUV-54, ALUV-76

**Done when**:

- [x] Home header title includes the student's name and description `Suas aulas, créditos e aulas extras.`; sections use light `--pena` panels, `--linha` separators and shared spacing instead of oversized greeting/full-width black rules
- [x] Credits panel preserves available count, expiry hint rules, zero-credit state and `Agendar` link only while `canBook`; fixed classes preserve chronology, fields, 8 ducks with own highlight, notice messages/disabled state and empty state
- [x] `Aulas extras agendadas` renders only when `makeups.length > 0`, lists all future non-fixed `bookingType` entries with date/time/modality/`Aula extra`, offers `Cancelar aula extra` only for `MAKEUP`, and omits the section/mascot/empty state entirely when none exist
- [x] Update `src/app/__tests__/student-home.test.ts` composition, copy, conditional-section, action and feedback assertions; remove legacy `Repor`/`Reposições marcadas` expectations
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-home.test.ts --reporter=verbose`
- [x] Test count: all updated Home states plus new conditional extras/type cases pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T16: Student Home route error state

**What**: Wire the Home route's read-error branch through `StudentPage` and the shared header/state so failure remains distinct from empty and retries `/aluno` without raw error text.
**Where**: `src/app/(aluno)/aluno/page.tsx`
**Depends on**: T3, T15
**Reuses**: `getStudentHome`, `requireStudentPageActor`, `StudentPage`, `PageHeader`, `StatePanel`
**Requirement**: ALUV-29, ALUV-34, ALUV-35, ALUV-44, ALUV-45, ALUV-52

**Done when**:

- [x] Read failure renders `StudentPage` + error `StatePanel` with title `Não foi possível carregar sua Home` and retry `href="/aluno"`; no internal error or empty composition leaks
- [x] Success continues passing the session actor fallback name and all Home data unchanged
- [x] Update `src/app/__tests__/student-home.test.ts` route error/header assertions; add walk assertions for Home loading, error/retry and refresh after notice/cancel
- [x] Build gate passes: `npm run build; npm run lint; npm test`
- [x] Test count: route markup tests pass; no test removed or skipped

**Tests**: e2e
**Gate**: build

---

### T17: Student avatar account menu

**What**: Create the compact-header avatar button and native dialog account menu showing the student's name/initials and `Sair`, with focus containment, close controls, backdrop/Escape close and focus return.
**Where**: `src/app/(aluno)/aluno/student-avatar-menu.tsx`
**Depends on**: None
**Reuses**: existing dialog focus helper/pattern from `src/modules/ui/components/more-menu.tsx` and `dialog-focus`, `Button` and existing logout form action pattern
**Requirement**: ALUV-02, ALUV-03, ALUV-08, ALUV-46, ALUV-47, ALUV-48, ALUV-49, ALUV-54

**Done when**:

- [x] Trigger has initials, accessible label, `aria-haspopup="dialog"`, `aria-controls` and 44px minimum target; opens a native `<dialog>` containing the student's full name (truncated safely) and `Sair` only, with no `Mais` label
- [x] Focus is contained while open, `Escape`/close/backdrop close the dialog and return focus to the trigger; pending/navigation safety preserved and no reduced-motion transition added
- [x] The logout form submits the passed existing action and redirects to `/login`
- [x] Unit markup tests cover trigger/dialog attributes, name truncation-safe classes, close button and logout form; walk assertions cover keyboard focus trap, Escape/backdrop/close and focus return
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-avatar-menu.test.ts --reporter=verbose`
- [x] Test count: all menu markup/action cases pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T18: Admin-pattern student shell

**What**: Rebuild `StudentShell` with the admin shell dimensions/pattern: desktop sidebar at 1024px+, compact mobile header with avatar menu, bottom navigation below 1024px, and shared active-destination model with icons and logout footer.
**Where**: `src/app/(aluno)/aluno/student-shell.tsx`
**Depends on**: T1, T17
**Reuses**: admin shell classes/dimensions from `src/app/(admin)/layout.tsx` and `admin-navigation.tsx`, `StudentAvatarMenu`, `Icon`, existing `STUDENT_NAV` exports/`isStudentNavActive`
**Requirement**: ALUV-01, ALUV-02, ALUV-03, ALUV-04, ALUV-05, ALUV-06, ALUV-07, ALUV-08, ALUV-10, ALUV-44, ALUV-46, ALUV-47, ALUV-48, ALUV-53, ALUV-54, ALUV-55

**Done when**:

- [x] At >=1024px: 232px sidebar with Yogue-se wordmark, four destinations with icons, footer initials/name/`Sair`, and no bottom bar/desktop top navigation; below 1024px: 60px compact header with wordmark/avatar and 72px bottom bar with four icon destinations, no sidebar/top destination list
- [x] One active-destination model marks nested `/aluno/calendario`, `/aluno/creditos`, `/aluno/perfil` and `/aluno/repor` under the expected destination with `aria-current="page"` and visual active state in the visible navigation
- [x] `Sair` submits the existing logout action from sidebar and avatar menu; layout guard states remain intact (anonymous/admin/pending password/no-student) and no-student state renders no student navigation/data
- [x] Main content uses the admin 1440px container/mobile-safe bottom padding; long names truncate; all targets min 44px; no nested scroll; reduced motion respected
- [x] Update `src/app/__tests__/student-shell.test.ts` for the new shell/dimensions/classes, active nested routes, guard shapes and logout; include named tests for C4/C7/C9/C10-style assertions where applicable
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-shell.test.ts --reporter=verbose`
- [x] Test count: all shell/layout/nav tests pass after updating legacy top-bar expectations; no unrelated test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T19: Student loading state inside shell

**What**: Adjust the student loading fallback so `Respirando fundo…` announces with `role="status"` inside the shell without nested `main`, horizontal overflow or obscured last controls.
**Where**: `src/app/(aluno)/aluno/loading.tsx`
**Depends on**: T18
**Reuses**: existing loading copy and shell container
**Requirement**: ALUV-08, ALUV-09, ALUV-57

**Done when**:

- [x] Loading markup is a non-overflowing status region inside the shell (no nested `main`), preserving exact `Respirando fundo…` copy and `role="status"`
- [x] Existing loading assertions in `src/app/__tests__/student-shell.test.ts` pass and assert the shell integration
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-shell.test.ts --reporter=verbose`
- [x] Test count: loading markup/status tests pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T20: Repaginate Meus créditos view

**What**: Restyle the credits screen in the shared admin page language while preserving every credit status label, summary count/expiry hint, source/date/usage/transaction field and empty state.
**Where**: `src/app/(aluno)/aluno/creditos/student-credits-view.tsx`
**Depends on**: T3
**Reuses**: `StudentPage`, `PageHeader`, `StatePanel`, `CreditCard` data helpers, `creditStatusLabel`, `creditSourceLabel`, `creditTransactionLabel`, `formatGradeDate`, `formatLongDate`
**Requirement**: ALUV-36, ALUV-37, ALUV-44, ALUV-45, ALUV-46, ALUV-48, ALUV-53

**Done when**:

- [x] Screen has one `h1` `Meus créditos`, `PageHeader`, light `--pena` panels/rows with `--linha` separators, shared spacing and every existing credit field/status/history preserved
- [x] Empty state remains distinct and shows the existing copy without error retry; error branch is owned by the route task
- [x] Update `src/app/__tests__/student-credits.test.ts` markup/composition assertions for the new admin pattern while keeping every data assertion
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-credits.test.ts --reporter=verbose`
- [x] Test count: all status/data/empty/error tests pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T21: Meus créditos route error state

**What**: Wire the credits page read-error branch through `StudentPage`/`PageHeader` and the shared error state with retry to `/aluno/creditos`.
**Where**: `src/app/(aluno)/aluno/creditos/page.tsx`
**Depends on**: T3, T20
**Reuses**: `getStudentCreditsView`, `requireStudentPageActor`, `StudentPage`, `PageHeader`, `StatePanel`
**Requirement**: ALUV-36, ALUV-37, ALUV-44, ALUV-45, ALUV-52

**Done when**:

- [x] Read failure renders a distinct error state with `Tentar de novo` linking `/aluno/creditos`, no raw error and no empty-credit copy
- [x] Existing successful data pass-through remains unchanged
- [x] Update `src/app/__tests__/student-credits.test.ts` page error/header assertions; add walk assertions for credits header/panels/status/history and error/retry
- [x] Build gate passes: `npm run build; npm run lint; npm test`
- [x] Test count: all credits page tests pass; no test removed or skipped

**Tests**: e2e
**Gate**: build

---

### T22: Repaginate Meu perfil view

**What**: Restyle the read-only profile screen in the shared admin page/panel pattern while preserving every personal field, `não informado` fallback, plan data and active fixed-classes empty state.
**Where**: `src/app/(aluno)/aluno/perfil/student-profile-view.tsx`
**Depends on**: T3
**Reuses**: `StudentPage`, `PageHeader`, existing date/hour formatting and profile types
**Requirement**: ALUV-38, ALUV-39, ALUV-44, ALUV-45, ALUV-46, ALUV-53

**Done when**:

- [x] One `h1` `Meu perfil`, `PageHeader`, light panels for `Seus dados` and `Aulas fixas ativas` with shared rhythm/separators and every field/fallback/empty state preserved
- [x] No `input`, `select`, `textarea` or editing action is rendered and no other student's data can appear
- [x] Update `src/app/__tests__/student-profile.test.ts` markup/composition/no-controls assertions
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-profile.test.ts --reporter=verbose`
- [x] Test count: all profile read-only/fallback/empty tests pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T23: Meu perfil route error state

**What**: Wire profile read failures through `StudentPage`/`PageHeader` and the shared error state with retry to `/aluno/perfil`.
**Where**: `src/app/(aluno)/aluno/perfil/page.tsx`
**Depends on**: T3, T22
**Reuses**: `getStudentProfile`, `requireStudentPageActor`, `StudentPage`, `PageHeader`, `StatePanel`
**Requirement**: ALUV-38, ALUV-40, ALUV-44, ALUV-45, ALUV-52

**Done when**:

- [x] Read failure or `!result.ok` renders the distinct error state with retry `href="/aluno/perfil"` and no raw error
- [x] Success continues passing only the allowed profile fields
- [x] Update `src/app/__tests__/student-profile.test.ts` page error/header assertions; add walk assertions for profile fields, read-only absence and error retry
- [x] Build gate passes: `npm run build; npm run lint; npm test`
- [x] Test count: all profile page tests pass; no test removed or skipped

**Tests**: e2e
**Gate**: build

---

### T24: Calendar date picker control

**What**: Create the student-native date picker form that keeps `view` and submits `data` to `/aluno/calendario` with a 44px touch target and accessible label.
**Where**: `src/app/(aluno)/aluno/calendario/student-calendar-date-picker.tsx`
**Depends on**: None
**Reuses**: admin date-picker visual pattern from `src/app/(admin)/grade/calendar-date-picker.tsx`, native `<input type="date">`
**Requirement**: ALUV-12, ALUV-13, ALUV-15, ALUV-46, ALUV-47, ALUV-52

**Done when**:

- [x] Picker is a GET form to `/aluno/calendario` with hidden `view` and date `name="data"`, visible current date label, `aria-label="Data"` and accessible 44px target
- [x] Selecting a date submits once and URL updates `view`+`data`; no client-side mutation/no nested scroll/no stale uncontrolled value after server date changes
- [x] Markup tests cover form action, hidden view, input attributes, label and min target classes
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-calendar-date-picker.test.ts --reporter=verbose`
- [x] Test count: all picker attribute/form tests pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T25: Calendar navigation and header chrome

**What**: Build the student calendar navigation chrome: admin-style `PageHeader` with period description and `Hoje`, Dia/Semana/Mês tabs, previous/next arrows and date picker, all driven by the pure URL contract.
**Where**: `src/app/(aluno)/aluno/calendario/student-calendar-nav.tsx`
**Depends on**: T3, T4, T24
**Reuses**: `PageHeader`, `Icon`, `StudentCalendarDatePicker`, `buildStudentCalendarHref`, `formatStudentCalendarPeriod`, `shiftStudentCalendarDate`
**Requirement**: ALUV-11, ALUV-12, ALUV-13, ALUV-14, ALUV-15, ALUV-16, ALUV-22, ALUV-24, ALUV-26, ALUV-44, ALUV-46, ALUV-47, ALUV-48

**Done when**:

- [x] Header shows one `h1` `Meu calendário`, period context, `Hoje`, and the three tabs with active `aria-current`; arrows use view-specific shift and the date picker keeps view
- [x] All controls are at least 44px, preserve query links and do not cause horizontal overflow or nested scroll
- [x] Markup tests assert exact links, previous/next shifts including month/day/week, active tab and date picker presence; walk covers controls at all viewports
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-calendar-nav.test.ts --reporter=verbose`
- [x] Test count: all nav/header/link tests pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T26: Calendar occurrence card and occupancy

**What**: Create the shared occurrence card/row presentation for own and other studio occurrences with accent/neutral styling, status/type labels, occupancy ducks/accessible vacancy summary, and Day-only action controls/in-card `Agendar`.
**Where**: `src/app/(aluno)/aluno/calendario/student-calendar-card.tsx`
**Depends on**: T4, T10, T11, T12
**Reuses**: `VacancyDucks`, `Chip`, `Icon`, `NoticeAction`, `CancelMakeupAction`, `MakeupBookingAction`, `NoticeActionView`/registered state message, T4 labels/occupancy mapping
**Requirement**: ALUV-18, ALUV-19, ALUV-20, ALUV-21, ALUV-28, ALUV-30, ALUV-31, ALUV-32, ALUV-34, ALUV-35, ALUV-59, ALUV-60, ALUV-61, ALUV-62, ALUV-63, ALUV-64, ALUV-65, ALUV-67, ALUV-68, ALUV-69, ALUV-70, ALUV-71, ALUV-72, ALUV-74, ALUV-75, ALUV-76

**Done when**:

- [x] Day variant shows date context, start time, modality, own/non-own status label, `Fixa`/`Aula extra` when own, aggregate `VacancyDucks` with accessible `N vagas livres de M` and no participant names/identities
- [x] Week compact variant shows time, modality, status, own type label and ducks when applicable; no action controls ever render in Week/Month variants
- [x] Own cards use accent `--pessego` + black border; non-own studio cards use neutral `--pena` + `--linha`; Day action eligibility renders `Avisar que não vou` (with confirmation), disabled `Aviso registrado` + message, `Cancelar aula extra` (MAKEUP only), and in-card `Agendar` with shared confirmation; no separate booking list/section is present
- [x] Ineligible/past/blocked/non-own/extra cards render no notice control; experimental/single extras render no cancel control; days without eligible options render no `Agendar`
- [x] Markup tests cover both own/non-own, all labels/statuses, duck aria, all eligible/ineligible action branches and no participant names; walk verifies responsive layout and feedback placement
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-calendar-card.test.ts --reporter=verbose`
- [x] Test count: all card variant/occupancy/action tests pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T27: Calendar Dia view

**What**: Compose the Dia vertical agenda view from ordered occurrence cards with a clear empty state and no separate booking section.
**Where**: `src/app/(aluno)/aluno/calendario/student-calendar-day.tsx`
**Depends on**: T4, T26
**Reuses**: `StudentCalendarCard`, `StatePanel`, day data from T8
**Requirement**: ALUV-18, ALUV-19, ALUV-20, ALUV-21, ALUV-22, ALUV-23, ALUV-27, ALUV-28, ALUV-29, ALUV-59, ALUV-60, ALUV-61, ALUV-62, ALUV-63, ALUV-64, ALUV-65, ALUV-66, ALUV-67, ALUV-68, ALUV-69, ALUV-70, ALUV-71, ALUV-72, ALUV-74, ALUV-75

**Done when**:

- [x] Dia renders all studio occurrences ordered by start time/key with full card fields, eligible direct `Agendar` and no booking list outside cards; when empty shows a clear `Nenhuma aula neste dia` state without hiding any navigation controls
- [x] Day controls reuse existing actions/confirmations and keep `view=dia&data` via client refresh; no Week/Month action controls exist
- [x] Markup tests cover populated/empty day, ordering, eligible vs ineligible options, full-studio cards and action references; walk covers Day at mobile/desktop and mutation paths
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-calendar-views.test.ts --reporter=verbose`
- [x] Test count: all Dia markup/order/empty cases pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T28: Calendar Semana view

**What**: Compose the Semana view as a seven-column Monday-Sunday desktop grid with compact cards/day links and, below 1024px, a seven-day chooser with total/own counts and discreet availability indicators.
**Where**: `src/app/(aluno)/aluno/calendario/student-calendar-week.tsx`
**Depends on**: T4, T26
**Reuses**: `StudentCalendarCard` compact variant, `buildStudentCalendarHref`, indicator formatters from T4, `MONTH_WEEKDAY_LABELS`/week date helpers
**Requirement**: ALUV-18, ALUV-19, ALUV-20, ALUV-21, ALUV-24, ALUV-25, ALUV-66, ALUV-67, ALUV-73, ALUV-74, ALUV-75

**Done when**:

- [x] Desktop >=1024 shows seven Monday-Sunday columns with weekday/date headers linking to Dia, compact cards with time/modality/status/type/occupancy, and discreet `1 turma com vaga`/`N turmas com vaga` only when options exist
- [x] Below 1024 shows all seven days as chooser links with weekday/date, total studio class count, `1 sua aula`/`N suas aulas` when own occurrences exist, availability indicator when options exist, opening Dia on activation
- [x] No notice/cancel/booking action controls render in Semana; each day link preserves its date in `view=dia&data`; no horizontal overflow/nested scroll
- [x] Markup tests cover desktop grid/mobile chooser, empty days, own and availability indicators, day links/no actions; walk verifies at 390 and 1280
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-calendar-views.test.ts --reporter=verbose`
- [x] Test count: all Semana grid/chooser/indicator tests pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T29: Calendar Mês view

**What**: Compose the Mês view as a Monday-start month grid with in-month day summaries/links and muted out-of-month cells on desktop, and a compact mobile list of qualifying days with an explicit empty state.
**Where**: `src/app/(aluno)/aluno/calendario/student-calendar-month.tsx`
**Depends on**: T4
**Reuses**: `monthGridDates`, `weekdayOf`, day/projector data from T8, indicator formatters from T4, `StatePanel`
**Requirement**: ALUV-19, ALUV-21, ALUV-22, ALUV-26, ALUV-27, ALUV-66, ALUV-73, ALUV-74, ALUV-75

**Done when**:

- [x] Desktop >=1024 uses `Seg`..`Dom` labels and week-aligned grid; each in-month cell shows day number, `N aulas`, own indicator `1 sua aula`/`N suas aulas` when own exists, availability indicator when options exist and links to Dia; out-of-month cells are muted and not navigable
- [x] Below 1024 lists only days with studio classes or eligible options with date, total class count, own indicator and availability indicator, all linking to Dia; when no day qualifies shows a clear empty month state while navigation remains visible
- [x] No notice/cancel/booking controls render in Mês; day activation opens Dia without losing date; no horizontal overflow/nested scroll
- [x] Markup tests cover grid headers/cells, out-of-month muting, plural/singular indicators, mobile list/empty state and day links; walk covers at 390 and 1280
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-calendar-views.test.ts --reporter=verbose`
- [x] Test count: all Mês grid/mobile-list/indicator tests pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T30: Calendar frame and error state

**What**: Replace `StudentCalendarView` with the calendar frame/body switch and render loaded Dia/Semana/Mês or a distinct error state with retry preserving resolved `view` and `data`.
**Where**: `src/app/(aluno)/aluno/calendario/student-calendar-view.tsx`
**Depends on**: T3, T25, T27, T28, T29
**Reuses**: `StudentPage`, `StudentCalendarNav`, `CalendarDayView`, `WeekView`, `MonthView`, `StatePanel`, `buildStudentCalendarHref`
**Requirement**: ALUV-23, ALUV-27, ALUV-28, ALUV-44, ALUV-45, ALUV-47, ALUV-48, ALUV-54, ALUV-66, ALUV-67

**Done when**:

- [x] `StudentCalendarFrame` always shows header/nav/tabs/controls and the active view body or `StatePanel kind="error"` with retry `buildStudentCalendarHref({view,data})`; error and empty are visually/textually distinct and no internal error leaks
- [x] Loaded views receive the sanitized agenda window/days only; no controls exist in Week/Month and all Day actions remain card-scoped
- [x] Update/replace `src/app/__tests__/student-calendar.test.ts` old list assertions and add `student-calendar-view` markup tests for all views, empty and error/retry branches
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-calendar-view.test.ts src/app/__tests__/student-calendar.test.ts --reporter=verbose`
- [x] Test count: all view/frame/error tests pass; legacy 20-list tests replaced by complete-studio coverage; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T31: Calendar route wiring

**What**: Wire `/aluno/calendario` to await search params, resolve `view`/`data` with fallback, guard the student actor, call `getStudentCalendarAgenda` in try/catch, and render the calendar frame or error state preserving retry params.
**Where**: `src/app/(aluno)/aluno/calendario/page.tsx`
**Depends on**: T3, T4, T8, T30
**Reuses**: `resolveStudentCalendarParams`, `getStudentCalendarAgenda`, `requireStudentPageActor`, `StudentPage`, `StudentCalendarFrame`
**Requirement**: ALUV-11, ALUV-12, ALUV-13, ALUV-14, ALUV-15, ALUV-16, ALUV-22, ALUV-28, ALUV-44, ALUV-45, ALUV-52, ALUV-57

**Done when**:

- [x] Bare `/aluno/calendario` resolves to `Semana` for the studio week containing today; valid query values preserve date/view; invalid/malformed values fall back safely without reading another student's data
- [x] Service failures render the error retry state for the resolved `view`/`data`; success renders `StudentPage` + calendar frame; guard redirects stay in layout/actor guard
- [x] Update `src/app/__tests__/student-calendar.test.ts` route tests for query parsing, default, error/retry and no-actor/null behavior; add walk assertions for navigation URLs, date picker, Hoje, invalid params and all views
- [x] Build gate passes: `npm run build; npm run lint; npm test`
- [x] Test count: all route markup tests pass; no test removed or skipped

**Tests**: e2e
**Gate**: build

---

### T32: Remove legacy calendar cutoff and labels

**What**: Remove the now-unused legacy 20-item/next-history exports and labels from the student calendar domain after the read service and route no longer use them, leaving one calendar contract without `Experimental`/`Avulsa`/`Reposição` labels.
**Where**: `src/modules/student-area/domain/calendar.ts`
**Depends on**: T8, T31
**Reuses**: T4 new domain contract, T8 read service, T30/T31 views
**Requirement**: ALUV-22, ALUV-53, ALUV-54, ALUV-55, ALUV-76

**Done when**:

- [x] Legacy `CALENDAR_HISTORY_LIMIT`, old list builder/type-label exports and their imports are removed; no code references `getStudentCalendar` obsolete model or 20-class cutoff
- [x] `src/modules/student-area/domain/__tests__/calendar.test.ts` retains all new domain coverage and removes only superseded legacy assertions
- [x] Build gate passes: `npm run build; npm run lint; npm test`
- [x] Test count: full suite passes with rewritten/replaced calendar tests; no relevant behavior test is silently skipped

**Tests**: unit
**Gate**: build

---

### T33: Student area brand, copy and traceability guard

**What**: Add a source-level quality test for the repaginated student area: exact brand tokens/Outfit, neutral `aluno` wording, forbidden legacy copy, additive shared icon/UI surface, read-only/scroll/reduced-motion contracts, admin/public protection and one check per ALUV criterion.
**Where**: `src/app/__tests__/student-area-repagination.test.ts`
**Depends on**: T14, T16, T18, T19, T21, T23, T30, T31, T32
**Reuses**: `brand-tokens`, `brand-font`, `brand-copy`, `vacancy-ducks` test patterns and spec/tasks file parsing
**Requirement**: ALUV-49, ALUV-50, ALUV-51, ALUV-52, ALUV-53, ALUV-54, ALUV-55, ALUV-56, ALUV-58, ALUV-76

**Done when**:

- [x] Guards assert only existing `--` color tokens/Outfit and allowed brand primitives are introduced in touched student files; forbidden legacy terms are absent and neutral `aluno` wording is used
- [x] Shared icon additions are additive and existing admin/public surface tests remain unchanged/green; no nested scroll container or motion transition is added under reduced motion
- [x] It maps every `ALUV-01`..`ALUV-76` criterion in `spec.md` to exactly one `ALUV-NN` check in `tasks.md` (the 76 check coverage gate)
- [x] Add/adjust the named test assertions required by checks C49, C53, C54, C55, C56, C76; keep existing brand tests intact
- [x] Quick gate passes: `npx vitest run src/app/__tests__/student-area-repagination.test.ts src/app/__tests__/brand-tokens.test.ts src/app/__tests__/brand-font.test.ts src/app/__tests__/brand-copy.test.ts src/modules/ui/__tests__/vacancy-ducks.test.ts --reporter=verbose`
- [x] Test count: all new guard assertions plus existing brand tests pass; no test removed or skipped

**Tests**: unit
**Gate**: quick

---

### T34: Complete student area browser walk and captures

**What**: Finish the `walk.mjs` over `playwright-core` + local dev server: exercise every student route, shell state, calendar view/control, mutation, failure, feedback and target viewport; save the target `*.running.png` captures and assert no uncaught errors, overflow or obscured controls.
**Where**: `.specs/features/area-aluno-repaginacao/walk.mjs`
**Depends on**: T33
**Reuses**: existing walk patterns from `admin-mobile-first`, `admin-calendario` and student feature captures; local dev server + seeded/controlled database fixtures
**Requirement**: ALUV-01..ALUV-76 (walk coverage), ALUV-57, ALUV-58

**Done when**:

- [x] Every student route and guard state is visited at 320/360/390/768/1024/1280/1440 where applicable; `scrollWidth <= clientWidth`, no uncaught page error and last interactive control above the bottom bar/safe area
- [x] Walk drives shell/sidebar/bottom bar, avatar menu focus/Escape/focus return, logout, Home notice/cancel/metadata, all three calendar views, arrows/date picker/Hoje, deep far past/future navigation, invalid-query fallback, each Day action in both success/failure branches, pending/two consecutive refreshes, empty/error states and reduced-motion behavior
- [x] Captures exist at approved sizes: `captures/home-mobile.running.png`, `captures/home-desktop.running.png`, `captures/menu-avatar-mobile.running.png`, `captures/creditos-mobile.running.png`, `captures/perfil-mobile.running.png`, `captures/agendar-aula-mobile.running.png`, `captures/calendario-dia-mobile.running.png`, `captures/calendario-dia-desktop.running.png`, `captures/calendario-semana-mobile.running.png`, `captures/calendario-semana-desktop.running.png`, `captures/calendario-mes-mobile.running.png`, `captures/calendario-mes-desktop.running.png`, `captures/calendario-erro-mobile.running.png`
- [x] Walk prints exactly `walk: every student route, view, action and 13 captures passed` and exits 0; captures are committed with this task
- [x] Build gate passes: `npm run build; npm run lint; npm test`
- [x] Test count: e2e walk artifact plus all captures; no assertion removed/skipped and no test count weakened

**Tests**: e2e
**Gate**: build

---

## Checks

**C1** - At >=1024px every student route renders the sidebar with Yogue-se wordmark, four icon destinations and footer initials/name/`Sair`, with no bottom navigation or desktop top navigation (ALUV-01)
Proof: walk - at 1024 and 1280 opens every student route and verifies sidebar/wordmark/icon destinations/footer and absence of bottom bar and desktop top nav

**C2** - Below 1024px every student route renders the 60px compact header with wordmark/avatar button and the 72px bottom bar with four icon destinations, with no sidebar or top destination list (ALUV-02)
Proof: browser captures/home-mobile.running.png

**C3** - Activating the avatar opens a native dialog showing the student's name and `Sair`; focus stays contained and Escape, close button or backdrop closes it and returns focus to the avatar (ALUV-03)
Proof: browser captures/menu-avatar-mobile.running.png

**C4** - The matching destination is marked with `aria-current="page"` and active visual state in the visible navigation, including nested calendar, credits and profile routes (ALUV-04)
Proof: run ui | ✓ src/app/__tests__/student-shell.test.ts > student shell > C4 marks the active destination with aria-current along nested routes

**C5** - Sair in sidebar footer or avatar menu submits the existing logout action, clears the session and redirects to `/login` (ALUV-05)
Proof: walk - triggers Sair from both sidebar and avatar menu and observes logout and `/login` with no session

**C6** - Student routes guard anonymous, ADMIN and pending-password sessions with redirects to `/login`, `/grade` and `/nova-senha` respectively (ALUV-06)
Proof: walk - opens student routes under anonymous, ADMIN and pending-password sessions and sees the three redirects

**C7** - An ALUNO session without a linked student sees the access-denied state with Sair and no student navigation or data (ALUV-07)
Proof: run ui | ✓ src/app/__tests__/student-shell.test.ts > student shell > student layout > C7 shows the denied state and Sair for an ALUNO without a linked student

**C8** - At 320, 360, 390, 768, 1024, 1280 and 1440px every student route and shell state keeps `scrollWidth <= clientWidth`, and below 1024px the last interactive control stays above the bottom bar and safe area (ALUV-08)
Proof: walk - visits every route at all seven widths and scrolls to the end to assert no overflow and last control clearance

**C9** - Loading announces `Respirando fundo…` in a `role="status"` element inside the shell without overflow (ALUV-09)
Proof: run ui | ✓ src/app/__tests__/student-shell.test.ts > student shell > C9 renders the loading text Respirando fundo… inside the shell content

**C10** - The shell uses the 1024px breakpoint, 232px sidebar, 60px compact header and 72px bottom bar exactly (ALUV-10)
Proof: run ui | ✓ src/app/__tests__/student-shell.test.ts > student shell > C10 uses the admin sidebar, compact header and bottom bar dimensions

**C11** - Bare `/aluno/calendario` opens Semana for the Monday-Sunday studio week containing `todayInStudio()` (ALUV-11)
Proof: run domain | ✓ src/modules/student-area/domain/__tests__/calendar.test.ts > student calendar domain > resolves bare student calendar params to Semana of the studio week containing today

**C12** - The calendar renders Dia/Semana/Mês tabs, previous/next controls, date picker and Hoje with the active tab marked (ALUV-12)
Proof: walk - checks all calendar chrome controls and active tab state at 390 and 1280

**C13** - Selecting a view switches to Dia, Semana or Mês, keeps the selected date and updates `view` and `data` in the URL (ALUV-13)
Proof: walk - switches all three tabs and verifies URL and selected date remain consistent

**C14** - Previous/next moves ±1 day, ±7 days or ±1 month by view and clamps month-end dates to the target month's last day (ALUV-14)
Proof: run domain | ✓ src/modules/student-area/domain/__tests__/calendar.test.ts > student calendar domain > shifts day week and month dates and clamps the 31st to the target month

**C15** - Picking a date or activating Hoje selects that date or studio today in the current view and updates `view` and `data` (ALUV-15)
Proof: walk - picks a date and then Hoje in each view and observes URL/selected day changes

**C16** - Invalid/missing view or malformed/missing data falls back to Semana of studio today without mutating data or exposing another student's classes (ALUV-16)
Proof: run domain | ✓ src/modules/student-area/domain/__tests__/calendar.test.ts > student calendar domain > falls back to Semana today for invalid view or malformed date without throwing

**C17** - Every active studio slot occurrence in the window appears and own occurrences from fixed enrollments and FIXED/MAKEUP/EXPERIMENTAL/SINGLE bookings are marked once and ordered by date, start time and key (ALUV-17)
Proof: run services | ✓ src/modules/student-area/services/__tests__/calendar.int.test.ts > student calendar agenda > merges studio occurrences and every own booking and fixed enrollment by slot and date without duplicates

**C18** - In Dia and Semana each card shows date context, start time, modality, status and aggregate VacancyDucks with accessible `N vagas livres de M`, own `Fixa`/`Aula extra` and own statuses, non-own studio statuses, and no participant identity (ALUV-18)
Proof: walk - in Dia and Semana verifies every card field, labels/statuses, duck aria label and absence of participant names

**C19** - Studio-cancelled/blocked/holiday/closure own occurrences render Cancelada in Dia/Semana while Mês retains own-class indication; non-own blocked/cancelled occurrences show Bloqueada/Cancelada (ALUV-19)
Proof: walk - checks own cancelled/blocked/holiday/closure cards and non-own blocked/cancelled cards across the three views

**C20** - A past own class with no notice/cancel record renders Presença in Dia and Semana (ALUV-20)
Proof: walk - navigates to a past own class without absence input and checks Presença in Dia/Semana

**C21** - After notice, makeup booking or makeup cancellation the next render of any view reflects updated own occurrence, status, eligible option, occupancy and indicators (ALUV-21)
Proof: walk - performs notice, booking and cancellation and checks all three views and indicators refresh

**C22** - The calendar reaches any valid past/future date without a 20-class history limit and shows complete studio agenda plus own occurrences in the selected window (ALUV-22)
Proof: walk - deep-links far past and far future months with more than 20 classes and verifies studio agenda and own records

**C23** - Dia shows that day's complete studio agenda as a vertical start-time ordered list with all card fields or a clear empty state (ALUV-23)
Proof: walk - opens a populated and an empty Dia and verifies ordered cards or empty state with controls still visible

**C24** - Semana at >=1024px shows a seven-column Monday-Sunday grid with date/day headers opening Dia, compact cards with time/modality/status/own type/occupancy and availability indicators (ALUV-24)
Proof: browser captures/calendario-semana-desktop.running.png

**C25** - Semana below 1024px shows all seven days in a chooser with weekday, date, total studio count, own indicator when present and availability indicator when present, opening Dia (ALUV-25)
Proof: browser captures/calendario-semana-mobile.running.png

**C26** - Mês at >=1024px shows a Monday-start grid with Seg..Dom labels, in-month day summaries/counts/own/availability and Dia links, while out-of-month cells are muted and not navigable (ALUV-26)
Proof: browser captures/calendario-mes-desktop.running.png

**C27** - Mês below 1024px lists only days with studio classes or eligible options with summaries and Dia links, or a clear empty state when none qualify (ALUV-27)
Proof: walk - opens a populated and an empty month at 390 and verifies qualifying day list or empty state with navigation visible

**C28** - If calendar, studio agenda or option reading fails, an error state with `Tentar de novo` preserves current `view`/`data` retry URL, is not shown as empty and exposes no internal error (ALUV-28)
Proof: browser captures/calendario-erro-mobile.running.png

**C29** - Home uses the admin composition: one page header including the student name, light panels, `--linha` row separators, consistent rhythm and no oversized greeting/2px full-width rules (ALUV-29)
Proof: browser captures/home-desktop.running.png

**C30** - Home credits preserve available count/expiry hint/`Agendar` when bookable and show zero/omit hint/hide Agendar when no valid credit remains (ALUV-30)
Proof: walk - checks Home credits in available and zero-credit states including expiry hint and Agendar visibility

**C31** - Home `Suas aulas fixas` shows chronological day/time/modality/relative time, eight ducks with own highlight, notice action only when eligible, disabled `Aviso registrado` and both notice messages once registered (ALUV-31)
Proof: walk - verifies fixed rows, ducks, eligible and disabled notice states with both time-band messages

**C32** - Home shows `Aulas extras agendadas` only when future active non-fixed bookings exist, chronologically with date/time/modality/`Aula extra`, cancelling only future MAKEUP extras, and omits the entire section/mascot/empty copy when none exist (ALUV-32)
Proof: walk - checks Home with MAKEUP/EXPERIMENTAL/SINGLE extras and with none, verifying conditional section, labels and cancel eligibility

**C33** - Home with no upcoming fixed class shows its empty state and no notice button (ALUV-33)
Proof: walk - opens Home with no fixed classes and verifies fixed empty state and no notice action

**C34** - Successful notice/cancel on Home shows success feedback and refreshes fixed classes/credits/extras; failed action shows error without losing the screen; feedback stays above bottom nav (ALUV-34)
Proof: walk - exercises Home notice/cancel success and forced failure at 390 and checks refresh, error and feedback clearance

**C35** - Home read failure shows the error state with `Tentar de novo` pointing to `/aluno` without exposing internal errors (ALUV-35)
Proof: run ui | ✓ src/app/__tests__/student-home.test.ts > student home page > home page composition > shows the Home error state with retry when reading fails

**C36** - `/aluno/creditos` uses the admin header/light-panel pattern while preserving effective status labels, count/expiry hint, source, generation/expiry dates, used occurrence and transaction history (ALUV-36)
Proof: browser captures/creditos-mobile.running.png

**C37** - `/aluno/creditos` shows its empty state when there are no credits and an error state with retry `/aluno/creditos` when reading fails (ALUV-37)
Proof: run ui | ✓ src/app/__tests__/student-credits.test.ts > student credits page > C37 renders the reading error with retry instead of the empty state

**C38** - `/aluno/perfil` uses the admin header/light-panel pattern for `Seus dados` and `Aulas fixas ativas`, keeping every field, `não informado` fallbacks and fixed empty state (ALUV-38)
Proof: browser captures/perfil-mobile.running.png

**C39** - `/aluno/perfil` renders no input/select/textarea/editing action and only the student's own data (ALUV-39)
Proof: run ui | ✓ src/app/__tests__/student-profile.test.ts > student profile page > C39 has no editing controls or data-changing actions

**C40** - Profile read failure shows error state with retry `/aluno/perfil` and no internal error (ALUV-40)
Proof: run ui | ✓ src/app/__tests__/student-profile.test.ts > student profile page > C40 renders the reading error with retry instead of profile data

**C41** - `/aluno/repor` uses title `Agendar aula`, description `Escolha uma aula com vaga livre para usar um crédito.`, light date-grouped rows with time/modality/free-total spots, confirmation, `Agendar` and `Voltar para a Home` (ALUV-41)
Proof: browser captures/agendar-aula-mobile.running.png

**C42** - Empty options show `Nenhuma aula disponível para agendar` plus reason and no confirmation control; read failure shows error with retry `/aluno/repor` and no internal error (ALUV-42)
Proof: walk - checks an empty `/aluno/repor` with reason and a forced read failure with retry, verifying no confirmation/raw error

**C43** - Confirming booking on `/aluno/repor` shows `Aula extra agendada` success feedback or error feedback via status/alert and refreshes the result without feedback obscured by bottom navigation (ALUV-43)
Proof: walk - submits `/aluno/repor` booking success and failure and verifies status/alert refresh and bottom-bar clearance

**C44** - Home, Meu calendário, Meus créditos, Meu perfil and Agendar aula share one page container width/padding, one h1 each, header pattern and vertical rhythm (ALUV-44)
Proof: walk - measures container/header/h1 rhythm across all student pages at 390 and 1280

**C45** - Every student screen keeps legitimate empty states visually distinct from read failures, using shared state treatment and `Tentar de novo` only on errors (ALUV-45)
Proof: walk - opens every empty and forced-error screen state and checks distinct labels/retry presence

**C46** - Every interactive control in the student area has a touch target of at least 44x44 CSS px (ALUV-46)
Proof: walk - measures all navigation items, avatar, tabs, arrows, date picker, day links and actions at 390 and 1280

**C47** - Keyboard traversal reaches every link, tab, calendar control, menu trigger and action in visual order and shows the brand focus ring (ALUV-47)
Proof: walk - traverses each student screen with Tab and asserts visual-order reachability and focus ring

**C48** - Open menu/confirmation dialogs contain focus; Escape closes menus; close/confirm releases return focus to the opening control (ALUV-48)
Proof: walk - opens avatar menu and confirmations, tests Escape/close/focus containment and verifies focus return

**C49** - Under `prefers-reduced-motion` student panels, menus, dialogs and feedback have no motion transitions (ALUV-49)
Proof: run brand | ✓ src/app/__tests__/student-area-repagination.test.ts > student area brand > removes motion transitions under prefers-reduced-motion

**C50** - Student lists and calendar views use document scrolling with no nested vertical scroll container (ALUV-50)
Proof: walk - inspects every student screen viewed at 390 and 1280 and finds no nested vertical scroller

**C51** - Pending student mutations disable their submit against duplicate submission, and two consecutive successful mutations refresh server data after both (ALUV-51)
Proof: walk - throttles submissions to assert pending disable and performs two consecutive successful calendar mutations observing both refreshes

**C52** - Existing student/admin action contracts, credit/booking/notice/cancellation rules, guards, routes and `/aluno/repor`/Home shortcuts are preserved and reuse existing actions (ALUV-52)
Proof: walk - exercises Day actions, Home and `/aluno/repor` through existing guarded actions and verifies unchanged behavior/URLs alongside the green full suite

**C53** - Exact Yogue-se color tokens, Outfit font, pill buttons, chips, vacancy ducks, mascot placement and voice remain unchanged with no new palette/font/framework (ALUV-53)
Proof: run brand | ✓ src/app/__tests__/student-area-repagination.test.ts > student area brand > keeps exact Yogue-se tokens Outfit pills chips and ducks

**C54** - All new/changed student copy uses neutral `aluno` forms and never the feminine form (ALUV-54)
Proof: run brand | ✓ src/app/__tests__/student-area-repagination.test.ts > student area brand > uses aluno as the neutral term with no feminine student forms

**C55** - Admin and public screens remain unchanged and shared UI additions are additive without changing existing admin output; admin Agenda is reference only (ALUV-55)
Proof: run brand | ✓ src/app/__tests__/student-area-repagination.test.ts > student area brand > keeps shared additions additive and the admin public surface unchanged

**C56** - `npm run build`, `npm run lint` and `npm test` all pass at feature completion (ALUV-56)
Proof: run build | Compiled successfully

**C57** - The full browser walk at 390 and 1280 covers every route, calendar view, shell control and mutation with no uncaught error, no horizontal overflow and no obscured primary control, capturing every screen state (ALUV-57)
Proof: run walk | walk: every student route, view, action and 13 captures passed

**C58** - Every criterion ALUV-01 to ALUV-76 has one automated check and proof recorded in tasks.md and proofs.md (ALUV-58)
Proof: run brand | ✓ src/app/__tests__/student-area-repagination.test.ts > student area quality > maps every ALUV criterion to a check in tasks.md

**C59** - Dia eligible future fixed classes show `Avisar que não vou` with required confirmation before the notice action and no mutation before confirmation (ALUV-59)
Proof: walk - opens eligible future fixed Dia cards, checks confirmation dialog and ensures dismissal does not mutate then confirm calls existing action

**C60** - Confirmed Dia notice keeps `view=dia` and data, refreshes Cancelada/Falta status and shows success feedback plus the at-least-24h credit or under-24h no-credit message (ALUV-60)
Proof: walk - confirms notices in both time bands and checks same URL, refreshed status and each message

**C61** - Dia already-noticed fixed classes show disabled `Aviso registrado` with the correct existing message and no second notice control (ALUV-61)
Proof: walk - revisits both notice time bands and checks disabled Aviso registrado message and absence of second action

**C62** - Past, cancelled-without-notice, blocked, studio-cancelled or non-eligible future fixed/non-own/extra classes never show `Avisar que não vou` in Dia (ALUV-62)
Proof: walk - checks all ineligible Dia cards and verifies no notice control is rendered

**C63** - Dia future MAKEUP `Agendada` `Aula extra` shows `Cancelar aula extra` with existing confirmation; EXPERIMENTAL/SINGLE extras never show cancellation (ALUV-63)
Proof: walk - checks MAKEUP cancellation dialog and absent cancellation on EXPERIMENTAL/SINGLE extra cards

**C64** - Confirmed Dia cancellation keeps `view=dia`/data, refreshes status and credit outcome under at-least-24h/under-24h rules and shows `Aula extra cancelada` success feedback (ALUV-64)
Proof: walk - cancels extras in both credit bands and verifies same URL refreshed status/credit wording and feedback

**C65** - Failed Dia actions keep the selected day visible and show existing error feedback in `role="alert"` without internal details (ALUV-65)
Proof: walk - forces Dia action failures and verifies selected day/full agenda remain with alert feedback and no internals

**C66** - Semana and Mês render no `Avisar que não vou`, `Cancelar aula extra` or `Agendar` controls, and activating a day opens Dia for that date (ALUV-66)
Proof: walk - checks action-control absence in Semana/Mês and day activation URLs into Dia

**C67** - Below 1024px calendar action feedback and the selected day's last action are not obscured by bottom navigation or safe area (ALUV-67)
Proof: walk - at 390 triggers Day action feedback and scrolls last action above bottom bar/safe area

**C68** - Dia eligible option cards carry `Agendar` ordered with the agenda using the same eligibility/credit/spots as `/aluno/repor`, with no separate booking section/list (ALUV-68)
Proof: walk - compares eligible Dia option cards with `/aluno/repor`, checking `Agendar` placement, spots/credit rules and absence of separate booking list

**C69** - Dia with no eligible option (no valid credit, weekly limit, active class that day, no future class with open spot) shows no `Agendar` or booking control while keeping full studio agenda (ALUV-69)
Proof: walk - checks each blocking reason fixture in Dia and verifies no Agendar/control and complete agenda

**C70** - Activating `Agendar` opens the exact `Agendar aula` confirmation with credit body, `Confirmar agendamento` and `Voltar`, without mutating before confirmation (ALUV-70)
Proof: walk - checks exact dialog copy/buttons and dismisses without mutation before confirming

**C71** - Confirmed Dia booking keeps `view=dia`/data, turns the card into highlighted `Aula extra`/`Agendada`, removes `Agendar` from that card, shows `Cancelar aula extra` and success `Aula extra agendada para ...`, keeps rest of agenda and refreshes Home/credits/all views (ALUV-71)
Proof: walk - books from a Dia option with multiple studio cards and verifies refreshed highlighted card, rest of agenda, feedback and Home/credits/views

**C72** - Failed Dia booking keeps date/full agenda, keeps the eligible card with `Agendar` for retry and shows error `role="alert"` without empty state, URL loss or internal details (ALUV-72)
Proof: walk - forces a booking failure and checks URL/day/agenda/card retry availability and alert without internals

**C73** - Semana and Mês show discreet `1 turma com vaga`/`N turmas com vaga` indicators only on days with eligible options, no booking controls, open Dia on activation and update after booking/cancellation/notice (ALUV-73)
Proof: walk - checks singular/plural indicators on Week/Month days, opens Dia and verifies indicators update after calendar mutations

**C74** - Own occurrences are visually distinct with accent `--pessego`/black border in Dia/Semana while non-own studio cards stay neutral `--pena`/`--linha`, and Mês marks own days with `1 sua aula`/`N suas aulas` (ALUV-74)
Proof: walk - inspects computed/class styles for own/non-own cards in all views and own indicators in Mês

**C75** - Occupancy derives only from aggregate composition: VacancyDucks and accessible `N vagas livres de M` appear for own/non-own cards, and no participant name/avatar/identity/credit/notice of others appears in any calendar view (ALUV-75)
Proof: walk - inspects every calendar view/card for aggregate ducks/aria and asserts no other participant identity or personal data appears

**C76** - All student-facing copy uses `Aula extra`, `Aulas extras agendadas`, `Agendar`, `Agendar aula`, the exact booking body/buttons, `Aula extra agendada para ...` and `Cancelar aula extra`, while credits wording, `/aluno/repor` and internal names stay unchanged (ALUV-76)
Proof: run brand | ✓ src/app/__tests__/student-area-repagination.test.ts > student area copy > uses Aula extra Agendar and Agendar aula while preserving credit wording and routes

---

## Handoff

The feature's live state, written as it happens - a compaction gives no warning.

**Settled mid-build:** none
**Dispatched:** 2026-12-25 - independent verification/screens dispatch attempted; the sub-agent hit the gateway free-usage limit, so the author recorded the degraded self-review in `screens.md` and `verification.md`
**Walked:** 2026-12-25 - `node .specs/features/area-aluno-repaginacao/walk.mjs` against the local dev server on `http://localhost:3001` with seeded temporary fixtures: every check PASS and exact final line `walk: every student route, view, action and 13 captures passed`; the 13 required `captures/*.running.png` were regenerated at 390x844/1280x900 and inspected, with no console/page errors or HTTP >=400 and all temporary fixture rows, table renames and snapshots restored in `finally`.
**Verified:** 2026-12-25 - self-verified (degraded - no sub-agent; gateway limit) over the final implementation HEAD: `check_proofs.py` 79 pass / 0 fail, all 76 checks hold, 13 screens match and build/lint/full tests are green.
**Closed:** 2026-12-25 - feature delivered; final proof regeneration is recorded at the closing HEAD.

---

## Phase Execution Map

Visual representation of task ordering. Phases run in sequence, and tasks within a phase execute in order:

| Phase | Ordered tasks (no intra-phase parallelism) |
| ----- | ------------------------------------------ |
| Phase 1 - Foundations and pure domain | T1, T2, T3, T4, T5, T6, T7, T8 |
| Phase 2 - Services and mutation clients | T9, T10, T11, T12, T13, T14, T15, T16 |
| Phase 3 - Shell and side screens | T17, T18, T19, T20, T21, T22, T23, T24 |
| Phase 4 - Calendar views and route | T25, T26, T27, T28, T29, T30, T31, T32 |
| Phase 5 - Guards and walk | T33, T34 |

Execution is strictly sequential - there is no intra-phase parallelism. A single agent (or batch worker) works one task at a time, in order.

## Task Granularity Check

| Task | Scope | Status |
| ---- | ----- | ------ |
| T1 | One additive shared icon registry | Granular |
| T2, T3 | One feedback provider file and one page-frame file | Granular |
| T4-T6 | One pure domain file each (student calendar, presentation copy, makeup copy) | Granular |
| T7-T9 | One service file each (windowed makeup options, calendar agenda, Home extras) | Granular |
| T10-T12 | One client action component file each | Granular |
| T13, T15, T20, T22 | One presentational view file each | Granular |
| T14, T16, T21, T23 | One route file each | Granular |
| T17, T19, T24 | One shell/menu/loading/picker component file each | Granular |
| T18 | One student shell file | Granular |
| T25-T29 | One calendar navigation or view component file each | Granular |
| T30, T31 | One calendar frame file and one calendar route file | Granular |
| T32 | One domain dead-contract removal file | Granular |
| T33, T34 | One cross-cutting guard test file and one walk file | Granular |

## Diagram-Definition Cross-Check

The dependency diagram was generated from the same `Depends on` lines in the task bodies below: every task body is the source, and the edge set is asserted by `validate_tasks.py`. Any dependency without an arrow - or arrow without a dependency - is a validation error, not a documentation detail.

## Test Co-location Validation

| Task | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| ---- | --------------------------- | --------------- | --------- | ------ |
| T1 | Shared icon primitive | unit | unit | OK |
| T2-T3 | Feedback provider and page frame | unit | unit | OK |
| T4-T6 | Domain URL/window/label/status/copy rules | unit | unit | OK |
| T7-T9 | Makeup option, calendar agenda and Home services | integration | integration | OK |
| T10-T12 | Client notice/cancel/booking actions | unit | unit | OK |
| T13, T15 | Presentational `/aluno/repor` and Home views | unit | unit | OK |
| T14, T16 | `/aluno/repor` and Home route wiring | e2e (browser walk) | e2e | OK |
| T17 | Avatar account menu | unit | unit | OK |
| T18 | Student shell | unit | unit | OK |
| T19 | Student loading state | unit | unit | OK |
| T20, T22 | Credits and profile presentational views | unit | unit | OK |
| T21, T23 | Credits and profile route wiring | e2e (browser walk) | e2e | OK |
| T24 | Calendar date picker | unit | unit | OK |
| T25-T29 | Calendar navigation and Dia/Semana/Mês views | unit | unit | OK |
| T30 | Calendar frame/error view | unit | unit | OK |
| T31 | Calendar route wiring | e2e (browser walk) | e2e | OK |
| T32 | Domain legacy contract removal | unit | unit | OK |
| T33 | Cross-cutting brand/copy/traceability guard test | unit | unit | OK |
| T34 | Browser walk artifact and captures | e2e (browser walk) | e2e | OK |
