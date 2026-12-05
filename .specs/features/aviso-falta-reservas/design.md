# Aviso de Falta em Reservas Design

**Spec**: `.specs/features/aviso-falta-reservas/spec.md`
**Status**: Approved
**Approved**: 2026-12-04 - user: "segue"

---

## Approach Selection

A abordagem escolhida pelo usuário em 2026-12-04 foi **“Tabela de uso”**.

| Approach | Trade-off | Decision |
| --- | --- | --- |
| Tabela `booking_credit_uses` com vínculo histórico entre reserva e crédito | Adiciona uma tabela pequena, mas evita dependência circular e preserva a identidade do crédito depois da devolução | Escolhida |
| `bookings.credit_id` | Usa uma coluna direta, mas cria referência circular com `credits.used_booking_id` e complica o schema Drizzle | Descartada |
| Reconstruir o vínculo pelo histórico de `credit_transactions` | Evita tabela nova, mas faz a regra operacional depender de consultas de auditoria | Descartada |

## Architecture Overview

A feature adiciona um serviço para avisos de reservas `MAKEUP` e `EXPERIMENTAL`. As actions e o serviço do aviso fixo permanecem separados para preservar AD-048. O seletor atual chama a action adequada pela referência escolhida, e cada action revalida no banco o tipo da reserva.

`booking_credit_uses` guarda o crédito que agendou cada reposição. `credits.used_booking_id` continua representando somente a reserva que usa o crédito no momento. A tabela nova responde “qual crédito agendou esta reposição?” mesmo depois de devoluções e usos posteriores.

```mermaid
sequenceDiagram
    actor Admin
    participant UI as AttendanceActions
    participant Action as credits/actions
    participant Service as booking-cancellations
    participant DB as Postgres

    Admin->>UI: escolhe participante e confirma aviso
    UI->>Action: bookingId
    Action->>Action: requireAdminSession + adminLabel
    Action->>Service: registerBookingNonAttendance
    Service->>DB: transação + locks de ocorrência e reserva
    alt MAKEUP
        Service->>DB: lê booking_credit_uses e trava crédito original
        Service->>DB: CANCELADA + DEVOLUCAO ou FALTA + CANCELAMENTO
    else EXPERIMENTAL
        Service->>DB: CANCELADA + crédito CANCELAMENTO_AULA_EXPERIMENTAL
    end
    Service-->>UI: status, antecedência e efeito no crédito
    UI->>UI: router.refresh
    UI->>DB: participantes e avisos atualizados
```

```mermaid
flowchart TD
    A[Retirar aviso] --> B[Travar ocorrência e reserva]
    B --> C{Antes do início e aviso da aluna?}
    C -->|não| Z[Recusar sem alterações]
    C -->|sim| D{Tem vaga?}
    D -->|não| Z
    D -->|sim| E{Tipo}
    E -->|MAKEUP| F{Crédito original foi reutilizado?}
    F -->|sim| Z
    F -->|não| G[Reserva ATIVA + crédito RESERVADO]
    E -->|EXPERIMENTAL| H{Crédito gerado está RESERVADO ou UTILIZADO?}
    H -->|sim| Z
    H -->|não| I[Reserva ATIVA + apagar crédito e transações]
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| Regra de antecedência | `credits/domain/credit-rules.ts` | Reusar `hoursUntilOccurrence`, `isEligibleForCredit` e `absenceCreditExpiresAt` |
| Ledger de créditos | `credits/services/credits.ts` | Reusar `grantCredit`, `returnCredit` e `cancelCredit` |
| Transações de crédito | `credits/services/transactions.ts` | Registrar a restauração da reserva de crédito sem alterar vencimento |
| Composição | `bookings/services/composition.ts` | Recalcular vaga na retirada usando a fonte única |
| Criação de reposição | `bookings/services/bookings.ts` | Gravar o vínculo histórico na mesma transação da reserva de crédito |
| Cancelamento da reposição | `credits/services/makeups.ts` | Manter `cancelMakeup` como compatibilidade sobre a regra nova |
| Aviso e retirada fixa | `credits/services/cancellations.ts` | Manter sem alteração de comportamento |
| Contexto administrativo | `credits/actions.ts` | Reusar `adminContext()` e o nome da admin logada nas movimentações |
| Leitura da ocorrência | `bookings/services/participants.ts` e `occurrences.ts` | Expor tipo, reserva e efeito do crédito nos avisos |
| Seletor e feedback | `app/(admin)/grade/attendance-actions.tsx` | Ampliar o fluxo atual sem criar outra tela |
| Listagens de alunas | `students/services/students.ts` | Criar consultas específicas para reservas/créditos sem afrouxar horário fixo |

### Integration Points

| System | Integration Method |
| --- | --- |
| Reserva de crédito | `createBooking` grava `booking_credit_uses` depois de reservar o crédito; falha no vínculo desfaz toda a operação |
| Cancelamento pelo estúdio e bloqueios | Continuam usando `credits.used_booking_id` para devolver o uso atual; o vínculo histórico permanece |
| Perfil e carteira | O novo enum e os labels existentes tornam o crédito experimental visível sem fluxo adicional |
| Experimental pública | Nenhum import ou mudança em `experimentals/services`; somente participantes com `studentId` entram no seletor |

---

## Components

### Schema e migração

- **Purpose**: persistir a origem experimental e o crédito que agendou cada reposição.
- **Location**: `src/db/schema/credits.ts` e nova migration em `drizzle/`.
- **Interfaces**:
  - `creditSourceEnum` ganha `CANCELAMENTO_AULA_EXPERIMENTAL`.
  - `bookingCreditUses` relaciona uma reserva a um crédito.
- **Dependencies**: `bookings` e `credits` já existentes.
- **Reuses**: padrão de enums, FKs, índices e migrations versionadas do projeto.

### Serviço de aviso e retirada de reservas

- **Purpose**: executar as regras AVR-01 a AVR-14 e AVR-23 a AVR-30 sem duplicar o fluxo fixo.
- **Location**: `src/modules/credits/services/booking-cancellations.ts`.
- **Interfaces**:
  - `registerBookingNonAttendance(db, { bookingId, adminLabel }, now?)`
  - `withdrawBookingNonAttendance(db, { bookingId, adminLabel }, now?)`
  - Resultado do aviso: `booking`, `noticeHours`, `status`, `credit`, `creditEffect`.
  - `creditEffect`: `RETURNED | CANCELLED | GRANTED`.
- **Dependencies**: composição, regras de crédito, ledger e schema.
- **Reuses**: transações e resultados `ok/value` ou `ok:false/error/field` do módulo.

### Compatibilidade da reposição

- **Purpose**: conservar o ponto de entrada atual dos testes e do futuro autoatendimento.
- **Location**: `src/modules/credits/services/makeups.ts`.
- **Interfaces**: `cancelMakeup` delega ao serviço novo e mantém seu resultado atual.
- **Dependencies**: `registerBookingNonAttendance` com tipo `MAKEUP` revalidado.
- **Reuses**: a mesma transição passa a produzir `FALTA` abaixo de 24h, conforme a spec aprovada.

### Actions administrativas

- **Purpose**: expor os dois fluxos com autenticação e auditoria.
- **Location**: `src/modules/credits/actions.ts`.
- **Interfaces**:
  - `registerBookingNonAttendanceAction({ bookingId })`
  - `withdrawBookingNonAttendanceAction({ bookingId })`
- **Dependencies**: `adminContext()` e o serviço novo.
- **Reuses**: as actions fixas atuais não mudam. Uma action chamada para um tipo inválido é recusada pelo serviço.

### Opções e avisos da ocorrência

- **Purpose**: apresentar somente participantes elegíveis e suas consequências.
- **Location**: `bookings/services/participants.ts`, `bookings/services/occurrences.ts` e uma função pura de opções em `credits/domain/`.
- **Interfaces**:
  - `OccurrenceParticipant.bookingId: string | null`.
  - `OccurrenceNotice.bookingType`, `creditStatus` e `creditExpiresAt`.
  - `buildAttendanceOptions(fixed, participants)` produz referências `FIXED` ou `BOOKING`, nome e vínculo.
- **Dependencies**: dados das reservas, vínculos históricos e créditos carregados em lote.
- **Reuses**: a composição já exclui reservas não ativas. A função pura testa a exclusão da experimental pública sem `studentId`.

### Seletor da grade

- **Purpose**: registrar e retirar avisos pelo controle atual.
- **Location**: `src/app/(admin)/grade/attendance-actions.tsx` e `page.tsx`.
- **Interfaces**: o valor da opção identifica fixa por `studentId` ou reserva por `bookingId`.
- **Dependencies**: actions fixas e novas, `ActionFeedback`, `router.refresh`.
- **Reuses**: layout mobile-first, estado pending, mensagens de campo e botão “Retirar aviso”.

### Alunas experimentais nas telas

- **Purpose**: viabilizar agendamento e carteira da aluna `EXPERIMENTAL`.
- **Location**: `students/services/students.ts`, `app/(admin)/grade/page.tsx` e `app/(admin)/creditos/page.tsx`.
- **Interfaces**:
  - `listBookableStudents`: `ATIVO` e `EXPERIMENTAL`.
  - `listCreditStudents`: `ATIVO` e `EXPERIMENTAL`.
  - `listActiveStudents`: permanece exclusiva para os fluxos que exigem aluna ativa.
- **Dependencies**: consultas por status e telas existentes.
- **Reuses**: ordenação, busca e deep links atuais. Os textos que dizem “somente ativa” são ajustados somente nesses contextos.

---

## Data Models

### `booking_credit_uses`

```typescript
interface BookingCreditUse {
  /** PK: uma reposição tem exatamente um crédito que a agendou. */
  bookingId: string;
  /** FK credits; o mesmo crédito pode aparecer em usos de épocas diferentes. */
  creditId: string;
  createdAt: Date;
}
```

**Relationships**:

- `booking_id` é PK e FK para `bookings.id`.
- `credit_id` é FK para `credits.id`, com índice para localizar usos do mesmo crédito.
- `ON DELETE CASCADE` em `credit_id` preserva a retirada fixa da AD-048: quando um crédito e suas transações são apagados intencionalmente, seus vínculos de uso também saem.
- O registro não muda quando o crédito é devolvido, cancelado ou usado novamente.

### Migração e backfill

A migration adiciona o valor do enum, cria a tabela e executa:

```sql
INSERT INTO booking_credit_uses (booking_id, credit_id, created_at)
SELECT b.id, c.id, b.created_at
FROM bookings b
JOIN credits c ON c.used_booking_id = b.id
WHERE b.booking_type = 'MAKEUP'
ON CONFLICT (booking_id) DO NOTHING;
```

O backfill recupera os vínculos ainda representados por `used_booking_id`. Reservas antigas sem essa referência não recebem um crédito inventado; o aviso é recusado com erro de crédito original não identificável, como prevê AVR-05.

Um teste de migration executa o SQL real de backfill sobre uma reserva e um crédito preexistentes. `clearTables` inclui a tabela nova.

### Origem e labels

- `CANCELAMENTO_AULA_EXPERIMENTAL`: label “Cancelamento de aula experimental”.
- `RETIRADA_AVISO`: label “Retirada de aviso”, usada na restauração do crédito da reposição.
- As origens e vencimentos já gravados não são recalculados.

---

## Transactional Rules

### Registro do aviso

1. Ler a referência inicial da reserva e iniciar a transação.
2. Travar a ocorrência e depois a reserva. Toda escrita de aviso/retirada usa essa ordem.
3. Reler e validar tipo, status `ATIVA`, ocorrência e horário. `hoursUntilOccurrence <= 0` recusa.
4. Em `MAKEUP`, localizar `booking_credit_uses`, travar o crédito original e exigir que ele ainda esteja `RESERVADO` para essa reserva.
5. Em `MAKEUP`, atualizar a reserva e devolver/cancelar o mesmo crédito na mesma transação. `expires_at` nunca é alterado.
6. Em `EXPERIMENTAL`, atualizar para `CANCELADA` e chamar `grantCredit` com `sourceBookingId`, `sourceSessionId` e `absenceCreditExpiresAt(sessionDate)`.
7. Retornar o efeito para a UI. Qualquer recusa ou erro desfaz toda a transação.

### Retirada do aviso

1. Travar ocorrência e reserva na mesma ordem do registro.
2. Exigir `CANCELADA` ou `FALTA`, `cancelledBy = ALUNO`, tipo `MAKEUP`/`EXPERIMENTAL`, início futuro e ocorrência não cancelada.
3. Consultar `getOccurrenceComposition` com a reserva ainda inativa. `availableSpots <= 0` recusa antes de qualquer escrita.
4. Em `MAKEUP`, travar o crédito original pela tabela histórica e recusar se outro vínculo de uso posterior ao original existir ou se `used_booking_id` apontar para outra reserva. Usos anteriores à reserva original não bloqueiam.
5. Em `MAKEUP`, registrar `RETIRADA_AVISO` para `RESERVADO`, restaurar `used_booking_id` e reativar a reserva. O crédito esperado está `DISPONIVEL` ou `CANCELADO`; outro estado é recusado.
6. Em `EXPERIMENTAL`, travar o crédito de `source_booking_id`, recusar `RESERVADO`/`UTILIZADO`, apagar transações e crédito e reativar a reserva.
7. Limpar `cancelled_at` e `cancelled_by` ao reativar. Uma segunda retirada encontra `ATIVA` e é recusada.

O lock da ocorrência serializa a retirada com `createBooking`. Se a nova reserva confirmar a última vaga primeiro, a retirada recusa. Se a retirada confirmar primeiro, a nova reserva recusa por falta de vaga ou crédito.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| --- | --- | --- |
| Reserva inexistente, tipo inválido ou já avisada | Recusa dentro da transação | Mensagem no formulário, sem mudança na grade |
| Início atingido ou ocorrência indisponível | Recusa sem movimentar crédito | Explica que a aula já começou ou não aceita aviso |
| Crédito original ausente | Recusa antes de atualizar a reserva | Explica que o crédito da reposição não foi identificado |
| Crédito reutilizado | Recusa a retirada | Orienta a resolver a nova reposição antes |
| Sem vaga na retirada | Recusa antes de restaurar | Informa que a vaga liberada já foi ocupada |
| Crédito experimental reservado/utilizado | Recusa a retirada | Orienta a resolver a reposição que usa o crédito |
| Repetição ou corrida | Locks e índices decidem uma única transição | Uma operação conclui; a outra recebe erro sem efeitos parciais |
| Falha ao gravar crédito, vínculo ou transação | Rollback completo | Erro genérico de operação, sem estado parcial |

---

## Risks & Concerns

| Concern | Location | Impact | Mitigation |
| --- | --- | --- | --- |
| A devolução limpa a referência atual | `credits/services/credits.ts:190-200` | O crédito original deixa de ser localizável | Tabela histórica, escrita na reserva e backfill |
| `cancelMakeup` lê e atualiza sem lock da reserva | `credits/services/makeups.ts:141-249` | Corridas podem duplicar transições | Delegar ao serviço transacional com locks e revalidação |
| Cancelamento tardio hoje grava sempre `CANCELADA` | `credits/services/makeups.ts:185-192` | Não atende AVR-03 | A compatibilidade passa a devolver `FALTA`; o teste existente é atualizado pela nova regra, sem remover as demais asserções |
| Vaga pode ser ocupada depois do aviso | composição e `createBooking` | Retirada poderia exceder capacidade | Lock da ocorrência e composição antes da reativação |
| Crédito pode ter vários ciclos de uso | `returnCredit` e `reserveCredit` | Retirar o aviso errado roubaria o crédito de outra reserva | Histórico de usos, comparação temporal e checagem do `used_booking_id` atual sob lock |
| Existem duas experimentais | `bookings` e `experimentals` | Crédito poderia ser associado à pessoa errada | Somente `bookingId` com `studentId`; fluxo público fora das opções e sem mudanças |
| Deleção de crédito fixo pode conflitar com a FK nova | `withdrawNonAttendance` | Regressão na AD-048 | `ON DELETE CASCADE` somente nos vínculos de uso do crédito apagado |
| Leitura adicional dos avisos pode gerar N+1 | `listOccurrences` | Grade mais lenta | Carregar vínculos e créditos em lote pelos IDs da janela |
| Uma listagem ampliada poderia liberar fixo indevidamente | `grade/page.tsx` | Aluna experimental sem plano viraria fixa | Consultas separadas para reserva/crédito e `listActiveStudents` no vínculo fixo |
| Testes atuais não conhecem a tabela | `src/test/fixtures.ts` | FKs e resíduo entre testes | Incluir `booking_credit_uses` no `TRUNCATE` e provar o backfill com o SQL da migration |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Identidade do crédito original | `booking_credit_uses` | Escolha explícita do usuário; mantém o histórico sem depender do uso atual |
| Serviço fixo | Separado do serviço novo | Reduz blast radius e preserva AD-048 |
| `used_booking_id` | Continua sendo o uso atual | Bloqueios e cancelamento do estúdio não precisam mudar |
| Vencimento experimental | Reusa `absenceCreditExpiresAt` | Mesma âncora aprovada para aula perdida, sem duplicar cálculo de fuso |
| Restauração da reposição | `RETIRADA_AVISO` para `RESERVADO` | Devolve exatamente o estado anterior ao aviso e mantém auditoria |
| Interface | Seletor atual com referências tipadas | Decisão do usuário e menor mudança visual |
| Consulta de participantes | Regras puras e leitura em lote | Filtros e contagens ficam fora do cliente e são testáveis |
| Novo padrão de projeto | Nenhum | As decisões ficam na feature; AD-050 já registra a regra de produto |
