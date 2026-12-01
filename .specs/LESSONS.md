# LESSONS - auto-maintained by scripts/lessons.py

> Machine-owned. Do NOT hand-edit. Changes are overwritten on the next `lessons.py` write.
> Canonical state lives in `.specs/lessons.json`. Edit lessons only via the script.
> promote_threshold=2 distinct features · window_days=45 · quarantine_threshold=2

## Confirmed (load these at Plan/Checks)

Corroborated across multiple features. Safe to apply as guidance.

### L-002 - A proof line must name a test that asserts every case the check names, so one test covers the whole claim.
- signal: `weak_test` · recurrence: 4 feature(s) · scope: `tests` · harmful: 1
- features: core-turmas-reservas, core-creditos-cancelamentos, admin-turmas, admin-calendario
- evidence: C3, C7, C9, C10 (tests) (+4 more)
- last seen: 2026-11-15T01:37:39Z

### L-009 - Every rule the source document states gets its own check, because behavior that is correct only by probe breaks silently when no test names it.
- signal: `weak_test` · recurrence: 3 feature(s) · scope: `tests` · harmful: 0
- features: core-turmas-reservas, core-creditos-cancelamentos, admin-turmas
- evidence: C28, C29, C30 (tests) (+2 more)
- last seen: 2026-11-14T16:28:10Z

### L-015 - A rule with two branches is proven on both branches, because the branch the happy path never reaches stays untested.
- signal: `weak_test` · recurrence: 3 feature(s) · scope: `bookings` · harmful: 0
- features: core-creditos-cancelamentos, core-feriados-recessos, admin-calendario
- evidence: C9 (bookings) (+2 more)
- last seen: 2026-11-15T01:37:39Z

## Candidates (under observation - do NOT load as guidance yet)

Seen once or not yet corroborated. Tracked, not trusted.

### L-001 - A criterion that says the system persists a state is proven only by a test that reads the stored row, never by a validator-only unit test.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: core-turmas-reservas
- evidence: C1 (src/modules/classes/__tests__/actions.int.test.ts:46) (tests)
- last seen: 2026-11-07T11:24:38Z

### L-003 - Any path that returns an existing occurrence re-checks the slot and class type status first, because get-or-create short-circuits before the write path validates.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `bookings` · harmful: 0
- features: core-turmas-reservas
- evidence: RES-04 (src/modules/bookings/services/sessions.ts:50) (bookings)
- last seen: 2026-11-07T11:24:39Z

### L-004 - Editing the weekday or time of a recurring slot cancels the future occurrences of the old schedule, because materialized rows survive a slot update.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `classes` · harmful: 0
- features: core-turmas-reservas
- evidence: AD-013 (src/modules/classes/services/classes.ts:169) (classes)
- last seen: 2026-11-07T11:24:39Z

### L-005 - Derived numbers such as occupancy and available spots come from one shared service, because two derivations drift apart and one of them stays untested.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `bookings` · harmful: 0
- features: core-turmas-reservas
- evidence: RES-27 (src/modules/bookings/services/bookings.ts:127) (bookings)
- last seen: 2026-11-07T11:24:40Z

### L-006 - A status column the product exposes is read by every listing that publishes the entity, because writing it alone changes nothing.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `classes` · harmful: 0
- features: core-turmas-reservas
- evidence: RES-05 (src/modules/classes/services/classes.ts:210) (classes)
- last seen: 2026-11-07T11:24:41Z

### L-007 - Materializing an occurrence validates the requested date against the slot weekday, because the key alone accepts any date.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `bookings` · harmful: 0
- features: core-turmas-reservas
- evidence: src/modules/bookings/services/sessions.ts:79 (bookings)
- last seen: 2026-11-07T11:24:41Z

### L-008 - Composition counts distinct people, because summing enrollments and bookings counts the same student twice.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `bookings` · harmful: 0
- features: core-turmas-reservas
- evidence: src/modules/bookings/services/bookings.ts:84 (bookings)
- last seen: 2026-11-07T11:24:42Z

### L-010 - A rule gets its own requirement ID before the checks cite it, because two rules under one ID make the traceability ambiguous.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `spec` · harmful: 0
- features: core-turmas-reservas
- evidence: spec.md:176 (RES-17 collision) (spec)
- last seen: 2026-11-07T11:24:42Z

### L-011 - A public listing publishes only the occurrences the server accepts bookings for, because a published blocked occurrence shows availability that does not exist.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `agenda` · harmful: 0
- features: core-turmas-reservas
- evidence: src/app/(site)/api/agenda/route.ts:56 (agenda)
- last seen: 2026-11-07T11:24:43Z

### L-012 - A rule with a numeric threshold is proven at the exact boundary and one step below, because a test in the middle of the range passes whatever the threshold is.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `credits` · harmful: 0
- features: core-creditos-cancelamentos
- evidence: C25/C26 (credits)
- last seen: 2026-11-10T12:17:00Z

### L-013 - A rule that compares two periods is proven with the request in a third period, because a test whose dates fall in the current period cannot tell which period the rule used.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `credits` · harmful: 0
- features: core-creditos-cancelamentos
- evidence: C20 (credits)
- last seen: 2026-11-10T12:17:01Z

### L-014 - A rule that decides a state from the current time is exercised through the service that owns the clock, because a unit test that injects the outcome proves nothing about the rule.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `credits` · harmful: 0
- features: core-creditos-cancelamentos
- evidence: C44 (credits)
- last seen: 2026-11-10T12:17:01Z

### L-016 - A criterion that says the system persists references is proven by asserting the references on the rows that carry them, because asserting only the empty case passes whatever the writer stores.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `credits` · harmful: 0
- features: core-creditos-cancelamentos
- evidence: C11 (credits)
- last seen: 2026-11-10T12:17:02Z

### L-017 - A criterion that names a type of a created row is proven by asserting that type on the row itself, because an assertion on the related row passes whatever the type is.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `bookings` · harmful: 0
- features: core-creditos-cancelamentos
- evidence: C17 (bookings)
- last seen: 2026-11-10T12:17:02Z

### L-018 - Every rule the source document states gets its own check, because behavior that is correct only by probe breaks silently when no test names it.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `spec` · harmful: 0
- features: core-creditos-cancelamentos
- evidence: spec.md edge cases CRD-46/CRD-47 (spec)
- last seen: 2026-11-10T12:17:04Z

### L-019 - A service that grants an entitlement checks the eligibility the requirement names, because a form that offers only eligible records hides the gap from every test.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `credits` · harmful: 0
- features: core-creditos-cancelamentos
- evidence: CRD-01/CRD-45 (credits)
- last seen: 2026-11-10T12:17:05Z

### L-020 - A criterion that protects existing rows is proven with those rows in place, asserting their fields after the operation
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: core-feriados-recessos
- evidence: C7 (tests)
- last seen: 2026-11-11T19:39:51Z

### L-021 - A route guard checks the session role together with session presence, so any role added later cannot leak through a layout that only tests for null.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `auth` · harmful: 0
- features: admin-base
- evidence: src/app/(admin)/layout.tsx:26 (auth)
- last seen: 2026-11-12T15:24:29Z

### L-022 - Every service path that writes a state a validator guards must reapply the validator rule, because create/update coverage never protects a third path like a status transition.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `students` · harmful: 0
- features: admin-base
- evidence: src/modules/students/services/students.ts:207 (students)
- last seen: 2026-11-12T15:24:29Z

### L-023 - When a criterion fixes exact display terms, labels copy them verbatim instead of paraphrasing or inflecting them.
- signal: `spec_deviation` · recurrence: 1 feature(s) · scope: `ui` · harmful: 0
- features: admin-base
- evidence: src/app/(admin)/alunos/student-forms.tsx:32 (ui)
- last seen: 2026-11-12T15:24:48Z

### L-024 - An optional field's edit path distinguishes omitted from empty, because empty is how the user clears the value.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `plans` · harmful: 0
- features: admin-base
- evidence: src/modules/plans/services/plans.ts:129 (plans)
- last seen: 2026-11-12T15:24:54Z

### L-025 - Uniqueness of an access-identity field ignores letter case and the stored value is normalized, because a future login normalizes before comparing.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `students` · harmful: 0
- features: admin-base
- evidence: src/modules/students/services/students.ts:87 (students)
- last seen: 2026-11-12T15:24:59Z

### L-026 - A referenced id reachable through a server action is validated for existence with a field error, because the form select is not the only entry point.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `repo-layer` · harmful: 0
- features: admin-base
- evidence: src/modules/students/services/students.ts:119 (repo-layer)
- last seen: 2026-11-12T15:25:04Z

### L-027 - A service signature change needs the Build gate, not only the targeted vitest run, because vitest's esbuild transform does not typecheck.
- signal: `gate_fail` · recurrence: 1 feature(s) · scope: `repo` · harmful: 0
- features: admin-base
- evidence: proofs.md Build - plans.ts input.description (repo)
- last seen: 2026-11-12T15:25:10Z

### L-028 - A criterion that names a screen is proved by the browser walk that visits that screen, not by the build gate that only compiles it.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `ui` · harmful: 0
- features: core-experimentais
- evidence: verification.md C27 (F6) e C43 (F7) (ui)
- last seen: 2026-11-13T02:09:55Z

### L-029 - A date written by a database default follows the studio calendar, and a test that compares it with the machine local date turns red at the end of the day.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `db` · harmful: 0
- features: core-experimentais
- evidence: src/db/__tests__/students-schema.int.test.ts:102 (db)
- last seen: 2026-11-13T02:09:55Z

### L-030 - A criterion that says the record appears in a listing is proven by re-reading that listing service, not by reading the table directly.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: admin-turmas
- evidence: verification.md C3/C5 (tests)
- last seen: 2026-11-14T16:27:11Z

### L-031 - A rule that chooses among candidates is proven with two candidates of different values.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: admin-turmas
- evidence: verification.md C14 (tests)
- last seen: 2026-11-14T16:27:24Z

### L-032 - A screen check that counts something is exercised with a non-zero count, because a screen that always shows zero passes the walk.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `ui` · harmful: 0
- features: admin-turmas
- evidence: verification.md C16 (ui)
- last seen: 2026-11-14T16:27:37Z

### L-033 - The future occurrences closed by a schedule change include the blocked ones, because a blocked occurrence left behind comes back when the block is removed.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `classes` · harmful: 0
- features: admin-turmas
- evidence: verification.md (occurrences BLOQUEADA da grade antiga) (classes)
- last seen: 2026-11-14T16:27:37Z

### L-034 - A screen refreshes after a server action by depending on the action state, not on a boolean field of it, because the second successful action leaves the boolean unchanged.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `ui` · harmful: 0
- features: admin-turmas
- evidence: tasks.md (Achado do walk) (ui)
- last seen: 2026-11-14T16:28:10Z

### L-035 - Assert a collection is non-empty before applying a predicate over all of it, because every() over an empty list passes silently.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: admin-calendario
- evidence: C2 (tests)
- last seen: 2026-11-15T01:37:40Z

### L-036 - Compare the numbers a screen displays with the numbers the service returned, because checking the labels alone passes with wrong values.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: admin-calendario
- evidence: C16 (tests)
- last seen: 2026-11-15T01:37:41Z

### L-037 - Assert the identity of every recipient a rule credits, not only the number of rows created.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `credits` · harmful: 0
- features: admin-calendario
- evidence: C23 (credits)
- last seen: 2026-11-15T01:37:41Z

### L-038 - Assert the cardinality of the affected rows before and after a refusal, because checking only the known rows lets an extra row pass.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `credits` · harmful: 0
- features: admin-calendario
- evidence: C15 (credits)
- last seen: 2026-11-15T01:37:42Z

### L-039 - Seed the state a repeat or idempotency assertion needs, then assert the fields that must stay untouched.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `credits` · harmful: 0
- features: admin-calendario
- evidence: C13 (credits)
- last seen: 2026-11-15T01:37:50Z

### L-040 - Exercise the boundary date the criterion names on both sides, because a future-only case proves half the rule.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: admin-calendario
- evidence: C12, C19 (tests)
- last seen: 2026-11-15T01:37:50Z

### L-041 - Generate a grid's header labels from the same order as its cells, because two independent orders drift apart.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `ui` · harmful: 0
- features: admin-calendario
- evidence: calendar-views.tsx:16 (ui)
- last seen: 2026-11-15T01:37:51Z

### L-042 - History reads load the metadata of inactive records referenced by existing rows, because filtering by the active set hides past state.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `bookings` · harmful: 0
- features: admin-calendario
- evidence: occurrences.ts:99 (bookings)
- last seen: 2026-11-15T01:37:52Z

### L-043 - Register every visible departure from the binding capture in Differences from the source with the user's confirmation, because an unregistered departure fails verification even with a green proof.
- signal: `spec_deviation` · recurrence: 1 feature(s) · scope: `specs` · harmful: 0
- features: admin-calendario
- evidence: spec.md:198-206 (specs)
- last seen: 2026-11-15T01:37:52Z

### L-044 - A persisted value is asserted through the read path the application uses, because the raw row alone passes when the read recomputes it.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: credito-aviso-falta
- evidence: C6 - cancellations.int.test.ts:259 (tests)
- last seen: 2026-12-01T01:57:34Z

### L-045 - A rule that deletes or transforms rows by status is proven on every status it must handle, including the cancelled one.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `credits` · harmful: 0
- features: credito-aviso-falta
- evidence: C7 - cancellations.int.test.ts:543 (credits)
- last seen: 2026-12-01T01:57:34Z

### L-046 - A transactional rule is proven with a concurrent duplicate or an injected failure after the first write, because a guard that returns before writing passes without the transaction.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `credits` · harmful: 0
- features: credito-aviso-falta
- evidence: C14 - cancellations.int.test.ts:766 (credits)
- last seen: 2026-12-01T01:57:34Z

## Quarantined (failed when applied - ignore)

A confirmed lesson that recurred alongside failure. Kept for the maintainer to review.

_none_
