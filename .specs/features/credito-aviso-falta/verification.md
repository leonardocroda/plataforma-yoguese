# credito-aviso-falta verification

**Verdict**: PASS
**Proofs**: `proofs.md` at eafcb70
**Verifier**: independent sub-agent (author != verifier)

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `credit-rules.test.ts` `absence credit expires at the end of the 30th day after the class` | yes - asserts the exact ISO instant `2026-12-31T02:59:59.999Z` for a `2026-11-30` class, and the month rollover, at the unit layer the matrix names |
| C2 | `cancellations.int.test.ts` `anchors the absence credit to the missed class date` | yes - 40 days of notice, asserts the expiry equals `absenceCreditExpiresAt(date)` and is later than `generatedAt + 30 days` |
| C3 | `makeups.int.test.ts` `refuses a makeup after the credit expiry` | yes - books before the expiry for a class after it, asserts refusal with `field: "creditId"`, no booking, credit still `DISPONIVEL` with `usedBookingId` null |
| C4 | `makeups.int.test.ts` `accepts a makeup on the credit expiry day` | yes - asserts `ok`, credit `RESERVADO` and `usedBookingId` pointing at the created booking |
| C5 | `studio-cancellation.int.test.ts` `grants one credit per affected fixed student` | yes - asserts `expiresAt - generatedAt === 30 days` for every `CANCELAMENTO_ESTUDIO` credit; the `CONCESSAO_MANUAL` half is held in the tree by `credits.int.test.ts` `grants a manual credit with a 30 day expiry and a transaction` |
| C6 | `cancellations.int.test.ts` `keeps the expiry of an existing absence credit` | yes - além da linha gravada, lê o crédito antigo por `listStudentCredits` e afirma o vencimento original na saída que a grade e a elegibilidade usam |
| C7 | `cancellations.int.test.ts` `withdraws a notice with an available credit` | yes - cobre o crédito `DISPONIVEL` e também um crédito marcado `CANCELADO`: aviso, crédito e transações saem e o aluno volta aos fixos |
| C8 | `cancellations.int.test.ts` `withdraws an absence without a credit` | yes - cobre o vínculo ativo e o vínculo encerrado na data da aula: o aviso sai, mas o aluno não volta (`fixedCount` 0, 8 vagas) |
| C9 | `cancellations.int.test.ts` `refuses to withdraw a reserved or used credit` | yes - exercises both `RESERVADO` and `UTILIZADO`, asserts the field and message, and that the notice stays `CANCELADA` and the credit keeps its status |
| C10 | `cancellations.int.test.ts` `refuses to withdraw after the class starts` | yes - withdraws at exactly the class start instant, asserts `classSessionId` refusal and both rows still present |
| C11 | `cancellations.int.test.ts` `refuses to withdraw a studio cancellation or a non-notice` | yes - covers a `CANCELADA` session and a `FIXED/ATIVA` booking, asserts the refusal and the untouched rows |
| C12 | `.specs/features/credito-aviso-falta/walk.mjs` (C12 walk) | yes - registers the notice through the grade, withdraws with the "Retirar aviso" button, asserts the notice text is gone, a `/alunos/<id>` roster link is back, and the booking and credit leave the DB |
| C13 | `actions.int.test.ts` `refuses a withdrawal without an admin session` | yes - clears the session cookie and asserts the action rejects with a `/login` redirect before touching the DB |
| C14 | `cancellations.int.test.ts` `keeps the notice and credit intact when the withdrawal is refused` | yes - mantém a recusa intacta e acrescenta duas retiradas concorrentes: exatamente uma conclui, a outra recusa por "nao encontrado", sem sobras |
| C15 | `cancellations.int.test.ts` `grants a new credit when the notice is registered again after a withdrawal` | yes - asserts a new credit id, `DISPONIVEL`, exactly one credit and one booking after the new notice |

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| C14 proves a refusal, not the transaction | `cancellations.int.test.ts:766` refuses at `hoursUntilOccurrence <= 0` before any delete, so it is green without the `db.transaction` wrapper and does not cover the "two withdrawals, exactly one concludes" edge (AVC-14) | force a failure after the credit delete and assert the credit/transactions are still there, or race two withdrawals and assert one `ok` and one "nao encontrado" | `68e60fc` - o teste mantém a recusa intacta e corre duas retiradas simultâneas: uma conclui, a outra recusa por "nao encontrado", e o aluno não deixa reserva, crédito nem transação; C14 volta a `yes` |
| C6 checks the stored row, not the expiry the app reads | `cancellations.int.test.ts:259` asserts `credits.expires_at` only; `listStudentCredits`, which the grade and eligibility read, is never called for that credit | after the new notice, assert `listStudentCredits` returns the old credit with the original `expiresAt` | `68e60fc` - o teste também lê o crédito antigo por `listStudentCredits` e afirma o vencimento original; C6 volta a `yes` |
| C7 misses the cancelled-credit case the spec names | `cancellations.int.test.ts:543` withdraws a `DISPONIVEL` credit only; Edge Cases line 121 (AVC-07) says a manually cancelled credit is deleted too, and no test covers it | withdraw a notice whose credit is `CANCELADO` and assert the notice, credit and transactions are gone and the student counts as fixed | `68e60fc` - o teste retira também um aviso com crédito `CANCELADO` e afirma aviso, crédito e transações apagados com o aluno de volta aos fixos; C7 volta a `yes` |
| C8 misses the closed-enrollment branch the spec names | `cancellations.int.test.ts:584` keeps the enrollment active; Edge Cases line 123 (AVC-08) says the student counts back only when the enrollment still covers the date | end the enrollment before the withdrawal and assert the notice is gone and the student does not count as fixed | `68e60fc` - o teste encerra o vínculo na data da aula e afirma que o aviso sai sem o aluno voltar (`fixedCount` 0, 8 vagas); C8 volta a `yes` |

## Rodada 2 - correções

Os 4 findings foram fechados em `68e60fc`; as linhas C6, C7, C8 e C14 voltaram a `yes` porque os testes que elas nomeiam passaram a segurar o valor do critério. Depois das correções, `check_proofs.py credito-aviso-falta` rodou 17 provas, 17 pass, 0 fail, no HEAD `eafcb70`, com a árvore limpa.
