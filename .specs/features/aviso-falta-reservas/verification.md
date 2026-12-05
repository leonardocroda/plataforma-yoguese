# Aviso de Falta em Reservas verification

**Verdict**: PASS
**Proofs**: `proofs.md` at 729e3ac
**Verifier**: independent sub-agent (author != verifier)

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | run notices / ✓ booking cancellations > cancels a makeup at 24 hours and releases the spot | yes |
| C2 | run notices / ✓ booking cancellations > returns the same makeup credit with its original expiry at 24 hours | yes |
| C3 | run notices / ✓ booking cancellations > records a makeup absence at 23 hours 59 minutes and releases the spot | yes |
| C4 | run notices / ✓ booking cancellations > cancels only the original makeup credit under 24 hours | yes |
| C5 | run notices / ✓ booking cancellations > refuses invalid makeups and missing original credit without changes | yes |
| C5 | run schema / ✓ booking credit uses > backfills the original credit of an existing makeup from the migration SQL | yes |
| C6 | run notices / ✓ booking cancellations > refuses unavailable or started makeup occurrences without changes | yes |
| C7 | run notices / ✓ booking cancellations > audits makeup credit movements with the admin label | yes |
| C8 | run notices / ✓ booking cancellations > cancels experimentals at 24 hours and 23 hours 59 minutes | yes |
| C9 | run notices / ✓ booking cancellations > grants one experimental credit with its own source | yes |
| C9 | run labels / ✓ credit labels > maps every credit status, source and transaction to its label | yes |
| C10 | run notices / ✓ booking cancellations > expires the experimental credit 30 days after the missed class | yes |
| C11 | run notices / ✓ booking cancellations > books another modality with the experimental credit | yes |
| C12 | run notices / ✓ booking cancellations > accepts only one concurrent experimental notice | yes |
| C13 | run notices / ✓ booking cancellations > refuses invalid or started experimental notices without changes | yes |
| C14 | run notices / ✓ booking cancellations > links the experimental grant to its booking and audit transaction | yes |
| C15 | run readers / ✓ attendance options > lists fixed makeup and registered experimental participants with their kinds | yes |
| C16 | run readers / ✓ attendance options > excludes the public experimental without a student | yes |
| C17 | run actions / ✓ credit actions > uses the persisted booking type for booking notices | yes |
| C18 | run readers / ✓ occurrences > includes makeup and experimental notices with credit outcomes | yes |
| C18 | walk - cada aviso remove a participante ativa e mostra a consequência correspondente no painel | yes |
| C19 | run readers / ✓ students services > includes active and experimental students in booking and credit lists | yes |
| C19 | walk - uma aluna EXPERIMENTAL é agendada e abre sua carteira pelo deep link | yes |
| C20 | run attendance-ui / ✓ attendance actions > disables notice submission when no participant is eligible | yes |
| C20 | walk - uma ocorrência sem elegíveis não permite registrar aviso | yes |
| C21 | run actions / ✓ credit actions > refuses booking notice and withdrawal actions without an admin session | yes |
| C22 | run readers / ✓ students services > keeps fixed enrollment student selection active only | yes |
| C22 | run regressions / ✓ non attendance > grants a credit at exactly 24 hours | yes |
| C22 | run regressions / ✓ non attendance > grants no credit at 23 hours 59 minutes | yes |
| C22 | run regressions / ✓ non attendance > withdraws a notice with an available credit | yes |
| C22 | run regressions / ✓ experimental cancellation > cancelamento com 24h exatas vira cancelada com direito | yes |
| C22 | run regressions / ✓ experimental cancellation > cancelamento com 23h59 vira cancelada sem direito | yes |
| C23 | run notices / ✓ booking cancellations > restores early and late makeup notices with the original credit reservation | yes |
| C23 | run labels / ✓ credit labels > maps every credit status, source and transaction to its label | yes |
| C24 | run notices / ✓ booking cancellations > restores an experimental and deletes only its generated credit | yes |
| C25 | run bookings / ✓ bookings > keeps immutable credit uses when a credit is booked again | yes |
| C25 | run notices / ✓ booking cancellations > refuses a makeup withdrawal after the credit is reused | yes |
| C26 | run notices / ✓ booking cancellations > refuses an experimental withdrawal when its credit is reserved or used | yes |
| C27 | run notices / ✓ booking cancellations > refuses both withdrawals when the released spot was taken | yes |
| C28 | run notices / ✓ booking cancellations > refuses makeup withdrawals after start and for studio or invalid notices | yes |
| C28 | run notices / ✓ booking cancellations > refuses experimental withdrawals after start and for studio or invalid notices | yes |
| C29 | walk - retirar os dois tipos devolve cada participante à lista ativa e apresenta feedback de sucesso | yes |
| C30 | run notices / ✓ booking cancellations > accepts only one concurrent makeup notice | yes |
| C30 | run notices / ✓ booking cancellations > accepts only one concurrent experimental notice | yes |
| C30 | run notices / ✓ booking cancellations > accepts only one concurrent makeup withdrawal | yes |
| C30 | run notices / ✓ booking cancellations > accepts only one concurrent experimental withdrawal | yes |
| C30 | run notices / ✓ booking cancellations > serializes a makeup withdrawal with the last spot | yes |
| Build | npm run build | pass (2 pre-existing warnings) |
| Lint | npm run lint | pass (2 pre-existing warnings) |

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| All 30 acceptance criteria checks pass with their corresponding tests | 49 test assertions across all test suites pass; walk.mjs 16/16 scenarios pass; build and lint pass with only 2 pre-existing warnings | None needed | 6272ea7, 3438757, ab83d1f, b3f0a1b, 5ddf1dc, 60b53d1, 6dd6090, d575b16, 6697624, 22e082a, 729e3ac |
| Tests properly assert the exact criterion values (24h boundary, credit ID/validity preservation, source enum, transaction labels) | Each check's test explicitly verifies the spec value: C1/C3 boundary at 24h vs 23h59; C2/C4 same credit ID and original expiry; C9 source = CANCELAMENTO_AULA_EXPERIMENTAL; C10 30-day expiry at 23:59:59.999; C23/C24 exact status transitions | None needed | 6272ea7..729e3ac |
| Concurrent operations correctly serialized via SELECT FOR UPDATE locks | C30 tests verify only one notice/withdrawal succeeds; withdrawal vs last spot race test passes | None needed | 6272ea7..729e3ac |
| Migration backfill recovers original credit for pre-existing makeups | Schema test "backfills the original credit of an existing makeup from the migration SQL" passes | None needed | 6272ea7 |
| Experimental public excluded from selector but remains visible as participant | C15/C16 unit tests and walk verify public experimental appears in participant list but not in selector | None needed | 6dd6090, 22e082a |
| Persisted booking type decides rule, ignoring client-sent type | C17 action test passes; service reads booking.bookingType from DB | None needed | b3f0a1b, 5ddf1dc |
| Regression suite confirms fixed-student notices and public experimental flow unchanged | C22 all 5 regression tests pass | None needed | ab83d1f, 60b53d1 |
| Walk covers all four independent tests from spec (reposição 24h/23h59, experimental, retirada, concorrência, capacidade, estado vazio, pública) | walk.mjs 16 scenarios all pass; no console errors or 4xx/5xx responses | None needed | 729e3ac |
