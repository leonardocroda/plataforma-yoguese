# Aula Avulsa verification

**Verdict**: PASS
**Proofs**: `proofs.md` at the final HEAD
**Verifier**: independent sub-agent (author != verifier)

> **Fechamento (autor, 2026-12-16)**: os 4 findings do round 1 foram fechados em uma passada no
> commit `7690581`. C1 e C6 passaram a citar os testes existentes que provam os campos obrigatórios e
> o filtro por `AVULSO`; C27 ganhou reserva não `ATIVA` e ocorrências `CANCELADA`/`BLOQUEADA`; C30
> passou a comparar o snapshot completo da ocorrência (sessão, reservas, composição, créditos,
> transações e usos) antes e depois de cada uma das quatro recusas. `check_proofs.py` re-rodou no
> HEAD `7690581`: **69/69 pass**. Walk: **17/17 pass**. Build e lint verdes.

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `src/modules/students/domain/__tests__/validators.test.ts` > `accepts an AVULSO with only name, phone and email`; walk `formulário de avulsa mostra apenas nome, telefone, e-mail, status e observações` | no - named test only asserts acceptance with null birth date/plan; it would still pass if AVULSO stopped requiring name, phone or email (the sibling `requires name, phone and email for AVULSO` is not named), and the walk checks rendered fields, not requiredness |
| C2 | `src/db/__tests__/students-schema.int.test.ts` > `accepts an AVULSO without birth date and stores a null plan`; `src/modules/students/services/__tests__/students.int.test.ts` > `creates an AVULSO with null birth date and no plan` | yes |
| C3 | `src/modules/students/services/__tests__/students.int.test.ts` > `rejects a duplicate email for an AVULSO` | yes |
| C4 | `src/modules/students/domain/__tests__/validators.test.ts` > `requires a birth date for every status except AVULSO` | yes |
| C5 | `src/modules/students/domain/__tests__/validators.test.ts` > `rejects a plan on AVULSO`; `src/modules/students/services/__tests__/students.int.test.ts` > `refuses AVULSO with a plan or an active fixed enrollment` | yes |
| C6 | `src/modules/students/domain/__tests__/list.test.ts` > `orders AVULSO after ATIVO and before AGUARDANDO_MATRICULA`; `src/modules/ui/__tests__/student-list.test.ts` > `shows the Avulsa label and filter option` | no - named tests cover ordering and label/filter-option markup only; they would pass if filtering by AVULSO broke (the sibling `filters students by AVULSO` is not named) |
| C7 | walk `perfil da avulsa mostra histórico Avulsa, nascimento Não informado e nenhum plano` | yes |
| C8 | `src/modules/students/services/__tests__/students.int.test.ts` > `refuses a fixed enrollment for an AVULSO` | yes |
| C9 | `src/modules/students/services/__tests__/students.int.test.ts` > `refuses to activate without birth date or plan`; `src/app/__tests__/aula-avulsa-students.test.ts` > `hides the status action for an AVULSO` | yes |
| C10 | `src/modules/students/__tests__/actions.int.test.ts` > `refuses create, update and status without an admin session` | yes |
| C11 | `src/app/__tests__/booking-form.test.ts` > `offers the Avulsa type and the required channel select`; `src/modules/classes/__tests__/actions.int.test.ts` > `books an avulsa with the channel` | yes |
| C12 | `src/db/__tests__/aula-avulsa-schema.int.test.ts` > `adds SINGLE to booking types and the three access channels`; `src/modules/bookings/services/__tests__/bookings.int.test.ts` > `creates a SINGLE with channel and no credit` | yes |
| C13 | `src/modules/bookings/domain/__tests__/composition.test.ts` > `sums single bookings into occupancy and available spots`; `src/modules/bookings/services/__tests__/composition.int.test.ts` > `counts an active SINGLE and reduces the available spot` | yes |
| C14 | `src/modules/bookings/services/__tests__/participants.test.ts` > `lists an active SINGLE as avulsa with its channel`; `src/app/__tests__/occurrence-detail.test.ts` > `shows the Avulsa chip with the channel` | yes |
| C15 | `src/modules/credits/domain/__tests__/attendance-options.test.ts` > `includes an avulsa booking with its channel and keeps the other kinds` | yes |
| C16 | `src/modules/bookings/services/__tests__/occurrences.int.test.ts` > `counts SINGLE in the composition and summary with its channel`; `src/modules/ui/__tests__/agenda-overview.test.ts` > `shows the avulsas count in the summary` | yes |
| C17 | `src/db/__tests__/aula-avulsa-schema.int.test.ts` > `requires a channel for SINGLE and forbids it for other types`; `src/modules/bookings/services/__tests__/bookings.int.test.ts` > `refuses SINGLE without a channel or with an invalid channel` | yes |
| C18 | `src/modules/bookings/services/__tests__/bookings.int.test.ts` > `refuses SINGLE for a student outside ATIVO and AVULSO` | yes |
| C19 | `src/modules/bookings/services/__tests__/bookings.int.test.ts` > `refuses SINGLE for a fixed or already booked student` | yes |
| C20 | `src/modules/bookings/services/__tests__/bookings.int.test.ts` > `rejects when full with a clear message and no partial state`; `refuses a booking on a cancelled occurrence`; `rejects a booking in an occurrence blocked by holiday or closure`; `rejects a past date` | yes |
| C21 | `src/modules/bookings/services/__tests__/bookings.int.test.ts` > `confirms only one of two concurrent SINGLE bookings on the last spot` | yes |
| C22 | `src/modules/bookings/services/__tests__/bookings.int.test.ts` > `leaves the student credits untouched for an avulsa` | yes |
| C23 | `src/modules/credits/services/__tests__/booking-cancellations.int.test.ts` > `cancels an avulsa at 24 hours with no credit and releases the spot` | yes |
| C24 | `src/modules/credits/services/__tests__/booking-cancellations.int.test.ts` > `records an avulsa absence at 23 hours 59 minutes with no credit` | yes |
| C25 | `src/modules/credits/services/__tests__/booking-cancellations.int.test.ts` > `cancels an avulsa at 24 hours with no credit and releases the spot`; `records an avulsa absence at 23 hours 59 minutes with no credit` | yes |
| C26 | `src/modules/bookings/services/__tests__/participants.test.ts` > `includes an avulsa notice with status and channel`; `src/app/__tests__/attendance-actions.test.ts` > `shows an avulsa notice with status and the no-credit consequence` | yes |
| C27 | `src/modules/credits/services/__tests__/booking-cancellations.int.test.ts` > `refuses invalid or started avulsa notices without changes` | no - only exercises missing booking, wrong type FIXED and started at 0h; it never exercises a non-ATIVA SINGLE booking or a CANCELADA/BLOQUEADA occurrence, both named by AVU-27 |
| C28 | `src/modules/credits/services/__tests__/booking-cancellations.int.test.ts` > `accepts only one concurrent avulsa notice` | yes |
| C29 | `src/modules/credits/services/__tests__/booking-cancellations.int.test.ts` > `withdraws an avulsa notice and restores the active booking` | yes |
| C30 | `src/modules/credits/services/__tests__/booking-cancellations.int.test.ts` > `refuses avulsa withdrawals when the spot is taken, started, cancelled or not a student notice` | no - covers all four refusal cases but asserts only the error result; it never asserts that no record/composition/credit changed, which AVU-30 requires |
| C31 | `src/modules/credits/services/__tests__/studio-cancellation.int.test.ts` > `cancels an avulsa without generating a credit`; `src/modules/bookings/services/__tests__/occurrences.int.test.ts` > `counts a studio-cancelled avulsa without a credit` | yes |
| C32 | `src/modules/credits/services/__tests__/booking-cancellations.int.test.ts` > `withdraws an avulsa notice and restores the active booking`; walk `retirada do aviso devolve a participante e mostra feedback de sucesso sem crédito` | yes |
| C33 | `src/modules/credits/services/__tests__/booking-cancellations.int.test.ts` > `accepts only one concurrent avulsa withdrawal`; `serializes an avulsa withdrawal with the last spot` | yes |
| C34 | `src/modules/credits/__tests__/actions.int.test.ts` > `refuses avulsa notice and withdrawal without an admin session` | yes |
| C35 | `src/modules/credits/domain/__tests__/absence-policy.test.ts` > `resolves every supported absence combination from one function` | yes |
| C36 | `src/modules/credits/domain/__tests__/absence-policy.test.ts` > `resolves every SINGLE channel as no credit` | yes |
| C37 | `src/modules/credits/domain/__tests__/absence-policy.test.ts` > `resolves FIXED at 24 hours and 23 hours 59 minutes`; `src/modules/credits/services/__tests__/cancellations.int.test.ts` > `grants a credit at exactly 24 hours` | yes |
| C38 | `src/modules/credits/domain/__tests__/absence-policy.test.ts` > `resolves MAKEUP at 24 hours and 23 hours 59 minutes`; `src/modules/credits/services/__tests__/booking-cancellations.int.test.ts` > `returns the same makeup credit with its original expiry at 24 hours` | yes |
| C39 | `src/modules/credits/domain/__tests__/absence-policy.test.ts` > `resolves EXPERIMENTAL as cancelled with a generated credit`; `src/modules/credits/services/__tests__/booking-cancellations.int.test.ts` > `cancels experimentals at 24 hours and 23 hours 59 minutes` | yes |
| C40 | `src/modules/credits/domain/__tests__/absence-policy.test.ts` > `covers every booking type and access channel` | yes |
| C41 | `src/modules/credits/services/__tests__/cancellations.int.test.ts` > `records the cancellation when the notice is 24 hours or more`; `src/modules/credits/services/__tests__/booking-cancellations.int.test.ts` > `restores early and late makeup notices with the original credit reservation`; `restores an experimental and deletes only its generated credit` | yes |

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| C1 proof does not prove that AVULSO requires name, phone and email | `src/modules/students/domain/__tests__/validators.test.ts:103-109` only asserts acceptance with all three present and null birth/plan; the required-fields test at `validators.test.ts:153-171` is not named; walk `/walk.mjs:147-159` checks rendered fields only | Name `requires name, phone and email for AVULSO` in C1's proof (or assert missing name/phone/email in the named test and verify rejection), and rerun proofs | `7690581` - C1 now cites `student validators > requires name, phone and email for AVULSO`; `proofs.md` green |
| C6 proof does not exercise filtering by AVULSO | `src/modules/students/domain/__tests__/list.test.ts:84-102` names only the ordering test, while filtering is in `filters students by AVULSO` at `list.test.ts:104-116`; `src/modules/ui/__tests__/student-list.test.ts:61-81` checks markup only | Name `filters students by AVULSO` in C6's proof (or extend the named test to assert the filtered result for status AVULSO), and rerun proofs | `7690581` - C6 now cites `student list > filters students by AVULSO`; `proofs.md` green |
| C27 test omits the non-ATIVA booking and CANCELADA/BLOQUEADA occurrence refusal cases | `src/modules/credits/services/__tests__/booking-cancellations.int.test.ts:1169-1212` tests missing booking, wrong type FIXED and started only; service guards for non-ATIVA and cancelled/blocked occurrences sit at `src/modules/credits/services/booking-cancellations.ts:113-122` with no SINGLE test | Extend `refuses invalid or started avulsa notices without changes` with a SINGLE booking in status CANCELADA/FALTA and sessions in CANCELADA and BLOQUEADA, asserting refusal and unchanged booking/composition/credits | `7690581` - C27 test covers non-ATIVA `SINGLE` and `CANCELADA`/`BLOQUEADA` sessions, asserting the full occurrence snapshot unchanged |
| C30 test never asserts that refused withdrawals leave no records changed | `src/modules/credits/services/__tests__/booking-cancellations.int.test.ts:1276-1344` asserts only `ok` false and an error substring for taken spot, started, cancelled occurrence and studio-cancelled booking | Assert booking row, occurrence composition and credits/credit transactions are unchanged after each of the four refusals | `7690581` - C30 test snapshots session, all bookings, composition, credits, transactions and credit uses before and after each of the four refusals |
