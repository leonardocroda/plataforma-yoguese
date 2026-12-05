# Aviso de Falta em Reservas Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/aviso-falta-reservas/design.md`
**Status**: Done
**Approved**: 2026-12-04 - user: "Aprovar tasks"
**Build**: `npm run build; npm run lint`
**Run schema**: `npx vitest run src/db/__tests__/credit-schema.int.test.ts src/db/__tests__/booking-credit-uses.int.test.ts --reporter=verbose`
**Run bookings**: `npx vitest run src/modules/bookings/services/__tests__/bookings.int.test.ts --reporter=verbose`
**Run notices**: `npx vitest run src/modules/credits/services/__tests__/booking-cancellations.int.test.ts src/modules/credits/services/__tests__/makeups.int.test.ts --reporter=verbose`
**Run readers**: `npx vitest run src/modules/bookings/services/__tests__/participants.test.ts src/modules/bookings/services/__tests__/occurrences.int.test.ts src/modules/credits/domain/__tests__/attendance-options.test.ts src/modules/students/services/__tests__/students.int.test.ts --reporter=verbose`
**Run actions**: `npx vitest run src/modules/credits/__tests__/actions.int.test.ts --reporter=verbose`
**Run labels**: `npx vitest run src/modules/credits/domain/__tests__/labels.test.ts --reporter=verbose`
**Run attendance-ui**: `npx vitest run src/app/__tests__/attendance-actions.test.ts src/app/__tests__/credit-students.test.ts src/app/__tests__/brand-copy.test.ts --reporter=verbose`
**Run regressions**: `npx vitest run src/modules/credits/services/__tests__/cancellations.int.test.ts src/modules/experimentals/services/__tests__/cancellation.int.test.ts --reporter=verbose`

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: `README.md` seção Testes e `vitest.config.ts`; sem AGENTS.md - strong defaults aplicados às regras novas.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Schema, migration e backfill | integration | Enum, PK/FKs, cascade, backfill real e isolamento dos fixtures | `src/db/__tests__/*.int.test.ts` | Run schema |
| Criação e leitura de reservas | integration | Vínculo original, histórico de usos e leitura dos avisos sem N+1 lógico | `src/modules/bookings/services/__tests__/*.int.test.ts` | Run bookings e Run readers |
| Aviso e retirada | integration | Todos os ACs e branches de 24h, crédito, vaga, reutilização, autorização de estado e concorrência | `src/modules/credits/services/__tests__/*.int.test.ts` | Run notices |
| Regras puras de participantes e labels | unit | Todos os tipos elegíveis, experimental pública excluída e todos os enums rotulados | `src/modules/**/__tests__/*.test.ts` | Run readers e Run labels |
| Listagens de alunas | integration | `ATIVO` e `EXPERIMENTAL` incluídos somente nas listagens corretas; demais status excluídos | `src/modules/students/services/__tests__/*.int.test.ts` | Run readers |
| Server actions | integration | Happy path dos dois tipos, tipo persistido, auditoria e recusa sem ADMIN | `src/modules/credits/__tests__/*.int.test.ts` | Run actions |
| Componentes e páginas | unit + browser walk | Markup dos estados e gestos completos; regras permanecem nos serviços | `src/app/__tests__/*.test.ts` e `.specs/features/aviso-falta-reservas/walk.mjs` | Run attendance-ui, Build e walk |
| Fluxos fixos e experimental pública | integration | Regressões atuais sem enfraquecer ou apagar asserções | `src/modules/credits/services/__tests__/cancellations.int.test.ts`, `src/modules/experimentals/services/__tests__/cancellation.int.test.ts` | Run regressions |

## Gate Check Commands

> Generated from `package.json`, `README.md` e `vitest.config.ts` - confirm before Execute. Docker é pré-requisito das tasks com Testcontainers.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | Após tasks somente com testes unitários | `npx vitest run --exclude "**/*.int.test.ts"` |
| Full | Após tasks com testes de integração | `npm test` |
| Build | Após tasks de interface e no fechamento | `npm run build; npm run lint` |

---

## Execution Plan

Phases are ordered and run sequentially - each phase completes before the next begins, and tasks within a phase execute in order.

### Phase 1: Persistência do crédito original

```
T1 → T2
```

### Phase 2: Registro dos avisos

```
T3 → T4
```

### Phase 3: Retirada dos avisos

```
T5 → T6
```

### Phase 4: Leitura e actions

```
T7 → T8 → T9
```

### Phase 5: Interface e walk

```
T10 → T11
```

Dependências entre fases:

```
T1 → T3
T2 → T3
T3 → T5
T4 → T6
T6 → T7
T3 → T9
T4 → T9
T5 → T9
T6 → T9
T9 → T10
```

Os batches previstos são Phase 1-3 (T1-T6, 6 tasks) e Phase 4-5 (T7-T11, 5 tasks). O uso de workers depende de aprovação explícita antes do Execute.

---

## Task Breakdown

### T1: Schema, migration e backfill de `booking_credit_uses`

**What**: adicionar `CANCELAMENTO_AULA_EXPERIMENTAL`, criar a tabela histórica com PK/FKs/cascade/índice e backfill pelo `used_booking_id` atual.
**Where**: `src/db/schema/credits.ts`
**Depends on**: None
**Reuses**: padrão de `credits`, migrations Drizzle e `clearTables`.
**Requirement**: AVR-05, AVR-09, AVR-22, AVR-25

**Done when**:

- [x] Enum e tabela seguem o Design, sem alterar créditos existentes.
- [x] Backfill preserva `booking.created_at` e usa `ON CONFLICT DO NOTHING`.
- [x] `clearTables` inclui a tabela nova.
- [x] 4 novos testes provam schema/constraints, histórico, backfill pelo SQL real da migration e cascade.
- [x] Gate: `npm test`; nenhum teste removido. 84 arquivos / 539 testes verdes.

**Tests**: integration
**Gate**: full
**Commit**: `feat(credits): persist original credit uses for bookings`

---

### T2: Gravar o crédito original ao agendar reposição

**What**: gravar `booking_credit_uses` na mesma transação de `createBooking`, preservando um vínculo por reserva e o histórico entre ciclos do mesmo crédito.
**Where**: `src/modules/bookings/services/bookings.ts`
**Depends on**: T1
**Reuses**: `reserveCredit` e a transação atual de `createBooking`.
**Requirement**: AVR-05, AVR-11, AVR-25

**Done when**:

- [x] Toda nova reposição grava o vínculo depois da reserva de crédito; falha desfaz a operação.
- [x] 2 novos testes provam a gravação e dois usos históricos do mesmo crédito sem sobrescrever o anterior.
- [x] Gate: `npm test`; 2 novos testes e toda a suíte passam. 84 arquivos / 541 testes verdes.

**Tests**: integration
**Gate**: full
**Commit**: `feat(bookings): link makeup to its original credit`

---

### T3: Aviso transacional da reposição

**What**: implementar a perna `MAKEUP` de `registerBookingNonAttendance` e delegar `cancelMakeup` a ela.
**Where**: `src/modules/credits/services/booking-cancellations.ts`
**Depends on**: T1, T2
**Reuses**: `hoursUntilOccurrence`, `isEligibleForCredit`, `returnCredit`, `cancelCredit` e `getOccurrenceComposition`.
**Requirement**: AVR-01, AVR-02, AVR-03, AVR-04, AVR-05, AVR-06, AVR-07, AVR-30

**Done when**:

- [x] Locks de ocorrência/reserva/crédito, guards e revalidações seguem o Design.
- [x] 24h devolve o mesmo crédito com o vencimento original; 23h59 cancela somente esse crédito.
- [x] `cancelMakeup` mantém sua interface e passa a registrar `FALTA` abaixo de 24h.
- [x] 8 novos testes cobrem AVR-01..07 e aviso concorrente; asserções antigas são adaptadas somente ao status novo aprovado.
- [x] Gate: `npm test`. 85 arquivos / 549 testes verdes.

**Tests**: integration
**Gate**: full
**Commit**: `feat(credits): register makeup non attendance`

---

### T4: Aviso transacional da experimental cadastrada

**What**: implementar a perna `EXPERIMENTAL`, sempre `CANCELADA`, com concessão do crédito novo e label da origem.
**Where**: `src/modules/credits/services/booking-cancellations.ts`
**Depends on**: T3
**Reuses**: `grantCredit`, `absenceCreditExpiresAt`, `bookMakeupByAdmin` e labels de crédito.
**Requirement**: AVR-08, AVR-09, AVR-10, AVR-11, AVR-12, AVR-13, AVR-14

**Done when**:

- [x] O crédito usa origem, aluna, reserva de origem, ocorrência e vencimento definidos na spec.
- [x] O crédito agenda reposição em outra modalidade pelas regras existentes.
- [x] Locks e índices impedem aviso/crédito duplicado.
- [x] 7 novos testes cobrem 24h/23h59, concessão, vencimento, uso, concorrência, guards e auditoria.
- [x] Label “Cancelamento de aula experimental” coberto no teste de labels.
- [x] Gate: `npm test`. 85 arquivos / 556 testes verdes.

**Tests**: integration, unit
**Gate**: full
**Commit**: `feat(credits): register experimental non attendance`

---

### T5: Retirada do aviso da reposição

**What**: implementar `withdrawBookingNonAttendance` para `MAKEUP`, restaurando a reserva e o mesmo crédito original para `RESERVADO`.
**Where**: `src/modules/credits/services/booking-cancellations.ts`
**Depends on**: T3
**Reuses**: `booking_credit_uses`, composição e `recordCreditTransaction`.
**Requirement**: AVR-23, AVR-25, AVR-27, AVR-28, AVR-30

**Done when**:

- [x] Vaga, início, aviso da aluna e reutilização são validados sob locks antes de escrever.
- [x] Crédito volta a `RESERVADO` com `used_booking_id` e vencimento originais; reserva volta a `ATIVA` limpando cancelamento.
- [x] `RETIRADA_AVISO` recebe label e auditoria.
- [x] 6 novos testes cobrem ramos cedo/tarde, ciclo anterior permitido, reutilização, guards, corrida pela última vaga e dupla retirada.
- [x] Gate: `npm test`. 85 arquivos / 562 testes verdes.

**Tests**: integration, unit
**Gate**: full
**Commit**: `feat(credits): withdraw makeup non attendance`

---

### T6: Retirada do aviso da experimental

**What**: completar a retirada para `EXPERIMENTAL`, removendo o crédito gerado quando elegível e reativando a reserva.
**Where**: `src/modules/credits/services/booking-cancellations.ts`
**Depends on**: T4, T5
**Reuses**: mesma transação e guardas de capacidade da T5.
**Requirement**: AVR-24, AVR-26, AVR-27, AVR-28, AVR-30

**Done when**:

- [x] Crédito `RESERVADO`/`UTILIZADO`, falta de vaga, início atingido e registros inválidos recusam sem efeitos parciais.
- [x] Retirada elegível apaga crédito/transações e reativa a reserva na mesma transação.
- [x] 5 novos testes cobrem sucesso, crédito reservado/utilizado, falta de vaga nos dois tipos, guards e retirada experimental concorrente.
- [x] Gate: `npm test`. 85 arquivos / 567 testes verdes.

**Tests**: integration
**Gate**: full
**Commit**: `feat(credits): withdraw experimental non attendance`

---

### T7: Participantes, avisos e opções do seletor

**What**: expor `bookingId` e consequências de crédito nas ocorrências e criar a função pura que monta as opções elegíveis.
**Where**: `src/modules/bookings/services/occurrences.ts`
**Depends on**: T6
**Reuses**: `occurrenceParticipants`, leitura em lote e `booking_credit_uses`.
**Requirement**: AVR-15, AVR-16, AVR-18

**Done when**:

- [x] Avisos de aluna `MAKEUP`/`EXPERIMENTAL` aparecem com tipo, status e crédito; cancelamentos do estúdio não viram aviso da aluna.
- [x] Vínculos e créditos são carregados em lote, sem consulta por participante.
- [x] `buildAttendanceOptions` inclui fixa/repositora/experimental cadastrada e exclui a pública sem `studentId`. A referência interna usa `BOOKING_ID` para preservar o contrato de voz da marca.
- [x] 5 novos testes cobrem opções, exclusão e leitura das consequências.
- [x] Gate: `npm test`. 86 arquivos / 572 testes verdes.

**Tests**: unit, integration
**Gate**: full
**Commit**: `feat(bookings): expose attendance options and notice outcomes`

---

### T8: Listagens de alunas para reserva e créditos

**What**: criar `listBookableStudents` e `listCreditStudents` com `ATIVO` e `EXPERIMENTAL`, mantendo `listActiveStudents` para horário fixo.
**Where**: `src/modules/students/services/students.ts`
**Depends on**: T7
**Reuses**: consulta ordenada de `listActiveStudents`.
**Requirement**: AVR-19, AVR-22

**Done when**:

- [x] As duas listagens incluem somente `ATIVO` e `EXPERIMENTAL` em ordem alfabética.
- [x] `listActiveStudents` continua retornando somente `ATIVO`.
- [x] 2 novos testes cobrem inclusão, exclusão dos demais status e a guarda da listagem fixa.
- [x] Gate: `npm test`. 86 arquivos / 574 testes verdes.

**Tests**: integration
**Gate**: full
**Commit**: `feat(students): list experimental students for booking and credits`

---

### T9: Actions administrativas dos novos avisos

**What**: expor `registerBookingNonAttendanceAction` e `withdrawBookingNonAttendanceAction` com sessão e `adminLabel`.
**Where**: `src/modules/credits/actions.ts`
**Depends on**: T3, T4, T5, T6, T8
**Reuses**: `adminContext` e o serviço transacional já testado.
**Requirement**: AVR-17, AVR-21

**Done when**:

- [x] Actions recebem somente `bookingId`; o tipo persistido decide a regra mesmo com campo extra malicioso.
- [x] Ambas exigem ADMIN e usam o nome da admin na auditoria.
- [x] 4 novos testes cobrem registro nos dois tipos, retirada, tipo persistido e recusa sem sessão.
- [x] Gate: `npm test`. 86 arquivos / 578 testes verdes.

**Tests**: integration
**Gate**: full
**Commit**: `feat(credits): add booking attendance admin actions`

---

### T10: Seletor e avisos na grade

**What**: ampliar `AttendanceActions` para todos os participantes elegíveis, feedback por efeito, estado vazio e retirada dos novos tipos.
**Where**: `src/app/(admin)/grade/attendance-actions.tsx`
**Depends on**: T9
**Reuses**: opções da T7, actions da T9, `ActionFeedback` e padrão `router.refresh`.
**Requirement**: AVR-15, AVR-16, AVR-18, AVR-20, AVR-29

**Done when**:

- [x] Seletor usa referências `FIXED`/`BOOKING_ID`, identifica vínculos e não oferece experimental pública.
- [x] Feedback distingue crédito devolvido, cancelado e gerado; aviso atualiza participantes e histórico.
- [x] Sem elegíveis, o envio fica impedido; retirada chama a action correta para cada tipo.
- [x] 3 novos testes de markup cobrem opções, vazio e avisos/ações por tipo.
- [x] Gate: 218 testes unitários verdes; build e lint limpos, com apenas 2 warnings preexistentes em `approval.int.test.ts`.

**Tests**: unit
**Gate**: build
**Commit**: `feat(grade): notify makeup and experimental absences`

---

### T11: Carteira da experimental e walk completo

**What**: usar `listCreditStudents` em `/creditos`, ajustar a copy desses contextos e executar o walk de ponta a ponta.
**Where**: `src/app/(admin)/creditos/page.tsx`
**Depends on**: T10
**Reuses**: busca, deep links, `CreditList`, labels e server de walk existente.
**Requirement**: AVR-19, AVR-22, AVR-29

**Done when**:

- [x] `/creditos` lista e abre alunas `EXPERIMENTAL`, mantendo busca e deep links.
- [x] 2 novos testes cobrem a escolha da experimental e a origem visível na carteira.
- [x] `walk.mjs` reproduz as quatro Independent Tests, incluindo seletor vazio, retiradas e não regressão visual da pública. 16 pass / 0 fail.
- [x] Gate: 220 testes unitários, 583 testes na suíte completa, build/lint e walk verdes; lint apenas com os 2 warnings preexistentes.
- [x] 48 novos testes no total da feature, sem remoções, além das asserções de walk.

**Tests**: unit
**Gate**: build
**Commit**: `feat(credits): open wallet for experimental students`

---

## Checks

**C1** - Aviso com exatamente 24h marca a reposição `CANCELADA` e libera a vaga (AVR-01, AC 1)
Proof: run notices | ✓ booking cancellations > cancels a makeup at 24 hours and releases the spot

**C2** - Com 24h ou mais, o mesmo crédito fica `DISPONIVEL` com ID e vencimento originais (AVR-02, AC 2)
Proof: run notices | ✓ booking cancellations > returns the same makeup credit with its original expiry at 24 hours

**C3** - Aviso com 23h59 marca a reposição `FALTA` e libera a vaga (AVR-03, AC 3)
Proof: run notices | ✓ booking cancellations > records a makeup absence at 23 hours 59 minutes and releases the spot

**C4** - Abaixo de 24h, somente o crédito original fica `CANCELADO`, sem crédito novo nem novo vencimento (AVR-04, AC 4)
Proof: run notices | ✓ booking cancellations > cancels only the original makeup credit under 24 hours

**C5** - Reserva inválida ou sem crédito original identificável é recusada sem efeitos; backfill recupera vínculos existentes (AVR-05, AC 5)
Proof: run notices | ✓ booking cancellations > refuses invalid makeups and missing original credit without changes
Proof: run schema | ✓ booking credit uses > backfills the original credit of an existing makeup from the migration SQL

**C6** - Ocorrência indisponível ou início atingido recusa o aviso da reposição sem alterações (AVR-06, AC 6)
Proof: run notices | ✓ booking cancellations > refuses unavailable or started makeup occurrences without changes

**C7** - Devolução/cancelamento da reposição registra estados, motivo, admin e horário (AVR-07, AC 7)
Proof: run notices | ✓ booking cancellations > audits makeup credit movements with the admin label

**C8** - Experimental cadastrada fica `CANCELADA` e libera a vaga com 24h e 23h59 (AVR-08, AC 1)
Proof: run notices | ✓ booking cancellations > cancels experimentals at 24 hours and 23 hours 59 minutes

**C9** - Cada aviso experimental gera um crédito `DISPONIVEL` da origem própria, rotulada na carteira (AVR-09, AC 2)
Proof: run notices | ✓ booking cancellations > grants one experimental credit with its own source
Proof: run labels | ✓ credit labels > maps every credit status, source and transaction to its label

**C10** - Crédito experimental vence às 23:59:59.999 do 30º dia após a aula no fuso do estúdio (AVR-10, AC 3)
Proof: run notices | ✓ booking cancellations > expires the experimental credit 30 days after the missed class

**C11** - Crédito experimental agenda reposição em outra modalidade pelas regras atuais (AVR-11, AC 4)
Proof: run notices | ✓ booking cancellations > books another modality with the experimental credit

**C12** - Avisos experimentais repetidos/concorrentes admitem um aviso e um crédito (AVR-12, AC 5)
Proof: run notices | ✓ booking cancellations > accepts only one concurrent experimental notice

**C13** - Reserva experimental inválida, ocorrência indisponível ou início atingido não libera vaga nem gera crédito (AVR-13, AC 6)
Proof: run notices | ✓ booking cancellations > refuses invalid or started experimental notices without changes

**C14** - Concessão experimental registra transação e vínculo com a reserva de origem (AVR-14, AC 7)
Proof: run notices | ✓ booking cancellations > links the experimental grant to its booking and audit transaction

**C15** - Seletor lista fixa, reposição e experimental cadastrada com nome e vínculo (AVR-15, AC 1)
Proof: run readers | ✓ attendance options > lists fixed makeup and registered experimental participants with their kinds

**C16** - Experimental pública sem `studentId` não aparece entre as opções (AVR-16, AC 2)
Proof: run readers | ✓ attendance options > excludes the public experimental without a student

**C17** - O tipo persistido no banco decide a regra, ignorando tipo enviado pelo cliente (AVR-17, AC 3)
Proof: run actions | ✓ credit actions > uses the persisted booking type for booking notices

**C18** - Após o aviso, a participante sai dos ativos e o aviso mostra tipo, status e consequência do crédito (AVR-18, AC 4)
Proof: run readers | ✓ occurrences > includes makeup and experimental notices with credit outcomes
Proof: walk - cada aviso remove a participante ativa e mostra a consequência correspondente no painel

**C19** - Agendamento manual e `/creditos` aceitam `ATIVO` e `EXPERIMENTAL` (AVR-19, AC 5)
Proof: run readers | ✓ students services > includes active and experimental students in booking and credit lists
Proof: walk - uma aluna EXPERIMENTAL é agendada e abre sua carteira pelo deep link

**C20** - Sem participante elegível, o seletor mostra estado vazio e impede envio (AVR-20, AC 6)
Proof: run attendance-ui | ✓ attendance actions > disables notice submission when no participant is eligible
Proof: walk - uma ocorrência sem elegíveis não permite registrar aviso

**C21** - Registro e retirada sem sessão ADMIN são recusados (AVR-21, AC 7)
Proof: run actions | ✓ credit actions > refuses booking notice and withdrawal actions without an admin session

**C22** - Horário fixo, aviso fixo e experimental pública mantêm seus comportamentos (AVR-22, AC 8)
Proof: run readers | ✓ students services > keeps fixed enrollment student selection active only
Proof: run regressions | ✓ non attendance > grants a credit at exactly 24 hours
Proof: run regressions | ✓ non attendance > grants no credit at 23 hours 59 minutes
Proof: run regressions | ✓ non attendance > withdraws a notice with an available credit
Proof: run regressions | ✓ experimental cancellation > cancelamento com 24h exatas vira cancelada com direito
Proof: run regressions | ✓ experimental cancellation > cancelamento com 23h59 vira cancelada sem direito

**C23** - Retirada elegível da reposição restaura reserva e mesmo crédito `RESERVADO`, com vencimento e vínculo originais (AVR-23, AC 1)
Proof: run notices | ✓ booking cancellations > restores early and late makeup notices with the original credit reservation
Proof: run labels | ✓ credit labels > maps every credit status, source and transaction to its label

**C24** - Retirada elegível da experimental reativa a reserva e apaga somente o crédito gerado e suas transações (AVR-24, AC 2)
Proof: run notices | ✓ booking cancellations > restores an experimental and deletes only its generated credit

**C25** - Reutilização posterior do crédito da reposição bloqueia a retirada sem efeitos (AVR-25, AC 3)
Proof: run bookings | ✓ bookings > keeps immutable credit uses when a credit is booked again
Proof: run notices | ✓ booking cancellations > refuses a makeup withdrawal after the credit is reused

**C26** - Crédito experimental `RESERVADO` ou `UTILIZADO` bloqueia a retirada sem efeitos (AVR-26, AC 4)
Proof: run notices | ✓ booking cancellations > refuses an experimental withdrawal when its credit is reserved or used

**C27** - Se outra pessoa ocupou a vaga, ambas as retiradas são recusadas sem efeitos (AVR-27, AC 5)
Proof: run notices | ✓ booking cancellations > refuses both withdrawals when the released spot was taken

**C28** - Início atingido, ocorrência cancelada ou registro que não é aviso da aluna impedem a retirada (AVR-28, AC 6)
Proof: run notices | ✓ booking cancellations > refuses makeup withdrawals after start and for studio or invalid notices
Proof: run notices | ✓ booking cancellations > refuses experimental withdrawals after start and for studio or invalid notices

**C29** - Retirada pela grade remove o aviso, restaura a participante ativa e mostra sucesso (AVR-29, AC 7)
Proof: walk - retirar os dois tipos devolve cada participante à lista ativa e apresenta feedback de sucesso

**C30** - Locks impedem dupla transição, dupla concessão, dupla retirada e excesso de capacidade (AVR-30, AC 8)
Proof: run notices | ✓ booking cancellations > accepts only one concurrent makeup notice
Proof: run notices | ✓ booking cancellations > accepts only one concurrent experimental notice
Proof: run notices | ✓ booking cancellations > accepts only one concurrent makeup withdrawal
Proof: run notices | ✓ booking cancellations > accepts only one concurrent experimental withdrawal
Proof: run notices | ✓ booking cancellations > serializes a makeup withdrawal with the last spot

---

## Handoff

The feature's live state, written as it happens - a compaction gives no warning.

**Settled mid-build:** 2026-12-04 - user escolheu "Execução inline"; batches T1-T6 e T7-T11 serão executados pelo agente principal, sem workers. 2026-12-05 - user: "Quando terminar as tasks pode ir commitando, só não dá push, mas commit pode fazer, depois o verificador vai rodar e corrigimos os problemas no final se necessario". Commits por task autorizados; push continua proibido.
**Dispatched:** none
**Walked:** 2026-12-05 - `node .specs/features/aviso-falta-reservas/walk.mjs` no dev server :3001: 16 pass / 0 fail, sem pageerror ou resposta 4xx/5xx. Login com o admin do `.env.local`; cenário `Walk AVR`: reposição agendada pela UI e crédito devolvido com a validade original; retirada da reposição com o crédito RESERVADO; reutilização recusada; experimental agendada pela UI, crédito visível em `/creditos?aluno=<id>`, bloqueio com crédito RESERVADO e remoção na retirada; reposição abaixo de 24h com FALTA e restauração; retirada sem vaga recusada; ocorrência vazia com envio desabilitado; experimental pública visível como participante e fora do seletor. Dados do cenário preservados no banco de desenvolvimento para inspeção.
**Verified:** 2026-12-05 - Verifier independente (author != verifier) devolveu **Verdict: PASS** com 49 checks `Holds: yes` e 0 findings abertos. `validate_verification.py` 0 erros / 0 warnings no HEAD `729e3ac`.

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5

Phase 1: T1 → T2
Phase 2: T3 → T4
Phase 3: T5 → T6
Phase 4: T7 → T8 → T9
Phase 5: T10 → T11
```

Execução estritamente sequencial dentro de cada batch. O batch 1 cobre T1-T6; o batch 2 cobre T7-T11. Sub-agentes de batch somente serão usados se o usuário aceitar explicitamente.

---

## Task Granularity Check

| Task | Scope | Status |
| --- | --- | --- |
| T1 | Schema e migration do vínculo | ✅ Coeso |
| T2 | Uma integração em `createBooking` | ✅ Granular |
| T3 | Aviso `MAKEUP` | ✅ Granular |
| T4 | Aviso `EXPERIMENTAL` | ✅ Granular |
| T5 | Retirada `MAKEUP` | ✅ Granular |
| T6 | Retirada `EXPERIMENTAL` | ✅ Granular |
| T7 | Read model de participantes/avisos | ✅ Coeso |
| T8 | Consultas de alunas por finalidade | ✅ Coeso |
| T9 | Duas actions do mesmo serviço | ✅ Coeso |
| T10 | Componente atual de avisos | ✅ Granular |
| T11 | Página de créditos e walk integrador | ✅ Coeso |

## Diagram-Definition Cross-Check

| Phase | Body dependencies | Diagram | Status |
| --- | --- | --- | --- |
| 1 | T2 depende de T1 | T1 → T2 | ✅ Match |
| 2 | T4 depende de T3; demais são anteriores | T3 → T4 | ✅ Match |
| 3 | T6 depende de T5 e T4; T4 é anterior | T5 → T6 | ✅ Match |
| 4 | T8 depende de T7; T9 depende de T8 e serviços anteriores | T7 → T8 → T9 | ✅ Match |
| 5 | T10 depende de T9; T11 depende de T10 | T10 → T11 | ✅ Match |

## Test Co-location Validation

| Tasks | Code Layer | Matrix Requires | Task Says | Status |
| --- | --- | --- | --- | --- |
| T1-T9, exceto pernas puras | Services/schema/actions | integration | integration | ✅ OK |
| T4, T5, T7, T10, T11 | Domain/componentes | unit | unit incluído na própria task | ✅ OK |
| T10, T11 | Telas | unit + walk + Build | testes na task e walk integrador em T11 | ✅ OK |
