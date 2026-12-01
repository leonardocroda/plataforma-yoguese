# Crédito do Aviso de Falta Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: inline - regras, serviços, ação e tela estão na seção "Design (inline)" do spec; sem design.md separado
**Status**: Approved
**Approved**: 2026-11-30 - user: "Aprovar as tasks"
**Build**: `npm run build; npm run lint`
**Run rules**: `npx vitest run src/modules/credits/domain/__tests__/credit-rules.test.ts --reporter=verbose`
**Run cancellations**: `npx vitest run src/modules/credits/services/__tests__/cancellations.int.test.ts --reporter=verbose`
**Run makeups**: `npx vitest run src/modules/credits/services/__tests__/makeups.int.test.ts --reporter=verbose`
**Run actions**: `npx vitest run src/modules/credits/__tests__/actions.int.test.ts --reporter=verbose`
**Run studio**: `npx vitest run src/modules/credits/services/__tests__/studio-cancellation.int.test.ts --reporter=verbose`

---

## Test Coverage Matrix

> Gerada do codebase existente (`src/**/__tests__/*.test.ts` para domínio e `*.int.test.ts` com Testcontainers para serviços e actions) e do spec. Nenhum guideline de qualidade encontrado no repo: defaults fortes aplicados.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Domínio de créditos (vencimento ancorado na aula, validade por ocorrência e por data) | unit | Todos os branches; 1:1 com AVC-01..AVC-04; borda do 30º dia e do dia seguinte | `src/modules/credits/domain/__tests__/*.test.ts` | Run rules |
| Serviço de créditos e aviso (grant com vencimento explícito, registro do aviso, retirada) | integration | Cada AC de AVC-01..AVC-02, AVC-06..AVC-11, AVC-14..AVC-15, incluindo guardas e atomicidade | `src/modules/credits/services/__tests__/*.int.test.ts` | Run cancellations |
| Serviço de reposição (ocorrência precisa acontecer até o vencimento, elegibilidade por data) | integration | AVC-03, AVC-04 e regressão de AVC-05 | `src/modules/credits/services/__tests__/makeups.int.test.ts` | Run makeups |
| Server action de retirada | integration | Happy path com sessão de admin + recusa sem sessão + erro de aviso inexistente | `src/modules/credits/__tests__/*.int.test.ts` | Run actions |
| UI da grade (botão de retirar aviso) | none | Julgada pelo walk (browser) + build gate; a regra por trás é testada no serviço e na action | - | walk + Build |

## Gate Check Commands

> Geradas dos scripts do repo (`package.json`) - confirmar antes do Execute.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | Tasks com unit tests apenas | `npx vitest run --exclude "**/*.int.test.ts"` |
| Full | Tasks com integration tests | `npx vitest run` |
| Build | Fim de fase ou task de UI/config | `npm run build; npm run lint` |

**Pre-requisito do `Run cancellations`/`Run makeups`/`Run actions`/`Run studio`**: Docker rodando (Testcontainers cria um Postgres descartável por suite).

---

## Execution Plan

Phases are ordered and run sequentially - each phase completes before the next begins, and tasks within a phase execute in order.

### Phase 1: Regra de vencimento

```
T1 → T2
T1 → T3
```

### Phase 2: Retirada do aviso

```
T2 → T4 → T5 → T6
```

---

## Task Breakdown

### T1: Regras de vencimento ancorado na aula e validade por ocorrência

**What**: funções puras que calculam o fim do 30º dia após a data da aula, dizem se uma ocorrência começa até o vencimento e se uma data cabe no vencimento
**Where**: `src/modules/credits/domain/credit-rules.ts`
**Depends on**: None
**Reuses**: `studioInstant`, `addDays` e `creditExpiresAt` de `src/modules/credits/domain/credit-rules.ts`; fuso de `src/modules/classes/domain/occurrences.ts`
**Requirement**: AVC-01, AVC-02, AVC-03, AVC-04

**Done when**:

- [x] `absenceCreditExpiresAt("2026-11-30")` devolve o instante de 23:59:59.999 de 2026-12-30 no fuso America/Sao_Paulo
- [x] `isCreditValidForOccurrence` aceita uma ocorrência no próprio dia do vencimento e recusa a do dia seguinte
- [x] `isCreditValidForDate` aceita a data do vencimento e recusa o dia seguinte
- [x] `creditExpiresAt` continua devolvendo geração + 30 dias para as origens de estúdio e manual
- [x] Testes unitários cobrem a borda do 30º dia, o dia seguinte e a data da aula
- [x] Gate check passa: `npx vitest run --exclude "**/*.int.test.ts"`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(credits): ancora o vencimento do credito na data da aula`

---

### T2: Vencimento explícito no grant e âncora no aviso de falta

**What**: `grantCredit` aceita `expiresAt` opcional e `registerNonAttendance` passa o vencimento ancorado na data da aula; créditos existentes não são tocados
**Where**: `src/modules/credits/services/credits.ts`
**Depends on**: T1
**Reuses**: `absenceCreditExpiresAt` (T1), `grantCredit` e `registerNonAttendance` atuais
**Requirement**: AVC-01, AVC-02, AVC-06

**Done when**:

- [x] `GrantCreditInput` ganha `expiresAt?: Date`; sem ele, o grant mantém `creditExpiresAt(generatedAt)`
- [x] `registerNonAttendance` passa `absenceCreditExpiresAt(session.sessionDate)` ao grant
- [x] Teste de integração com aviso 40 dias antes da aula prova que `generatedAt + 30 dias < expiresAt` e que o vencimento é o fim do 30º dia após a aula
- [x] Teste de integração insere um crédito de aviso antigo com vencimento próprio e prova que uma leitura/novo aviso não altera esse vencimento
- [x] Teste de integração confirma que o crédito continua `DISPONIVEL` e pode ser lido antes da aula
- [x] Gate check passa: `npx vitest run`

**Tests**: integration
**Gate**: full

**Commit**: `feat(credits): vencimento do aviso ancorado na aula perdida`

---

### T3: Reposição precisa acontecer até o vencimento

**What**: `createBooking` recusa uma reposição cuja ocorrência começa depois do vencimento do crédito, e `getMakeupEligibility` só considera créditos que cobrem a data consultada
**Where**: `src/modules/bookings/services/bookings.ts`
**Depends on**: T1
**Reuses**: `lockCreditForUse` e `isCreditValidForOccurrence`/`isCreditValidForDate` (T1); serviços de reposição em `src/modules/credits/services/makeups.ts`
**Requirement**: AVC-03, AVC-04, AVC-05

**Done when**:

- [x] `createBooking` valida a ocorrência contra `credit.expiresAt` depois de travar o crédito e recusa com `field: "creditId"` sem criar reserva
- [x] `getMakeupEligibility` filtra os créditos disponíveis pela data consultada
- [x] Teste de integração recusa reposição no dia seguinte ao vencimento e mantém o crédito `DISPONIVEL`
- [x] Teste de integração aceita reposição no próprio dia do vencimento
- [x] Teste de integração prova que a elegibilidade é falsa para uma data depois do vencimento
- [x] Teste de regressão confirma que o crédito de estúdio continua vencendo 30 dias após a geração (asserção existente em `studio-cancellation.int.test.ts`)
- [x] Gate check passa: `npx vitest run`

**Tests**: integration
**Gate**: full

**Commit**: `feat(credits): reposicao precisa acontecer ate o vencimento`

---

### T4: Retirada do aviso de falta no serviço

**What**: `withdrawNonAttendance` valida os guardas e apaga, em uma transação, as transações do crédito, o crédito e o registro FIXED do aviso
**Where**: `src/modules/credits/services/cancellations.ts`
**Depends on**: T2
**Reuses**: `registerNonAttendance`, `hoursUntilOccurrence` e os enums de `bookings`/`credits`
**Requirement**: AVC-07, AVC-08, AVC-09, AVC-10, AVC-11, AVC-14, AVC-15

**Done when**:

- [x] `withdrawNonAttendance(db, { bookingId }, now)` devolve o aluno, a ocorrência e se removeu crédito
- [x] Retirada de aviso com crédito `DISPONIVEL` apaga o aviso, o crédito e as transações, e a composição volta a contar o aluno
- [x] Retirada de aviso sem crédito apaga somente o aviso e a composição volta a contar o aluno
- [x] Crédito `RESERVADO` ou `UTILIZADO` recusa a retirada e mantém aviso, crédito e reposição intactos
- [x] Aula já iniciada recusa a retirada sem alterar nada
- [x] Ocorrência `CANCELADA` ou registro que não é aviso do aluno recusa a retirada
- [x] Recusa mantém aviso e crédito no banco (atomicidade)
- [x] Novo aviso depois da retirada gera um novo crédito normalmente
- [x] Gate check passa: `npx vitest run`

**Tests**: integration
**Gate**: full

**Commit**: `feat(credits): retirada de aviso de falta antes da aula`

---

### T5: Server action de retirada

**What**: `withdrawNonAttendanceAction({ bookingId })` exige sessão de ADMIN e delega ao serviço
**Where**: `src/modules/credits/actions.ts`
**Depends on**: T4
**Reuses**: `adminContext` e o padrão das demais actions de crédito
**Requirement**: AVC-07, AVC-13

**Done when**:

- [x] Action chama `withdrawNonAttendance` com o `bookingId` e devolve o resultado do serviço
- [x] Teste de integração com sessão de admin retira o aviso e devolve o aluno
- [x] Teste de integração sem sessão recusa a action (redirect ao login)
- [x] Teste de integração com aviso inexistente devolve erro claro
- [x] Gate check passa: `npx vitest run`

**Tests**: integration
**Gate**: full

**Commit**: `feat(credits): action de retirada de aviso`

---

### T6: Botão de retirar aviso na grade

**What**: o painel da ocorrência em `/grade` mostra "Retirar aviso" junto de cada aviso retirável e atualiza o painel após o sucesso
**Where**: `src/app/(admin)/grade/booking-forms.tsx`
**Depends on**: T5
**Reuses**: `TurmaPanel`, `Feedback` e o padrão de `OccurrenceBlockForm` (`useActionState` + `router.refresh()`)
**Requirement**: AVC-12

**Done when**:

- [x] Cada aviso do painel ganha o botão "Retirar aviso" quando a ocorrência ainda não começou
- [x] O botão não aparece em data passada nem depois do início da aula
- [x] O sucesso mostra feedback, o aviso desaparece e o aluno volta à lista de fixos
- [x] A recusa mostra a mensagem do serviço sem alterar a tela
- [x] Gate check passa: `npm run build; npm run lint`

**Tests**: none
**Gate**: build

**Commit**: `feat(grade): retirar aviso de falta no painel da ocorrencia`

---

## Checks

**C1** - O crédito de aviso vence às 23:59:59.999 do 30º dia após a data da aula, no fuso do estúdio (AVC-01, AC 1)
Proof: run rules | ✓ credit rules > absence credit expires at the end of the 30th day after the class

**C2** - Um aviso dado 40 dias antes da aula gera crédito que continua válido depois da aula e vence 30 dias após ela (AVC-02, AC 2)
Proof: run cancellations | ✓ non attendance > anchors the absence credit to the missed class date

**C3** - Reposição marcada para depois do vencimento é recusada sem reservar o crédito (AVC-03, AC 3)
Proof: run makeups | ✓ makeups > refuses a makeup after the credit expiry

**C4** - Reposição marcada para o próprio dia do vencimento é aceita (AVC-04, AC 4)
Proof: run makeups | ✓ makeups > accepts a makeup on the credit expiry day

**C5** - Créditos de estúdio continuam vencendo 30 dias após a geração (AVC-05, AC 5)
Proof: run studio | ✓ studio cancellation > grants one credit per affected fixed student

**C6** - Crédito de aviso já gravado mantém o vencimento original (AVC-06, AC 6)
Proof: run cancellations | ✓ non attendance > keeps the expiry of an existing absence credit

**C7** - Retirar aviso com crédito disponível apaga aviso, crédito e transações, e devolve o aluno à turma (AVC-07, AC 1)
Proof: run cancellations | ✓ non attendance > withdraws a notice with an available credit

**C8** - Retirar aviso sem crédito apaga somente o aviso e devolve o aluno à turma (AVC-08, AC 2)
Proof: run cancellations | ✓ non attendance > withdraws an absence without a credit

**C9** - Retirar aviso com crédito reservado ou utilizado é recusado sem alterar nada (AVC-09, AC 3)
Proof: run cancellations | ✓ non attendance > refuses to withdraw a reserved or used credit

**C10** - Retirar aviso depois do início da aula é recusado sem alterar nada (AVC-10, AC 4)
Proof: run cancellations | ✓ non attendance > refuses to withdraw after the class starts

**C11** - Retirar aviso de ocorrência cancelada pelo estúdio ou registro que não é aviso do aluno é recusado (AVC-11, AC 5)
Proof: run cancellations | ✓ non attendance > refuses to withdraw a studio cancellation or a non-notice

**C12** - Na grade, "Retirar aviso" remove o aviso e mostra o aluno de volta entre os fixos (AVC-12, AC 6)
Proof: walk - no painel da ocorrência, o botão "Retirar aviso" some com o aviso e o aluno volta à lista de fixos

**C13** - A action de retirada recusa chamada sem sessão de ADMIN (AVC-13, AC 7)
Proof: run actions | ✓ credit actions > refuses a withdrawal without an admin session

**C14** - Uma recusa da retirada mantém aviso e crédito intactos (AVC-14, AC 8)
Proof: run cancellations | ✓ non attendance > keeps the notice and credit intact when the withdrawal is refused

**C15** - Um novo aviso depois da retirada gera um novo crédito (AVC-15, AC 9)
Proof: run cancellations | ✓ non attendance > grants a new credit when the notice is registered again after a withdrawal

---

## Handoff

The feature's live state, written as it happens - a compaction gives no warning.

**Settled mid-build:** none
**Dispatched:** none
**Walked:** 2026-11-30 - `node .specs/features/credito-aviso-falta/walk.mjs` no dev server :3001: 9 pass, 0 fail - o aviso futuro gerado pela grade ganhou o botão "Retirar aviso", a retirada removeu o aviso, devolveu o aluno aos fixos e apagou o crédito do banco; o aviso de data passada apareceu em modo de leitura e sem o botão.

---

## Phase Execution Map

Visual representation of task ordering. Phases run in sequence, and tasks within a phase run in order:

```
Phase 1 → Phase 2

Phase 1:  T1 ----→ T2
          T1 ----→ T3
Phase 2:  T2 ----→ T4 ----→ T5 ----→ T6
```
