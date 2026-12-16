# Aula Avulsa Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/aula-avulsa/design.md`
**Status**: Approved
**Approved**: 2026-12-14 - user: "pode seguir"
**Build**: `npm run build; npm run lint`
**Run schema**: `npx vitest run src/db/__tests__/students-schema.int.test.ts src/db/__tests__/aula-avulsa-schema.int.test.ts --reporter=verbose`
**Run students**: `npx vitest run src/modules/students/domain/__tests__/validators.test.ts src/modules/students/domain/__tests__/list.test.ts src/modules/students/services/__tests__/students.int.test.ts src/modules/students/__tests__/actions.int.test.ts --reporter=verbose`
**Run policy**: `npx vitest run src/modules/credits/domain/__tests__/absence-policy.test.ts --reporter=verbose`
**Run composition**: `npx vitest run src/modules/bookings/domain/__tests__/composition.test.ts src/modules/bookings/services/__tests__/composition.int.test.ts src/modules/bookings/services/__tests__/composition-credit.int.test.ts src/modules/bookings/services/__tests__/composition-experimentals.int.test.ts --reporter=verbose`
**Run bookings**: `npx vitest run src/modules/bookings/services/__tests__/bookings.int.test.ts --reporter=verbose`
**Run notices**: `npx vitest run src/modules/credits/services/__tests__/booking-cancellations.int.test.ts src/modules/credits/services/__tests__/cancellations.int.test.ts src/modules/credits/services/__tests__/studio-cancellation.int.test.ts --reporter=verbose`
**Run readers**: `npx vitest run src/modules/bookings/services/__tests__/participants.test.ts src/modules/bookings/services/__tests__/occurrences.int.test.ts src/modules/credits/domain/__tests__/attendance-options.test.ts --reporter=verbose`
**Run actions**: `npx vitest run src/modules/classes/__tests__/actions.int.test.ts src/modules/credits/__tests__/actions.int.test.ts --reporter=verbose`
**Run ui**: `npx vitest run src/app/__tests__/attendance-actions.test.ts src/app/__tests__/aula-avulsa-students.test.ts src/app/__tests__/booking-form.test.ts src/app/__tests__/occurrence-detail.test.ts src/modules/ui/__tests__/student-list.test.ts src/modules/ui/__tests__/vacancy-ducks.test.ts src/modules/ui/__tests__/agenda-overview.test.ts --reporter=verbose`

---

## Test Coverage Matrix

> Generated from `README.md` (seção Testes), `vitest.config.ts` e do código existente; sem `AGENTS.md`, valem os padrões fortes do repositório.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Schema e migration | integration | Enum `AVULSO`/`SINGLE`/`access_channel`, `birth_date` nulo e check de canal por tipo | `src/db/__tests__/*.int.test.ts` | Run schema |
| Domínio de cadastro | unit | `AVULSO` sem nascimento/plano, demais status exigindo ambos, erros por campo | `src/modules/students/domain/__tests__/*.test.ts` | Run students |
| Serviço de cadastro e actions | integration | Criação/edição, duplicidade, status, listagens e recusa sem ADMIN | `src/modules/students/services/__tests__/*.int.test.ts`, `src/modules/students/__tests__/*.int.test.ts` | Run students |
| Política de ausência | unit | Todos os tipos e canais, 24h/23h59, `NONE` para `SINGLE` e extensão por canal | `src/modules/credits/domain/__tests__/absence-policy.test.ts` | Run policy |
| Composição | unit + integration | `singleCount` na fórmula, na ocorrência e na vaga | `src/modules/bookings/domain/__tests__/composition.test.ts`, `src/modules/bookings/services/__tests__/composition*.int.test.ts` | Run composition |
| Reserva | integration | Canal, elegibilidade, duplicidade, lotação, passado, bloqueio, concorrência e ausência de crédito | `src/modules/bookings/services/__tests__/bookings.int.test.ts` | Run bookings |
| Aviso e retirada | integration | 24h/23h59, `NONE`, vaga, guards, concorrência, estúdio e retirada | `src/modules/credits/services/__tests__/*.int.test.ts` | Run notices |
| Leitura da grade | unit + integration | Participante `avulsa`, canal, aviso, contagem e cancelamento pelo estúdio | `src/modules/bookings/services/__tests__/participants.test.ts`, `occurrences.int.test.ts`, `src/modules/credits/domain/__tests__/attendance-options.test.ts` | Run readers |
| Server actions | integration | Reserva avulsa com canal e aviso/retirada sem ADMIN | `src/modules/classes/__tests__/*.int.test.ts`, `src/modules/credits/__tests__/*.int.test.ts` | Run actions |
| Componentes e telas | unit + browser walk | Markup dos estados, select de canal, chips, patinhos e fluxo completo | `src/app/__tests__/*.test.ts`, `src/modules/ui/__tests__/*.test.ts`, walk em `.specs/features/aula-avulsa/walk.mjs` | Run ui, walk e Build |

## Gate Check Commands

> Gerado de `package.json`, `README.md` e `vitest.config.ts`. Docker é pré-requisito das tasks com Testcontainers.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | Após tasks somente com testes unitários | `npx vitest run --exclude "**/*.int.test.ts"` |
| Full | Após tasks com testes de integração | `npm test` |
| Build | Após a última task de interface e no fechamento | `npm run build; npm run lint` |

---

## Execution Plan

Phases are ordered and run sequentially - each phase completes before the next begins, and tasks within a phase execute in order.

### Phase 1: Persistência e cadastro

```
T1 → T3
T1 → T4
T1 → T5
T3 → T4
T4 → T6
T5 → T6
```

### Phase 2: Reserva e regras

```
T2 → T9
T8 → T9
T9 → T10
T10 → T11
```

### Phase 3: Avisos

```
T13 → T14
```

### Phase 4: Leitura e interface

```
T15 → T16
T15 → T17
T15 → T19
T16 → T20
T17 → T18
T19 → T20
```

Dependências entre fases:

```
T2 → T7
T1 → T10
T2 → T10
T9 → T10
T10 → T11
T7 → T12
T7 → T13
T9 → T13
T10 → T13
T2 → T15
T9 → T15
T9 → T16
T14 → T18
T9 → T19
```

Os batches previstos são Batch 1 = Phase 1 (T1-T6, 6 tasks), Batch 2 = Phase 2 + Phase 3 (T7-T14, 8 tasks) e Batch 3 = Phase 4 (T15-T20, 6 tasks). O usuário aprovou workers; serão 3 batches sequenciais, com o autor da tela separado do Verifier.

---

## Task Breakdown

### T1: Schema de aluna `AVULSO` e nascimento opcional

**What**: adicionar `AVULSO` ao enum de status, tornar `students.birth_date` nulável e gerar a migration sem backfill. Atualizar o teste de schema que hoje espera quatro status.
**Where**: `src/db/schema/students.ts`
**Depends on**: None
**Reuses**: enum e migration Drizzle já usados no cadastro.
**Requirement**: AVU-02, AVU-04, AVU-05

**Done when**:

- [x] `student_status` tem os cinco valores; `birth_date` aceita nulo; `plan_id` continua nulável.
- [x] Migration gerada por `npm run db:generate` e revisada; nenhum dado existente reescrito.
- [x] `students-schema.int.test.ts` atualizado para cinco status e prova insert de `AVULSO` com nascimento/plano nulos.
- [x] Gate: `npm test`; nenhum teste removido.

**Tests**: integration
**Gate**: full
**Commit**: `feat(students): add avulso status and optional birth date`

---

### T2: Schema de reserva `SINGLE` e canal de acesso

**What**: adicionar `SINGLE` a `booking_type`, criar o enum `access_channel` (`STUDIO`, `WELLHUB`, `TOTALPASS`), a coluna nulável `bookings.access_channel` e o check que exige canal exatamente para `SINGLE`.
**Where**: `src/db/schema/sessions.ts`
**Depends on**: None
**Reuses**: padrão de enums e check do schema atual.
**Requirement**: AVU-12, AVU-17

**Done when**:

- [x] Enums e coluna seguem o Design; reservas existentes ficam com canal nulo.
- [x] Check `(booking_type = 'SINGLE') = (access_channel IS NOT NULL)` ativo no banco.
- [x] Novo `aula-avulsa-schema.int.test.ts` prova enum, coluna, check e insert legado com canal nulo.
- [x] Gate: `npm test`; nenhum teste removido.

**Tests**: integration
**Gate**: full
**Commit**: `feat(bookings): add single booking type and access channel`

---

### T3: Validador do cadastro avulso

**What**: aceitar `AVULSO` sem nascimento e recusar plano nesse status; manter nascimento válido e plano obrigatório para `ATIVO`; recusar nome/telefone/e-mail ausentes e data inválida quando informada.
**Where**: `src/modules/students/domain/validators.ts`
**Depends on**: T1
**Reuses**: `validateStudent`, `isValidDate` e o contrato de erros por campo.
**Requirement**: AVU-01, AVU-03, AVU-04, AVU-05, AVU-09

**Done when**:

- [x] `StudentData.birthDate` aceita `string | null`; `AVULSO` não exige nascimento nem plano.
- [x] `AVULSO` com plano retorna erro `planId`; `ATIVO` sem plano/nascimento continua recusado.
- [x] Testes unitários cobrem `AVULSO` mínimo, data inválida, plano indevido, status inválido e os três campos obrigatórios.
- [x] Gate: `npx vitest run --exclude "**/*.int.test.ts"`.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(students): validate simplified avulso registration`

---

### T4: Serviço de cadastro, status e listagens da avulsa

**What**: gravar `birth_date` nulo, impedir plano em `AVULSO`, incluir `AVULSO` em `listBookableStudents`, manter fora de `listActiveStudents`, recusar `ATIVO` sem nascimento/plano, recusar `AVULSO` com plano ou fixa ativa e ordenar `AVULSO` depois de `ATIVO` na lista. O `createEnrollment` já recusa aluna sem plano; cobrir isso com teste.
**Where**: `src/modules/students/services/students.ts`
**Depends on**: T1, T3
**Reuses**: transações, normalização de e-mail, `countActiveEnrollments` e as queries atuais.
**Requirement**: AVU-02, AVU-03, AVU-05, AVU-06, AVU-08, AVU-09, AVU-10, AVU-18

**Done when**:

- [x] Criação/edição de `AVULSO` grava nascimento nulo e plano nulo; e-mail duplicado continua recusado.
- [x] `setStudentStatus` recusa `ATIVO` sem nascimento/plano e `AVULSO` com plano ou fixa ativa.
- [x] `listBookableStudents` inclui `AVULSO`; `listActiveStudents` continua só `ATIVO`; a ordem da lista coloca `AVULSO` após `ATIVO`.
- [x] Novo `src/modules/students/__tests__/actions.int.test.ts` prova que criar/editar/status sem ADMIN é recusado.
- [x] Testes de integração cobrem criação, duplicidade, fixa recusada, ativação recusada, listagens e ordem.
- [x] Gate: `npm test`.

**Tests**: integration
**Gate**: full
**Commit**: `feat(students): persist and list avulso students`

---

### T5: Ordenação e filtro do domínio de lista

**What**: adicionar `AVULSO` ao `STATUS_ORDER` e ao parser/filtro da lista, entre `ATIVO` e `AGUARDANDO_MATRICULA`.
**Where**: `src/modules/students/domain/list.ts`
**Depends on**: T1
**Reuses**: `parseStudentListQuery` e `filterAndSortStudents`.
**Requirement**: AVU-06

**Done when**:

- [x] `AVULSO` é um status válido no filtro e aparece na ordem definida.
- [x] Testes unitários cobrem ordem e filtro por `AVULSO`, sem quebrar os status antigos.
- [x] Gate: `npx vitest run --exclude "**/*.int.test.ts"`.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(students): order and filter avulso in the student list`

---

### T6: Interface de cadastro, lista e perfil da avulsa

**What**: adicionar “Avulsa” ao select de status e esconder nascimento, matrícula e plano quando o status é `AVULSO`; mostrar o rótulo “Avulsa” e o filtro “Avulsas” na lista; no perfil, mostrar “Não informado” quando o nascimento é nulo e esconder o botão de status para `AVULSO`; mapear `birthDate` nulo para `""` no formulário de edição. O `alunos/page.tsx` e o `[id]/page.tsx` são ajustados junto.
**Where**: `src/app/(admin)/alunos/student-forms.tsx`
**Depends on**: T4, T5
**Reuses**: `StudentFields`, `StudentStatusButton`, `StudentList` e `formatGradeDate`.
**Requirement**: AVU-01, AVU-06, AVU-07, AVU-09

**Done when**:

- [x] O formulário oferece “Avulsa” e, nesse status, exibe apenas nome, telefone, e-mail, status e observações.
- [x] A lista rotula “Avulsa” e o filtro “Avulsas”; a ordem visual segue o domínio.
- [x] O perfil mostra “Não informado” no nascimento e nenhum plano; o botão de status não aparece para `AVULSO`.
- [x] Testes de markup cobrem rótulo, filtro, botão escondido e status no formulário; o walk cobre o formulário condicional e o perfil.
- [x] Gate: `npm run build; npm run lint`.

**Tests**: unit + browser walk
**Gate**: build
**Commit**: `feat(students): show avulso registration and profile`

---

### T7: Política única de ausência

**What**: criar a função pura `resolveAbsence({ bookingType, accessChannel, noticeHours })` com `status` e `credit` (`GENERATE`, `RETURN`, `CANCEL`, `NONE`); `SINGLE` nos três canais atuais resolve `NONE`; os demais tipos preservam as regras atuais.
**Where**: `src/modules/credits/domain/absence-policy.ts`
**Depends on**: T2
**Reuses**: `MIN_CREDIT_NOTICE_HOURS` / `isEligibleForCredit`.
**Requirement**: AVU-35, AVU-36, AVU-37, AVU-38, AVU-39, AVU-40, AVU-41

**Done when**:

- [x] A função cobre os quatro tipos e os três canais, com 24h e 23h59.
- [x] `SINGLE` sempre devolve `NONE`; `FIXED` gera, `MAKEUP` devolve/cancela, `EXPERIMENTAL` gera.
- [x] Testes unitários cobrem cada ramo e uma varredura de todos os valores dos enums.
- [x] Gate: `npx vitest run --exclude "**/*.int.test.ts"`.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(credits): resolve absence with one domain policy`

---

### T8: Composição pura com `singleCount`

**What**: adicionar `singleCount` ao tipo e à fórmula de `calculateComposition`, somando a avulsa uma única vez na ocupação e reduzindo as vagas.
**Where**: `src/modules/bookings/domain/composition.ts`
**Depends on**: None
**Reuses**: fórmula `fixed + makeup + experimental + single`.
**Requirement**: AVU-13, AVU-16

**Done when**:

- [x] `Composition` e `CompositionInput` incluem `singleCount`; a soma e as vagas usam o novo campo.
- [x] Testes unitários atualizados com `singleCount: 0` e um caso com 1 avulsa.
- [x] Gate: `npx vitest run --exclude "**/*.int.test.ts"`.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(bookings): count single bookings in composition`

---

### T9: Composição da ocorrência conta `SINGLE`

**What**: incluir `SINGLE` no union de `activeBookings` e contar em `singleCount`, sem cair no `else` de experimental; atualizar os fixtures de composição.
**Where**: `src/modules/bookings/services/composition.ts`
**Depends on**: T2, T8
**Reuses**: `calculateOccurrenceComposition` e os testes de composição existentes.
**Requirement**: AVU-13, AVU-16

**Done when**:

- [x] Reserva `SINGLE` ativa ocupa uma vaga e aparece em `singleCount`; cancelada não ocupa.
- [x] `experimentalCount` não é inflado pela avulsa.
- [x] Testes de integração de composição atualizados e novo caso com avulsa.
- [x] Gate: `npm test` — 629 passed, 0 failed.

**Tests**: integration
**Gate**: full
**Commit**: `feat(bookings): count single bookings in occurrence composition`

---

### T10: Reserva avulsa com canal e sem crédito

**What**: aceitar `accessChannel` em `BookingInput`; exigir canal para `SINGLE`, proibir canal nos outros tipos; consultar o status da aluna na transação e aceitar apenas `ATIVO`/`AVULSO`; gravar `SINGLE` com `ATIVA` e sem crédito; manter duplicidade, fixa, lotação, passado, cancelamento e bloqueio.
**Where**: `src/modules/bookings/services/bookings.ts`
**Depends on**: T1, T2, T9
**Reuses**: trava `FOR UPDATE`, unique da reserva ativa, `getOccurrenceComposition` e guards existentes.
**Requirement**: AVU-12, AVU-17, AVU-18, AVU-19, AVU-20, AVU-21, AVU-22

**Done when**:

- [x] `SINGLE` persiste tipo, canal e status; `booking_credit_uses` e créditos da aluna ficam intocados.
- [x] Canal ausente/inválido e aluna fora de `ATIVO`/`AVULSO` são recusados sem escrita.
- [x] Duplicidade, fixa, lotação, passado, cancelamento e bloqueio continuam recusados.
- [x] Novo teste de concorrência com duas `SINGLE` na última vaga confirma no máximo uma.
- [x] Gate: `npm test`.

**Tests**: integration
**Gate**: full
**Commit**: `feat(bookings): create single bookings with access channel`

---

### T11: Tipo Avulsa e canal no formulário de agendamento

**What**: adicionar “Avulsa” ao seletor de tipo, o select obrigatório de canal quando `SINGLE`, a validação local e o envio de `accessChannel` na action; incluir o campo no tipo de `createBookingAction`. Adicionar `initialType` opcional para o teste de markup.
**Where**: `src/app/(admin)/grade/booking-form.tsx`
**Depends on**: T10
**Reuses**: `createBookingAction`, `Field` e o feedback de ação existentes.
**Requirement**: AVU-11, AVU-12, AVU-17

**Done when**:

- [x] O formulário oferece “Avulsa” e, selecionado, exige Estúdio/Wellhub/TotalPass antes de enviar.
- [x] A action recebe e repassa o canal; `SINGLE` sem canal retorna erro no campo.
- [x] Teste de markup cobre o tipo e o select de canal; teste de action cobre reserva avulsa com canal.
- [x] Gate: `npm test` — 637 passed, 0 failed.

**Tests**: unit, integration
**Gate**: full
**Commit**: `feat(grade): book avulsa with access channel`

---

### T12: Aviso da fixa usa a política única

**What**: trocar a decisão de status/crédito de `registerNonAttendance` pela `resolveAbsence`, preservando a reserva de ausência, o crédito `CANCELAMENTO_AULA_FIXA` e todos os guards.
**Where**: `src/modules/credits/services/cancellations.ts`
**Depends on**: T7
**Reuses**: `grantCredit`, `absenceCreditExpiresAt`, `hoursUntilOccurrence` e a transação atual.
**Requirement**: AVU-37, AVU-41

**Done when**:

- [x] O comportamento observável de 24h/23h59 e da retirada da fixa não muda.
- [x] A decisão de status/crédito vem da política, não de um `if` de antecedência duplicado.
- [x] Testes existentes de `cancellations.int.test.ts` continuam verdes, sem asserção removida.
- [x] Gate: `npm test` — 637 passed, 0 failed.

**Tests**: integration
**Gate**: full
**Commit**: `refactor(credits): resolve fixed absence with the shared policy`

---

### T13: Aviso da reserva avulsa

**What**: aceitar `SINGLE` em `registerBookingNonAttendance`, aplicar a política, devolver `credit: null` e `creditEffect: "NONE"`, manter os guards e a trava; adicionar `NONE` ao tipo de efeito. Cobrir o cancelamento pelo estúdio e a autorização.
**Where**: `src/modules/credits/services/booking-cancellations.ts`
**Depends on**: T7, T9, T10
**Reuses**: `getOccurrenceComposition`, `hoursUntilOccurrence` e a transação de aviso existente.
**Requirement**: AVU-23, AVU-24, AVU-25, AVU-27, AVU-28, AVU-31, AVU-34

**Done when**:

- [x] 24h marca `CANCELADA`; 23h59 marca `FALTA`; ambos liberam a vaga e não movimentam crédito.
- [x] Reserva não `SINGLE`, não `ATIVA`, ocorrência cancelada/bloqueada ou início chegado são recusados sem mudança.
- [x] Avisos concorrentes aceitam no máximo um.
- [x] Estúdio cancela a avulsa com `cancelled_by = ESTUDIO` e sem crédito.
- [x] Action de aviso/retirada sem ADMIN é recusada.
- [x] Gate: `npm test` — 643 passed, 0 failed.

**Tests**: integration
**Gate**: full
**Commit**: `feat(credits): register avulso absence without credit`

---

### T14: Retirada do aviso da avulsa

**What**: aceitar `SINGLE` em `withdrawBookingNonAttendance`, restaurar `ATIVA` quando há vaga e pular toda a lógica de crédito; manter os guards de vaga ocupada, início, ocorrência cancelada e registro que não é aviso da aluna.
**Where**: `src/modules/credits/services/booking-cancellations.ts`
**Depends on**: T13
**Reuses**: trava da ocorrência, `getOccurrenceComposition` e o fluxo de retirada existente.
**Requirement**: AVU-29, AVU-30, AVU-32, AVU-33

**Done when**:

- [x] Retirada antes do início e com vaga restaura a reserva e devolve `credit: null`.
- [x] Vaga ocupada, início chegado, ocorrência cancelada e registro inválido são recusados sem mudança.
- [x] Retiradas concorrentes e retirada vs. última vaga serializam; no máximo uma vence.
- [x] Gate: `npm test` — 647 passed, 0 failed.

**Tests**: integration
**Gate**: full
**Commit**: `feat(credits): withdraw avulso absence without credit`

---

### T15: Participantes e avisos com avulsa e canal

**What**: adicionar `kind: "avulsa"` e `accessChannel` a `OccurrenceParticipant` e `OccurrenceNotice`; mapear `SINGLE` explicitamente, sem cair no `else` de fixa; manter fixas, reposições e experimentais.
**Where**: `src/modules/bookings/services/participants.ts`
**Depends on**: T2, T9
**Reuses**: `occurrenceParticipants`, `coversDate` e os labels existentes.
**Requirement**: AVU-14, AVU-15, AVU-26

**Done when**:

- [x] Reserva `SINGLE` ativa vira participante `avulsa` com canal; aviso carrega status e canal.
- [x] Fixa, reposição e experimental continuam com os `kind` atuais.
- [x] Testes unitários cobrem avulsa, aviso e regressão dos três tipos.
- [x] Gate: `npx vitest run --exclude "**/*.int.test.ts"` — 242 passed, 0 failed.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(bookings): expose avulso participants and notices`

---

### T16: Leitura da ocorrência com `singleCount` e canal

**What**: trazer `accessChannel` no select de reservas, repassar aos participantes/avisos, contar `singleCount` na composição e no cancelamento pelo estúdio, e expor tudo em `OccurrenceRow`.
**Where**: `src/modules/bookings/services/occurrences.ts`
**Depends on**: T9, T15
**Reuses**: `listOccurrences`, `occurrenceParticipants` e `calculateOccurrenceComposition`.
**Requirement**: AVU-14, AVU-16, AVU-26, AVU-31

**Done when**:

- [x] `OccurrenceRow.composition.singleCount` e participantes/avisos com canal chegam à grade.
- [x] Aviso de avulsa aparece em “Avisos desta aula”; cancelamento pelo estúdio conta sem crédito.
- [x] Testes de integração de `occurrences.int.test.ts` cobrem avulsa ativa, avisada e cancelada pelo estúdio.
- [x] Gate: `npm test` — 651 passed, 0 failed.

**Tests**: integration
**Gate**: full
**Commit**: `feat(bookings): read avulso occurrences with channel and count`

---

### T17: Opções do seletor de aviso com avulsa

**What**: incluir `avulsa` no filtro de opções, no `KIND_LABELS` e no rótulo com canal.
**Where**: `src/modules/credits/domain/attendance-options.ts`
**Depends on**: T15
**Reuses**: `buildAttendanceOptions` e os labels de tipo.
**Requirement**: AVU-15

**Done when**:

- [x] Avulsa ativa aparece no select com nome, tipo e canal.
- [x] Fixa, reposição, experimental e experimental pública mantêm o comportamento.
- [x] Testes unitários cobrem avulsa e regressão dos tipos.
- [x] Gate: `npx vitest run --exclude "**/*.int.test.ts"` — 243 passed, 0 failed.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(credits): include avulso in attendance options`

---

### T18: Avisos e retirada da avulsa na grade

**What**: rotular `SINGLE` como “Avulsa”, mostrar o canal na mensagem, tratar `NONE` como “sem crédito” e oferecer a retirada do aviso da avulsa com feedback.
**Where**: `src/app/(admin)/grade/attendance-actions.tsx`
**Depends on**: T14, T17
**Reuses**: `AttendanceActions`, `noticeConsequence`, `KIND_LABELS` e `WithdrawNoticeForm`.
**Requirement**: AVU-26, AVU-29, AVU-32

**Done when**:

- [x] “Avisos desta aula” mostra a avulsa com status e “sem crédito”.
- [x] O select de aviso inclui a avulsa com canal; a retirada aparece antes do início.
- [x] O feedback de aviso/retirada informa “sem crédito” e o tipo Avulsa.
- [x] Teste de markup cobre aviso, consequência e botão de retirada; o walk cobre o feedback.
- [x] Gate: `npx vitest run --exclude "**/*.int.test.ts"` — 246 passed, 0 failed.

**Tests**: unit + browser walk
**Gate**: quick
**Commit**: `feat(grade): show avulso notices without credit`

---

### T19: Patinhos e pílula da avulsa

**What**: adicionar `single?: number` a `VacancyDucks`, pintar a avulsa com o estado pessego sólido existente (“sua vaga”) e incluir o canal na pílula do participante em `occurrence-detail.tsx`; atualizar o comentário do componente.
**Where**: `src/modules/ui/components/vacancy-ducks.tsx`
**Depends on**: T9, T15
**Reuses**: `Duck` e os cinco estados do guia; o chip de participante existente.
**Requirement**: AVU-13, AVU-14, AVU-16

**Done when**:

- [x] `single` ocupa patinhos pessego e entra na contagem de livres/overflow.
- [x] Participante avulsa mostra “Avulsa · Wellhub/TotalPass/Estúdio”.
- [x] Testes de markup cobrem patinhos com avulsa, overflow e pílula.
- [x] Gate: `npx vitest run --exclude "**/*.int.test.ts"` — 250 passed, 0 failed.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(ui): render avulso ducks and participant chip`

---

### T20: Resumo da grade e mapeamento da página

**What**: incluir `singleCount` em `GradeOccurrence`, no resumo (“N avulsas”), nos patinhos e no mapeamento de `grade/page.tsx`; atualizar fixtures de `agenda-overview.test.ts`.
**Where**: `src/app/(admin)/grade/agenda-overview.tsx`
**Depends on**: T16, T19
**Reuses**: `OccurrenceSummary` e `VacancyDucks`.
**Requirement**: AVU-14, AVU-16

**Done when**:

- [x] O resumo separa “N avulsas” de fixas, reposições e experimentais.
- [x] Os patinhos recebem `singleCount`; a página repassa o campo do read model.
- [x] Teste de markup cobre resumo e patinhos; o walk cobre a página real.
- [x] Gate: `npm run build; npm run lint` — build ok; lint 0 errors (2 pre-existing warnings).

**Tests**: unit + browser walk
**Gate**: build
**Commit**: `feat(grade): summarize avulso occurrences`

---

## Checks

**C1** - O cadastro avulso exige nome, telefone e e-mail e não exige nascimento, plano ou horário fixo (AVU-01)
Proof: run students | ✓ student validators > accepts an AVULSO with only name, phone and email
Proof: run students | ✓ student validators > requires name, phone and email for AVULSO
Proof: walk - o formulário de avulsa mostra apenas nome, telefone, e-mail, status e observações

**C2** - O cadastro grava status `AVULSO`, nascimento nulo e plano nulo (AVU-02)
Proof: run schema | ✓ students schema > accepts an AVULSO without birth date and stores a null plan
Proof: run students | ✓ students services > creates an AVULSO with null birth date and no plan

**C3** - E-mail duplicado é recusado no campo de e-mail, sem gravar (AVU-03)
Proof: run students | ✓ students services > rejects a duplicate email for an AVULSO

**C4** - Status diferente de `AVULSO` exige nascimento válido (AVU-04)
Proof: run students | ✓ student validators > requires a birth date for every status except AVULSO

**C5** - `AVULSO` com plano é recusado no campo de plano (AVU-05)
Proof: run students | ✓ student validators > rejects a plan on AVULSO
Proof: run students | ✓ students services > refuses AVULSO with a plan or an active fixed enrollment

**C6** - `/alunos` lista a avulsa como “Avulsa” e permite filtrar pelo status (AVU-06)
Proof: run students | ✓ student list > orders AVULSO after ATIVO and before AGUARDANDO_MATRICULA
Proof: run students | ✓ student list > filters students by AVULSO
Proof: run ui | ✓ StudentList > shows the Avulsa label and filter option

**C7** - O perfil da avulsa mostra cadastro simplificado e histórico “Avulsa”, sem plano nem horários fixos (AVU-07)
Proof: walk - o perfil da avulsa mostra “Não informado” no nascimento, o histórico “Avulsa” e nenhum plano

**C8** - Não existe vínculo fixo para aluna `AVULSO` (AVU-08)
Proof: run students | ✓ students services > refuses a fixed enrollment for an AVULSO

**C9** - Mudar para `ATIVO` sem nascimento ou plano é recusado sem alterar o status (AVU-09)
Proof: run students | ✓ students services > refuses to activate without birth date or plan
Proof: run ui | ✓ StudentStatusButton > hides the status action for an AVULSO

**C10** - Cadastro, edição e status sem sessão ADMIN são recusados (AVU-10)
Proof: run students | ✓ student actions > refuses create, update and status without an admin session

**C11** - O tipo “Avulsa” exige um canal entre `STUDIO`, `WELLHUB` e `TOTALPASS` (AVU-11)
Proof: run ui | ✓ BookingForm > offers the Avulsa type and the required channel select
Proof: run actions | ✓ admin actions > books an avulsa with the channel

**C12** - A reserva avulsa grava `SINGLE`, canal e status `ATIVA` (AVU-12)
Proof: run schema | ✓ aula avulsa schema > adds SINGLE to booking types and the three access channels
Proof: run bookings | ✓ bookings > creates a SINGLE with channel and no credit

**C13** - A `SINGLE` ativa ocupa uma vez e reduz uma vaga (AVU-13)
Proof: run composition | ✓ composition (domain) > sums single bookings into occupancy and available spots
Proof: run composition | ✓ occurrence composition > counts an active SINGLE and reduces the available spot

**C14** - A ocorrência apresenta a avulsa com o rótulo “Avulsa” e o canal (AVU-14)
Proof: run readers | ✓ participants > lists an active SINGLE as avulsa with its channel
Proof: run ui | ✓ OccurrenceDetail > shows the Avulsa chip with the channel

**C15** - O seletor de aviso lista a avulsa com nome, tipo e canal (AVU-15)
Proof: run readers | ✓ attendance options > includes an avulsa booking with its channel

**C16** - O resumo da grade mostra a contagem de avulsas separada dos outros tipos (AVU-16)
Proof: run readers | ✓ occurrences > counts SINGLE in the composition and summary
Proof: run ui | ✓ AgendaOverview > shows the avulsas count in the summary

**C17** - Canal ausente ou fora dos três valores recusa a reserva sem gravar (AVU-17)
Proof: run schema | ✓ aula avulsa schema > requires a channel for SINGLE and forbids it for other types
Proof: run bookings | ✓ bookings > refuses SINGLE without a channel or with an invalid channel

**C18** - Aluna inexistente ou fora de `ATIVO`/`AVULSO` recusa a reserva avulsa (AVU-18)
Proof: run bookings | ✓ bookings > refuses SINGLE for a student outside ATIVO and AVULSO

**C19** - Aluna já reservada na ocorrência ou fixa nela recusa a reserva avulsa (AVU-19)
Proof: run bookings | ✓ bookings > refuses SINGLE for a fixed or already booked student

**C20** - Ocorrência lotada, cancelada, bloqueada ou data passada recusa a reserva (AVU-20)
Proof: run bookings | ✓ bookings > rejects when full with a clear message and no partial state
Proof: run bookings | ✓ bookings > refuses a booking on a cancelled occurrence
Proof: run bookings | ✓ bookings > rejects a booking in an occurrence blocked by holiday or closure
Proof: run bookings | ✓ bookings > rejects a past date

**C21** - Reservas concorrentes na última vaga confirmam no máximo uma (AVU-21)
Proof: run bookings | ✓ bookings > confirms only one of two concurrent SINGLE bookings on the last spot

**C22** - A reserva avulsa não gera crédito (AVU-22)
Proof: run bookings | ✓ bookings > leaves the student credits untouched for an avulsa

**C23** - Aviso com 24h ou mais marca `CANCELADA`, libera a vaga e registra `cancelled_by = ALUNO` (AVU-23)
Proof: run notices | ✓ booking cancellations > cancels an avulsa at 24 hours with no credit and releases the spot

**C24** - Aviso abaixo de 24h, incluindo 23h59, marca `FALTA` e libera a vaga (AVU-24)
Proof: run notices | ✓ booking cancellations > records an avulsa absence at 23 hours 59 minutes with no credit

**C25** - O aviso da avulsa não gera, devolve nem cancela crédito (AVU-25)
Proof: run notices | ✓ booking cancellations > cancels an avulsa at 24 hours with no credit and releases the spot
Proof: run notices | ✓ booking cancellations > records an avulsa absence at 23 hours 59 minutes with no credit

**C26** - “Avisos desta aula” mostra a avulsa com status e “sem crédito” (AVU-26)
Proof: run readers | ✓ participants > includes an avulsa notice with status and channel
Proof: run ui | ✓ attendance actions > shows an avulsa notice with status and the no-credit consequence

**C27** - Aviso inválido, não `SINGLE`, não `ATIVA`, cancelado/bloqueado ou já iniciado é recusado sem mudança (AVU-27)
Proof: run notices | ✓ booking cancellations > refuses invalid or started avulsa notices without changes

**C28** - Avisos repetidos ou concorrentes aceitam no máximo um e liberam a vaga uma vez (AVU-28)
Proof: run notices | ✓ booking cancellations > accepts only one concurrent avulsa notice

**C29** - Retirada antes do início e com vaga restaura `ATIVA` e ocupa a vaga (AVU-29)
Proof: run notices | ✓ booking cancellations > withdraws an avulsa notice and restores the active booking

**C30** - Retirada com vaga ocupada, início chegado, ocorrência cancelada ou registro inválido é recusada sem mudança (AVU-30)
Proof: run notices | ✓ booking cancellations > refuses avulsa withdrawals when the spot is taken, started, cancelled or not a student notice

**C31** - O estúdio cancela a avulsa com `cancelled_by = ESTUDIO`, libera a vaga e não gera crédito (AVU-31)
Proof: run notices | ✓ studio cancellation > cancels an avulsa without generating a credit
Proof: run readers | ✓ occurrences > counts a studio-cancelled avulsa without a credit

**C32** - A retirada devolve a avulsa aos participantes ativos e mostra feedback de sucesso (AVU-32)
Proof: run notices | ✓ booking cancellations > withdraws an avulsa notice and restores the active booking
Proof: walk - retirar o aviso da avulsa devolve a participante e mostra o feedback de sucesso

**C33** - Aviso e retirada serializam, sem dupla liberação, dupla retirada ou restauração acima da capacidade (AVU-33)
Proof: run notices | ✓ booking cancellations > accepts only one concurrent avulsa withdrawal
Proof: run notices | ✓ booking cancellations > serializes an avulsa withdrawal with the last spot

**C34** - Aviso e retirada sem sessão ADMIN são recusados (AVU-34)
Proof: run actions | ✓ credit actions > refuses avulsa notice and withdrawal without an admin session

**C35** - Status e consequência vêm de uma função de domínio com tipo, canal e antecedência (AVU-35)
Proof: run policy | ✓ absence policy > resolves every supported absence combination from one function

**C36** - `SINGLE` nos três canais resolve `CANCELADA`/`FALTA` com crédito `NONE` (AVU-36)
Proof: run policy | ✓ absence policy > resolves every SINGLE channel as no credit

**C37** - `FIXED` resolve `CANCELADA` + geração em 24h e `FALTA` sem crédito abaixo (AVU-37)
Proof: run policy | ✓ absence policy > resolves FIXED at 24 hours and 23 hours 59 minutes
Proof: run notices | ✓ non attendance > grants a credit at exactly 24 hours

**C38** - `MAKEUP` resolve devolução em 24h e cancelamento abaixo (AVU-38)
Proof: run policy | ✓ absence policy > resolves MAKEUP at 24 hours and 23 hours 59 minutes
Proof: run notices | ✓ booking cancellations > returns the same makeup credit with its original expiry at 24 hours

**C39** - `EXPERIMENTAL` resolve `CANCELADA` + geração, preservando a AD-050 (AVU-39)
Proof: run policy | ✓ absence policy > resolves EXPERIMENTAL as cancelled with a generated credit
Proof: run notices | ✓ booking cancellations > cancels experimentals at 24 hours and 23 hours 59 minutes

**C40** - A política cobre todos os tipos e canais; novo canal é uma linha, não um ramo no serviço (AVU-40)
Proof: run policy | ✓ absence policy > covers every booking type and access channel

**C41** - O comportamento observável de `FIXED`, `MAKEUP` e `EXPERIMENTAL` não muda (AVU-41)
Proof: run notices | ✓ non attendance > records the cancellation when the notice is 24 hours or more
Proof: run notices | ✓ booking cancellations > restores early and late makeup notices with the original credit reservation
Proof: run notices | ✓ booking cancellations > restores an experimental and deletes only its generated credit

---

## Handoff

- **Next**: executar Batch 1 (Phase 1), Batch 2 (Phase 2 + Phase 3) e Batch 3 (Phase 4), um commit por task.
- **Workers**: 20 tasks em 3 batches sequenciais; o autor da tela fica separado do Verifier.
- **Dispatched:** 2026-12-14 - Batch 1 (Phase 1, T1-T6) - base HEAD db5dd04 - returned: T1 afaea06, T2 007be7e, T3 dd06947, T4 ff1c8f1, T5 b0fa218, T6 a9a432f; gates verdes (599/602/615 full, 228/230/233 quick, build+lint).
- **Dispatched:** 2026-12-14 - Batch 2 (Phase 2 + Phase 3, T7-T14) - base HEAD 06daa62 - parcial: T7 57b0bfc, T8 9e571fb; worker caiu por sobrecarga durante T9. T9 concluído pelo orquestrador em 82865cb após correção da fixture pré-existente de experimentais em 74902cd (full 629/629).
- **Dispatched:** 2026-12-15 - Batch 2 continuação (T10-T14) - base HEAD 82865cb - aguardando retorno.
- **Walked:** 2026-12-16 - `node .specs/features/aula-avulsa/walk.mjs` no dev server :3001: 17 pass / 0 fail, sem pageerror ou resposta 4xx/5xx. Cenário `Walk AA`: cadastro avulso simplificado (só nome, telefone, e-mail, status e observações), perfil com nascimento “Não informado”, sem plano e histórico `Avulsa`; reserva `SINGLE` pela Agenda com canal obrigatório (Wellhub) e sem crédito; resumo “N avulsas” e patinhos/pílula `Avulsa · Wellhub`; aviso com 24h+ registra cancelamento sem crédito e `Tipo: Avulsa`; retirada devolve a participante com feedback “sem crédito” persistente mesmo após o aviso sumir; segunda reserva com TotalPass e cancelamento pelo estúdio deixa a reserva `CANCELADA|ESTUDIO` sem gerar crédito. Dados do cenário preservados no banco de desenvolvimento para inspeção.
- **Dispatched:** 2026-12-16 - Verifier independente (author != verifier) - diff `db5dd04..HEAD` - lê `spec.md`, `tasks.md` (`## Checks`), `proofs.md` e `references/validate.md`; escreve `verification.md` e não altera código.
- **Verified:** 2026-12-16 - Verifier independente devolveu FAIL no round 1 com 4 findings (C1, C6, C27, C30), todos fechados em 7690581; `check_proofs.py` 69/69 no HEAD 7690581 e walk 17/17. `validate_verification.py` fecha o gate.
- **Blocked**: nenhuma decisão de produto pendente além do default de elegibilidade `SINGLE` (`ATIVO`/`AVULSO`), já registrado na spec.
