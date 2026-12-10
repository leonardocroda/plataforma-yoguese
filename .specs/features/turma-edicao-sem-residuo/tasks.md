# Turma Edição Sem Resíduo Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: none - mudança de regra de serviço e de cópia, sem decisão de arquitetura.
**Status**: Approved
**Approved**: 2026-12-10 - user: "sim" (aprovou as 4 tasks, a matriz de testes e a mudança dos três testes existentes)
**Build**: `npm run build; npm run lint`
**Run sessions**: `npx vitest run src/modules/bookings/services/__tests__/sessions.int.test.ts --reporter=verbose`
**Run classes**: `npx vitest run src/modules/classes --reporter=verbose`
**Run message**: `npx vitest run src/modules/classes/domain/__tests__/schedule-edit-message.test.ts --reporter=verbose`

---

## Test Coverage Matrix

> Gerada do codebase e do spec - confirmar antes do Execute. Guidelines encontradas: nenhuma (`AGENTS.md` ausente; `package.json` define `test` = `vitest run`; integração usa Testcontainers em `src/test/postgres.ts`).

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Serviço de fechamento da grade antiga (`cancelFutureSessions`) | integration | Todas as ramificações: vazia, reserva, crédito, experimental, reagendamento, bloqueada, passada, cancelada de edição anterior | `src/modules/bookings/services/__tests__/*.int.test.ts` | `npx vitest run src/modules/bookings/services/__tests__/sessions.int.test.ts --reporter=verbose` |
| Serviço de edição de turma (`updateSlot`) e resumo | integration | Contagem de removidas x mantidas com histórico e créditos | `src/modules/classes/services/__tests__/*.int.test.ts` | `npx vitest run src/modules/classes --reporter=verbose` |
| Domínio de apresentação (mensagem do resumo) | unit | Cada ramificação da cópia: zero, um e muitos em cada número | `src/modules/classes/domain/__tests__/*.test.ts` | `npx vitest run src/modules/classes/domain/__tests__/schedule-edit-message.test.ts --reporter=verbose` |
| Componente do formulário de edição (`turma-edit-forms.tsx`) | none | Build gate; a regra da cópia mora no domínio testado | `src/app/(admin)/turmas/*.tsx` | `npm run build; npm run lint` |

## Gate Check Commands

> Gerados do `package.json` - confirmar antes do Execute.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | Task só com teste de unidade | `npx vitest run <arquivo> --reporter=verbose` |
| Full | Task com teste de integração | `npx vitest run src/modules/bookings/services/__tests__/sessions.int.test.ts src/modules/classes --reporter=verbose` |
| Build | Task de componente e fechamento | `npm run build; npm run lint` |

---

## Execution Plan

### Phase 1: Serviço, contrato e cópia

Uma fase só; o serviço vem primeiro porque define os tipos e o comportamento que o resumo e a cópia consomem.

```
T1 → T2 → T3 → T4
```

---

## Task Breakdown

### T1: Apagar as ocorrências vazias da grade antiga na edição

**What**: `cancelFutureSessions` apaga, depois de cancelar, as sessões que ela mesma fechou e que não têm nenhuma linha em `bookings`, `credits`, `experimentals` ou `experimental_reschedules`; devolve `removedOccurrences` no resumo.
**Where**: `src/modules/bookings/services/sessions.ts`
**Depends on**: None
**Reuses**: `ScheduleEditSummary` e o laço de `cancelOccurrenceByStudio`/`cancelOccurrenceByScheduleEdit` já existentes

**Done when**:

- [x] Só as sessões fechadas por esta chamada entram na limpeza (a lista vem do select `AGENDADA`/`BLOQUEADA` futuras)
- [x] `ScheduleEditSummary` ganha `removedOccurrences`; `cancelledOccurrences` passa a contar só as que ficaram `CANCELADA`
- [x] `removedOccurrences` é 0 quando a sessão não pôde ser cancelada (`cancelled.ok === false`)
- [x] Nenhuma linha de reserva, crédito, experimental ou reagendamento é apagada
- [x] Testes de integração em `sessions.int.test.ts` cobrindo vazia, reserva, crédito, experimental, reagendamento, bloqueada, passada e cancelada de edição anterior
- [x] Os três testes de `classes.int.test.ts` que dependiam do resíduo passam a afirmar a regra nova (sessão apagada; reativação usa cancelamento do estúdio para provar que não ressuscita), sem enfraquecer asserção nenhuma
- [x] Gate: `npx vitest run src/modules/bookings/services/__tests__/sessions.int.test.ts src/modules/classes --reporter=verbose` — 9 arquivos / 108 testes verdes

**Tests**: integration
**Gate**: full

**Commit**: `fix(bookings): delete empty old-schedule occurrences on a schedule edit`

---

### T2: Resumo da edição informa removidas e mantidas

**What**: `SlotUpdateResult.scheduleEdit` expõe `removedOccurrences` junto de `cancelledOccurrences` e `grantedCredits`.
**Where**: `src/modules/classes/services/classes.ts`
**Depends on**: T1
**Reuses**: `SlotUpdateResult` e a chamada a `cancelFutureSessions` já existentes

**Done when**:

- [x] Tipo `SlotUpdateResult` carrega `removedOccurrences`
- [x] Teste de integração em `classes.int.test.ts` com uma ocorrência vazia e uma com histórico afirma `removedOccurrences = 1`, `cancelledOccurrences = 1` e os créditos gerados
- [x] Gate: `npx vitest run src/modules/classes --reporter=verbose` — 8 arquivos / 92 testes verdes

**Tests**: integration
**Gate**: full

**Commit**: `feat(classes): report removed old-schedule occurrences in the edit summary`

---

### T3: Mensagem do resumo como regra de domínio testável

**What**: função pura `scheduleEditMessage` que monta a cópia aprovada a partir do resumo.
**Where**: `src/modules/classes/domain/schedule-edit-message.ts`
**Depends on**: T2
**Reuses**: `ScheduleEditSummary` de `sessions.ts`

**Done when**:

- [x] A mensagem é exatamente `Turma atualizada. N ocorrências da grade antiga removidas, M canceladas com histórico e K créditos gerados.` com singular/plural correto em cada número (inclui zero)
- [x] Testes unitários em `src/modules/classes/domain/__tests__/schedule-edit-message.test.ts` para zero, um e muitos em cada contagem
- [x] Gate: `npx vitest run src/modules/classes/domain/__tests__/schedule-edit-message.test.ts --reporter=verbose` — 3 testes verdes

**Tests**: unit
**Gate**: quick

**Commit**: `feat(classes): format the schedule edit summary message`

---

### T4: Formulário de edição usa a mensagem nova

**What**: o feedback da edição passa a chamar `scheduleEditMessage` em vez de montar a cópia inline.
**Where**: `src/app/(admin)/turmas/turma-edit-forms.tsx`
**Depends on**: T3
**Reuses**: `plural` existente e o `ActionFeedback`

**Done when**:

- [x] A cópia exibida vem de `scheduleEditMessage` e cobre removidas, canceladas com histórico e créditos
- [x] Nenhuma outra string de feedback da edição muda
- [x] Gate: `npm run build; npm run lint` — build ok, lint sem erros (2 warnings pré-existentes em `approval.int.test.ts`)

**Tests**: none
**Gate**: build

**Commit**: `feat(turmas): show removed and kept occurrences in the edit feedback`

---

## Checks

**Run sessions**: `npx vitest run src/modules/bookings/services/__tests__/sessions.int.test.ts --reporter=verbose`
**Run classes**: `npx vitest run src/modules/classes --reporter=verbose`
**Run message**: `npx vitest run src/modules/classes/domain/__tests__/schedule-edit-message.test.ts --reporter=verbose`
**Build**: `npm run build; npm run lint`

**C1** - A ocorrência futura vazia da grade antiga não existe mais depois da edição (EDIT-01, AC 1)
Proof: run sessions | ✓ sessions > schedule edit deletes the empty future occurrence of the old schedule

**C2** - A ocorrência com reserva fica `CANCELADA` e a reserva não é apagada (EDIT-02, AC 2)
Proof: run sessions | ✓ sessions > schedule edit keeps the old occurrence that has a booking

**C3** - A ocorrência com crédito do estúdio fica `CANCELADA` e o crédito não é apagado (EDIT-02, AC 2)
Proof: run sessions | ✓ sessions > schedule edit keeps the old occurrence that has a studio credit

**C4** - A ocorrência de experimental aprovada fica `CANCELADA` e a experimental não é apagada (EDIT-02, AC 2)
Proof: run sessions | ✓ sessions > schedule edit keeps the old occurrence of an approved experimental

**C5** - A ocorrência citada por reagendamento fica `CANCELADA` e o reagendamento não é apagado (EDIT-02, AC 2)
Proof: run sessions | ✓ sessions > schedule edit keeps the old occurrence referenced by a reschedule

**C6** - A limpeza não apaga nenhuma reserva, crédito, experimental ou reagendamento (EDIT-03, AC 3)
Proof: run sessions | ✓ sessions > schedule edit cleaning never deletes bookings, credits, experimentals or reschedules

**C7** - Sessão anterior ao dia da edição nunca é apagada, com ou sem histórico (EDIT-04, AC 4; EDIT-10)
Proof: run sessions | ✓ sessions > schedule edit never deletes a past occurrence of the old schedule

**C8** - A ocorrência bloqueada vazia da grade antiga é apagada e não gera crédito de estúdio (EDIT-05, AC 5)
Proof: run sessions | ✓ sessions > schedule edit deletes the empty blocked occurrence without studio credits

**C9** - O resíduo `CANCELADA` de uma edição anterior fica como está (EDIT-08)
Proof: run sessions | ✓ sessions > schedule edit keeps a cancelled occurrence from a previous edit

**C10** - Edição só de horário mostra as datas `AGENDADA` com o novo horário na leitura seguinte (EDIT-07, AC 7)
Proof: run classes | ✓ classes > a time-only edit keeps the empty old occurrences scheduled with the new time

**C11** - Voltar para o dia original recria as datas como `AGENDADA` (EDIT-09)
Proof: run classes | ✓ classes > editing the weekday back recreates the deleted dates as scheduled

**C12** - O resumo conta 1 removida e 1 cancelada com histórico e os créditos gerados (EDIT-06, AC 6)
Proof: run classes | ✓ classes > schedule edit summary counts the removed and the kept old occurrences

**C13** - A mensagem mostra removidas, canceladas com histórico e créditos, com singular e plural (premissa aprovada do feedback)
Proof: run message | ✓ schedule edit message > reports removed, kept and granted credits

---

## Handoff

The feature's live state, written as it happens - a compaction gives no warning.

**Settled mid-build:** none
**Dispatched:** none
**Walked:** none

---

## Phase Execution Map

```
Phase 1:  T1 ------→ T2 ------→ T3 ------→ T4
```

Uma fase, um batch, execução inline (4 tasks, ≤ ~8).
