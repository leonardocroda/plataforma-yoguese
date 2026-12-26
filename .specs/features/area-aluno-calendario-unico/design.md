# Calendário Único da Área do Aluno Design

**Spec**: `.specs/features/area-aluno-calendario-unico/spec.md`
**Status**: Approved

**Approved**: 2026-12-26 - user: "agora sim!!!! ficou topzera! pode seguir com os proximos passos" (aprovação do design e do mockup navegável após correção dos estados de chip e da lista vazando no desktop)

---

## Architecture Overview

A área do aluno passa a ter uma única página de conteúdo em `/aluno`: o server component lê em paralelo o resumo de créditos (`getStudentCreditsView`) e a agenda do estúdio (`getStudentCalendarAgenda`) e renderiza a seção de créditos acima do calendário. A seleção de aula vive na URL (`ocorrencia=<chave>`), no mesmo contrato da grade do admin, e o painel de detalhe reusa o `ResponsiveWorkflow` compartilhado: abaixo de 1024px o painel ocupa a página com `Voltar`; a partir de 1024px o calendário fica à esquerda e o painel vira a coluna da direita. As ações do aluno (`NoticeAction`, `CancelMakeupAction`, `MakeupBookingAction`) continuam sendo client components sobre as server actions existentes e passam a viver dentro do painel; os cards do calendário viram links de seleção sem controles de ação. As rotas `/aluno/calendario`, `/aluno/creditos` e `/aluno/repor` viram redirects finos para `/aluno`.

As mudanças de rótulo e estado (chip `Agendada` só na aula própria ativa, cards brancos, canceladas filtradas, rótulo por tipo de reserva) são regras: nascem no domínio puro (`src/modules/student-area/domain/calendar.ts`), são aplicadas na leitura (`services/calendar.ts`) e chegam prontas à apresentação — nada de regra no browser.

```mermaid
sequenceDiagram
    participant Aluno
    participant Page as /aluno (server)
    participant Cred as getStudentCreditsView
    participant Cal as getStudentCalendarAgenda
    participant Panel as StudentOccurrenceDetail
    participant Action as server actions existentes

    Aluno->>Page: GET /aluno?view=semana&data=...&ocorrencia=...
    Page->>Cred: resumo (paralelo)
    Page->>Cal: agenda da janela (paralelo, canceladas filtradas)
    Cred-->>Page: count + expiryHint
    Cal-->>Page: days + occurrences (rótulos prontos)
    Page-->>Aluno: créditos + calendário + painel (se ocorrencia válida)
    Aluno->>Page: ativa card → URL ganha ocorrencia (link)
    Page->>Panel: ocorrência selecionada
    Panel-->>Aluno: informativo + ação elegível
    Aluno->>Action: confirma aviso/cancelamento/agendamento
    Action-->>Aluno: feedback + router.refresh() (mesma URL)
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| `ResponsiveWorkflow` | `src/modules/ui/components/responsive-workflow.tsx` | Estender com prop opcional `closeLabel` (default `Agenda`) para o painel do aluno usar `Voltar`; layout idêntico ao admin |
| `StatePanel`, `PageHeader` | `src/modules/ui/components/admin-primitives.tsx` | Estados de erro/vazio e cabeçalho da página única |
| `VacancyDucks` | `src/modules/ui/components/vacancy-ducks.tsx` | Ocupação agregada nos cards e no painel |
| `ConfirmDialog`, `ActionFeedback` | `src/modules/ui/components/*` | Confirmações e feedback das ações (inalterados) |
| `NoticeAction` | `src/app/(aluno)/aluno/notice-action.tsx` | Reuso integral dentro do painel |
| `CancelMakeupAction` | `src/app/(aluno)/aluno/cancel-makeup-action.tsx` | Reuso integral dentro do painel |
| `MakeupBookingAction` | `src/app/(aluno)/aluno/repor/makeup-booking-action.tsx` | Move para `aluno/makeup-booking-action.tsx` (nome interno mantido) e reusa no painel |
| `useStudentActionFeedback` | `src/app/(aluno)/aluno/student-action-feedback.tsx` | Provider de feedback por página, envolvendo página + painel |
| `getStudentCalendarAgenda` | `src/modules/student-area/services/calendar.ts` | Mesma leitura, com filtro de canceladas e novos rótulos |
| `getStudentCreditsView` | `src/modules/student-area/services/credits.ts` | Fonte do resumo compacto (`count` + `expiryHint`) |
| `buildAttendanceOptions`, regras de elegibilidade | `src/modules/student-area/domain/makeup.ts` | Regras de `Agendar`/bloqueio no painel (inalteradas) |
| `ACCESS_CHANNEL_LABELS` | `src/modules/bookings/domain/access-channel.ts` | Base para `Wellhub`/`TotalPass`/`Avulsa` no rótulo do tipo |
| `StudentShell` + `StudentPage` | `src/app/(aluno)/aluno/student-shell.tsx` / `student-page.tsx` | Casca com dois destinos e container de página |
| `formatWeekdayTime`, `formatLongDate` | `src/modules/student-area/domain/presentation.ts` | Título e data do painel |

### Integration Points

| System | Integration Method |
| --- | --- |
| Server actions de aluno | Reuso integral (`notifyFixedAbsenceAction`, `bookMakeupAction`, `cancelMakeupAction`); nenhuma action nova |
| Sessão/guardas | `resolveStudentAreaAccess` no layout de `/aluno` continua guardando tudo, inclusive os redirects |
| Grade do admin | Só como referência de interação; nenhum arquivo do admin muda |
| Domínio de reservas | `accessChannel` da reserva própria do aluno entra na leitura do calendário para o rótulo do tipo |

---

## Components

### Página única `/aluno`

- **Purpose**: Renderizar resumo de créditos + calendário completo + painel de detalhe em uma página.
- **Location**: `src/app/(aluno)/aluno/page.tsx` (substitui a Home).
- **Interfaces**:
  - `GET /aluno?view=dia|semana|mes&data=AAAA-MM-DD&ocorrencia=<chave>` - estado de view/data/seleção na URL.
- **Dependencies**: `getStudentCreditsView`, `getStudentCalendarAgenda`, `resolveStudentCalendarParams`, componentes abaixo.
- **Reuses**: `StudentPage`, `PageHeader`, `StatePanel`, `StudentActionFeedback` provider.

### Redirects de rotas antigas

- **Purpose**: Manter deep links vivos apontando para `/aluno`.
- **Location**: `src/app/(aluno)/aluno/calendario/page.tsx`, `creditos/page.tsx`, `repor/page.tsx`.
- **Interfaces**: `redirect("/aluno")` — o redirect do calendário preserva `view`, `data` e `ocorrencia`.
- **Dependencies**: Layout existente (guardas rodam antes).
- **Reuses**: `redirect` do `next/navigation`.

### `StudentCreditsSummary`

- **Purpose**: Seção compacta de créditos (contagem + vencimento) acima do calendário.
- **Location**: `src/app/(aluno)/aluno/student-credits-summary.tsx`.
- **Dependencies**: `getStudentCreditsView` (via props).
- **Reuses**: Padrão visual do resumo da antiga tela de créditos (círculo com contagem + `crédito(s) disponível(eis)` + `expiryHint`), `StatePanel` não usado — nota compacta em caso de falha.

### `StudentOccurrenceDetail` (painel)

- **Purpose**: Detalhe da aula selecionada com as ações do aluno.
- **Location**: `src/app/(aluno)/aluno/calendario/student-occurrence-detail.tsx`.
- **Interfaces**:
  - `StudentOccurrenceDetail({ occurrence, closeHref, view, date })` - informativo + área de ações.
- **Dependencies**: `StudentCalendarOccurrence` (com `noticeState`, `notice`, `cancelMakeupBookingId`, `makeupOption`).
- **Reuses**: Estrutura do `OccurrenceDetail` do admin (título `formatWeekdayTime`, modalidade + data, chip de status, `VacancyDucks`), sem participantes e sem links de perfil; ações = `NoticeAction` / `CancelMakeupAction` / `MakeupBookingAction` / só leitura.

### `StudentCalendarCard` (card/link)

- **Purpose**: Card branco clicável que seleciona a ocorrência.
- **Location**: `src/app/(aluno)/aluno/calendario/student-calendar-card.tsx`.
- **Interfaces**: variantes `day` e `week`, ambas `<Link>` com estado `selected`.
- **Reuses**: Campos existentes (hora, modalidade, chip, patinhos); novo href `buildStudentCalendarHref({ view, date, occurrence })`.

### `buildStudentCalendarHref` + rótulos (domínio)

- **Purpose**: URL canônica `/aluno` com `ocorrencia`; rótulos por tipo e status.
- **Location**: `src/modules/student-area/domain/calendar.ts`.
- **Interfaces**:
  - `buildStudentCalendarHref({ view, date, occurrence? }): string` - `/aluno?...`.
  - `studentOwnTypeLabel(bookingType, accessChannel): "Fixa" \| "Reposição" \| "Experimental" \| "Avulsa" \| "Wellhub" \| "TotalPass"`.
  - `studentOccurrenceStatus(...): string \| null` - `Agendada`/`Presença`/`Bloqueada` ou `null` (sem chip).
- **Reuses**: `resolveCalendarStatus`, `ACCESS_CHANNEL_LABELS`, `noticeRegisteredMessage`.

### `StudentShell` (navegação)

- **Purpose**: Casca com dois destinos.
- **Location**: `src/app/(aluno)/aluno/student-shell.tsx`.
- **Interfaces**: itens `Meu calendário` → `/aluno`, `Meu perfil` → `/aluno/perfil`; matching ativo: `/aluno` raiz e `/aluno/calendario` (redirect) marcam `Meu calendário`.
- **Reuses**: Sidebar/bottom bar/avatar existentes.

---

## Data Models

### `StudentCalendarOccurrence` (atualizado)

```typescript
type StudentOwnTypeLabel =
  | "Fixa"
  | "Reposição"
  | "Experimental"
  | "Avulsa"
  | "Wellhub"
  | "TotalPass";

interface StudentCalendarOccurrence {
  key: string;                 // `${classSlotId}|${date}`
  classSlotId: string;
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
  capacity: number;
  own: boolean;
  ownTypeLabel: StudentOwnTypeLabel | null; // null nas não-próprias
  statusLabel: string | null;  // "Agendada" | "Presença" | "Bloqueada" | null
  occupancy: StudentCalendarOccupancy;
  noticeState: "can-notice" | "registered" | "none";
  notice: StudentCalendarNotice | null;
  cancelMakeupBookingId: string | null;
  makeupOption: StudentCalendarBookOption | null;
}
```

**Relationships**: A leitura (`services/calendar.ts`) preenche `ownTypeLabel` e `statusLabel` já resolvidos; sessões `CANCELADA` não geram ocorrência. Reserva própria cancelada pelo aluno → `own: false`, `ownTypeLabel: null`, `statusLabel: null`.

### `StudentCreditsSummary` (view)

```typescript
interface StudentCreditsSummary {
  count: number;          // disponíveis
  expiryHint: string | null;
}
```

**Relationships**: Derivado de `getStudentCreditsView` (mesma leitura da antiga tela de créditos).

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| --- | --- | --- |
| Falha ao ler o calendário | Resumo de créditos permanece; `StatePanel` de erro com `Tentar de novo` preservando `view`/`data`/`ocorrencia` | Página única com créditos + erro de agenda recuperável |
| Falha ao ler créditos | Nota compacta no slot do resumo; calendário segue funcional | Aluno navega pelo calendário mesmo sem resumo |
| `ocorrencia` inválida ou cancelada | Overview normal + `StatePanel` vazio `Aula não encontrada`, sem painel | Sem crash, sem detalhe interno |
| Falha de ação no painel | Feedback de erro existente; URL, painel e agenda permanecem; retry pelo mesmo controle | Nada se perde; estado selecionado intacto |
| Rota antiga sem sessão válida | Guardas do layout rodam antes do redirect | Anônimo → `/login`; admin → `/grade`; senha pendente → `/nova-senha` |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| Teste-guarda da entrega anterior codifica rótulos/casca antigos (`Aula extra`, laranja, 4 destinos, `/aluno/calendario`) | `src/app/__tests__/student-area-repagination.test.ts` | Guarda entra em conflito com a nova copy e bloqueia o build | Atualizar a guarda como tarefa inicial do Execute, cobrindo os novos rótulos (L-002/L-009) |
| `resolveCalendarStatus` hoje mapeia sessão bloqueada de aula própria para `CANCELADA` | `src/modules/student-area/domain/calendar.ts:42` | Rótulo novo precisa separar "cancelada (filtrada)" de "bloqueada (chip)" sem quebrar avisos | Nova função de apresentação para o aluno; `resolveCalendarStatus` segue para quem a usa; testes novos cobrem as duas sessões |
| `expiryHint`/resumo dependem do `now` do servidor em render dinâmico | `src/modules/student-area/services/credits.ts` | Divergência de fuso se calculado no browser | Tudo em server component com `todayInStudio()`, como hoje |
| `ResponsiveWorkflow` compartilhado ganha prop nova | `src/modules/ui/components/responsive-workflow.tsx` | Risco de mudança visual no admin | Prop opcional com default `Agenda`; screenshots/guardas do admin continuam valendo |
| Remoção da Home/Créditos/Repor apaga telas com testes próprios | `src/app/(aluno)/aluno/*`, `src/modules/student-area/services/home.ts` | Testes órfãos falham | Remoção atômica: view + service + testes no mesmo commit; contratos de domínio reusados mantêm seus testes |
| Deep links antigos de `/aluno/calendario?...` | redirects | Loop ou perda de query se mal construído | Redirect constrói `/aluno?` apenas com `view`/`data`/`ocorrencia` presentes; teste de integração do redirect |

---

## Tech Decisions (only non-obvious ones)

| Decision | Choice | Rationale |
| --- | --- | --- |
| Onde vive a seleção | URL `?ocorrencia=<key>` (mesmo nome do admin) | Deep link, voltar/avançar e paridade com a grade; nenhuma state global |
| Filtro de canceladas | Na leitura (`services/calendar.ts`) com função pura testável no domínio | Regra de apresentação por trás de testes; admin continua mostrando canceladas |
| `statusLabel: string \| null` | `null` = sem chip (não-própria agendada; própria com aviso; reserva própria cancelada) | Uma regra única de chip no domínio, testável por fixture |
| Rótulo do tipo para SINGLE | `accessChannel` da reserva própria: `STUDIO`→`Avulsa`, `WELLHUB`→`Wellhub`, `TOTALPASS`→`TotalPass` | Mesma fonte de verdade do chip de canal do admin |
| Cards brancos + seleção | Todo card `bg-[var(--pena)]` com borda `--linha`; selecionado ganha estado próprio (borda realçada + fundo levemente destacado) | Seleção precisa de affordance sem reintroduzir o laranja de "aula própria" |
| Painel reusa `ResponsiveWorkflow` | Prop opcional `closeLabel` (default `Agenda`) em vez de componente novo | Menos duplicação; admin visualmente inalterado |
| Ações no painel | Mesmos client components (`NoticeAction`, `CancelMakeupAction`, `MakeupBookingAction` movido) sobre as mesmas server actions | Nenhuma action nova; `router.refresh()` já atualiza a página na mesma URL |
| Route move | `page.tsx` de `/aluno` vira o calendário; antigos caminhos viram redirects finos | Único jeito de matar a Home sem quebrar deep links |
| Chip `Bloqueada` | Qualquer ocorrência de sessão bloqueada (própria ou não) mostra `Bloqueada` e fica só leitura | Factual e explica a ausência de vagas; sessão `CANCELADA` é filtrada de vez |
