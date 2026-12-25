# Repaginação da Área do Aluno Design

**Spec**: `.specs/features/area-aluno-repaginacao/spec.md`
**Status**: Draft (pending task approval)

---

## Architecture Overview

A mudança é uma repaginação de apresentação com uma nova leitura de agenda no
servidor. Nenhuma tabela, action, guarda ou regra de crédito/reserva/aviso é
alterada. A arquitetura separa três responsabilidades:

1. **Leitura da agenda do aluno** (`student-area/services/calendar.ts`): lê a
   agenda completa do estúdio na janela pedida, mescla as ocorrências do aluno
   (fixos + reservas `FIXED`/`MAKEUP`/`EXPERIMENTAL`/`SINGLE`), anexa as opções
   de aula extra já calculadas pelas regras existentes e devolve **somente** um
   modelo agregado e sanitizado. Nenhum nome, participante, aviso de terceiro
   ou identidade sai desse serviço.
2. **Domínio puro** (`student-area/domain/calendar.ts` + helpers de
   apresentação): resolve `view`/`data` com fallback, calcula deslocamentos,
   rótulos, status, contagem de vagas, indicadores e textos. Toda regra de
   filtragem, mescla, ordenação e contagem fica no servidor/domínio, não em
   componentes cliente.
3. **Apresentação** (`src/app/(aluno)/aluno/**`): casca no padrão do admin,
   páginas com o mesmo container/ritmo e calendário Dia/Semana/Mês somente
   leitura fora do Dia, onde os cards reutilizam as actions existentes. Um
   provider de feedback no nível da página mantém o feedback visível mesmo
   quando o card/ação que originou a mutação desaparece após o refresh.

```mermaid
graph TD
    URL["/aluno/calendario?view=...&data=..."] --> Page["StudentCalendarPage (server)"]
    Page --> Resolve["resolveStudentCalendarParams (puro)"]
    Resolve --> Service["getStudentCalendarAgenda (service)"]
    Service --> Occ["listOccurrences (janela)"]
    Service --> Own["bookings + fixedEnrollments do aluno"]
    Service --> Opt["getStudentMakeupOptionsInWindow"]
    Occ --> Merge["Mescla por classSlotId+date, deriva status/ocupação"]
    Own --> Merge
    Opt --> Merge
    Merge --> Sanitized["StudentCalendarAgenda sanitizada"]
    Sanitized --> Views["StudentCalendarFrame + Dia/Semana/Mês"]
    Views --> Actions["NoticeAction / CancelMakeupAction / MakeupBookingAction"]
    Actions --> Existing["server actions existentes"]
    Existing --> Refresh["router.refresh() na mesma view/data"]
    Refresh --> Service
```

### Fluxo de requisição e mutação

```mermaid
sequenceDiagram
    participant U as Aluno
    participant P as Página/Server Component
    participant S as student-area service
    participant DB as Postgres
    participant A as Server Action existente
    U->>P: GET /aluno/calendario?view=dia&data=AAAA-MM-DD
    P->>S: resolve params + getStudentCalendarAgenda
    S->>DB: listOccurrences(janela) (materializa sessões futuras sob demanda)
    S->>DB: bookings/fixedEnrollments do aluno na janela
    S->>S: opções de aula extra na janela (regras atuais)
    S-->>P: agenda agregada, sem nomes
    P-->>U: cards do Dia com controls elegíveis
    U->>P: confirma Agendar / Avisar / Cancelar
    P->>A: action existente (mesmos parâmetros/guardas)
    A->>DB: transação existente
    A-->>P: resultado
    P-->>U: feedback persistente + router.refresh()
    P->>S: nova leitura da mesma janela
    S-->>U: card atualizado e agenda completa preservada
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| Janela de calendário e helpers de data | `src/modules/bookings/domain/calendar.ts` | Importar `resolveCalendarWindow`, `weekStartOf`, `weekEndOf`, `monthBoundsOf`, `monthGridDates`, `MONTH_WEEKDAY_LABELS`, `CalendarView`; não alterar o comportamento do admin. |
| `listOccurrences` e composição agregada | `src/modules/bookings/services/occurrences.ts`, `src/modules/bookings/services/composition.ts` | Ler a agenda do estúdio na janela; mapear somente campos permitidos e `composition`; usar `getOccurrenceComposition` para ocorrências próprias sem sessão materializada. |
| Regras de opções de aula extra | `src/modules/student-area/services/makeups.ts`, `src/modules/credits/services/makeups.ts` | Refatorar o coletor interno para aceitar uma janela de datas; manter `getStudentMakeupOptions` e `bookMakeupAsStudent` com o mesmo contrato. |
| Primitivas de página/estado | `src/modules/ui/components/admin-primitives.tsx` | Reutilizar `PageHeader` e `StatePanel` em todas as telas do aluno. |
| Kit e marca | `src/modules/ui/components/kit.tsx`, `src/modules/ui/components/vacancy-ducks.tsx`, `src/modules/ui/components/icon.tsx` | Reutilizar `Button`, `Chip`, `VacancyDucks`, `Icon`; adicionar somente os ícones que faltam (`home`, `perfil`) sem alterar ícones/estilos existentes. |
| Diálogo e feedback de ação | `src/modules/ui/components/confirm-dialog.tsx`, `src/modules/ui/components/action-feedback.tsx`, `src/modules/ui/components/dialog-focus.ts` | Reutilizar confirmação nativa, contenção de foco, `ActionFeedback` e o posicionamento acima da bottom bar/safe area. |
| Actions e clientes de mutação | `src/modules/student-area/actions.ts`, `src/app/(aluno)/aluno/notice-action.tsx`, `cancel-makeup-action.tsx`, `repor/makeup-booking.tsx` | Reutilizar as actions `notifyFixedAbsenceAction`, `cancelMakeupAction` e `bookMakeupAction`; adaptar os clientes para feedback persistente e copy `Aula extra`/`Agendar`. |
| Padrão de casca admin | `src/app/(admin)/layout.tsx`, `src/modules/ui/components/admin-navigation.tsx`, `more-menu.tsx` | Copiar dimensões, breakpoint 1024px, sidebar 232px, header 60px, bottom bar 72px, bottom sheet do menu e foco; não modificar esses arquivos. |
| Padrão de navegação do calendário admin | `src/app/(admin)/grade/calendar-nav.tsx`, `calendar-date-picker.tsx`, `agenda-overview.tsx` | Referência visual/composicional; criar equivalentes do aluno com `/aluno/calendario`, sem alterar o admin. |
| Testes existentes | `src/app/__tests__/student-*.test.ts`, `src/modules/student-area/services/__tests__/*.int.test.ts` | Atualizar os testes de UI/leitura para a nova forma; manter as suítes de domínio/actions existentes como regressão. |

### Integration Points

| System | Integration Method |
| --- | --- |
| Agenda do estúdio | `listOccurrences({from,to,now})` lê todas as turmas ativas na janela e materializa sessões futuras sob demanda (AD-008). Para o passado, usa as sessões já materializadas; ocorrências próprias virtuais de fixos são adicionadas sem criar sessão. |
| Reservas e fixos do aluno | Consultas Drizzle em `bookings`/`fixed_enrollments` filtradas por `studentId` e pela janela; a junção com `class_sessions`/`class_slots`/`class_types` fornece horário, modalidade, capacidade e status de sessão. |
| Opções de aula extra | O mesmo coletor de `getStudentMakeupOptions` roda em paralelo depois de `listOccurrences`, limitado à interseção da janela com `[today, latestCreditExpiry]`; devolve as mesmas opções elegíveis e crédito escolhido. |
| Mutação | `notifyFixedAbsenceAction`, `cancelMakeupAction` e `bookMakeupAction` continuam sendo as únicas portas de escrita; os cards do Dia apenas renderizam os clientes existentes/adaptados. |
| Feedback | `StudentActionFeedbackProvider` é montado por `StudentPage` em cada página do aluno; ações reportam o resultado ao provider e chamam `router.refresh()` na mesma URL. |
| Navegação | `view`/`data` vivem na query string; links GET e o date picker nativo submetem para `/aluno/calendario`; fallback inválido é resolvido no servidor antes de qualquer leitura. |

---

## Components

### Student shell e navegação

- **Purpose**: Substituir a top bar/mobile antiga pela casca do admin com sidebar
  no desktop e header compacto + bottom bar abaixo de 1024px, mantendo o guard
  e o logout existentes.
- **Location**: `src/app/(aluno)/aluno/student-shell.tsx` (modificar),
  `src/app/(aluno)/aluno/student-avatar-menu.tsx` (novo), `layout.tsx`
  (preservar guard; apenas repassa os mesmos props).
- **Interfaces**:
  - `STUDENT_NAV: readonly StudentNavItem[]` — quatro destinos com `id`, `href`,
    `label` e `icon` (`home`, `agenda`, `creditos`, `alunos/perfil` usando os
    ícones existentes ou os novos `home`/`perfil`).
  - `isStudentNavActive(pathname: string, href: string): boolean` — rotas
    aninhadas de calendário/créditos/perfil e `/aluno/repor` sob Home.
  - `StudentShell({studentName, logoutAction, children})` — renderiza sidebar
    (`aria-label="Navegação do aluno"`), header mobile
    (`data-student-mobile-header`), `<main>` com o mesmo container/padding do
    admin e bottom nav (`aria-label="Navegação inferior do aluno"`).
  - `StudentAvatarMenu({studentName, logoutAction})` — botão de avatar
    `aria-label="Abrir menu da conta de <nome>"`, `aria-haspopup="dialog"`,
    `<dialog>` bottom sheet com nome e `Sair`; foco contido via
    `containDialogFocus`, fecha em `Escape`, clique no backdrop, botão fechar e
    mudança de rota; devolve foco ao gatilho.
- **Dependencies**: `next/link`, `next/navigation`, `Icon`, `Button`,
  `containDialogFocus`.
- **Reuses**: dimensões/classes do shell admin; `confirm-dialog` focus helper;
  formulário `logoutAction` existente. O estado `no-student` de `layout.tsx`
  permanece com `Sair` e sem navegação/dados.

### StudentPage e feedback persistente

- **Purpose**: Garantir um único container, ritmo vertical e um feedback de
  mutação que sobrevive ao refresh quando o botão que originou a ação some.
- **Location**: `src/app/(aluno)/aluno/student-action-feedback.tsx` (novo),
  `src/app/(aluno)/aluno/student-page.tsx` (novo).
- **Interfaces**:
  - `StudentActionFeedbackProvider({children})` — mantém
    `ActionFeedbackState` da página, renderiza `<ActionFeedback state={...} />`
    uma vez e fornece `report(state): void`.
  - `useStudentActionFeedback(): ((state: ActionFeedbackState) => void) | null`.
  - `StudentPage({children})` — envolve o provider e aplica
    `flex min-w-0 flex-col gap-7` como wrappers comuns das telas.
- **Dependencies**: `ActionFeedback`, React context/state.
- **Reuses**: `ActionFeedback` existente (fixo acima da bottom bar e safe area);
  `NoticeAction`, `CancelMakeupAction` e `MakeupBookingAction` passam a reportar
  ao contexto quando presente, e mantêm o `ActionFeedback` local quando
  renderizados isoladamente em testes ou fora de uma página.

### Páginas repaginadas

- **Purpose**: Aplicar `PageHeader`/`StatePanel`/painéis leves e o mesmo
  container em Home, Meus créditos, Meu perfil e Agendar aula; atualizar a Home
  para a seção condicional de extras e a terminologia.
- **Location**:
  - `src/app/(aluno)/aluno/page.tsx`, `student-home-view.tsx`
  - `src/app/(aluno)/aluno/creditos/page.tsx`, `student-credits-view.tsx`
  - `src/app/(aluno)/aluno/perfil/page.tsx`, `student-profile-view.tsx`
  - `src/app/(aluno)/aluno/repor/page.tsx`, `makeup-booking.tsx`
- **Interfaces**:
  - Home: `StudentPage` + `PageHeader title={\`Oi, ${studentName}\`}`,
    descrição `Suas aulas, créditos e aulas extras.`; painel de créditos com
    contagem/expiry hint/`Agendar` condicional; painéis `Suas aulas fixas` e
    `Aulas extras agendadas` (somente se `makeups.length > 0`).
  - Créditos/perfil: `StudentPage` + `PageHeader` com os títulos atuais; painéis
    `rounded-[var(--r-lg)] border border-[var(--linha)] bg-[var(--pena)]` e
    listas com separadores `divide-[var(--linha)]`; perfil continua somente
    leitura, sem inputs/actions.
  - `/aluno/repor`: `PageHeader title="Agendar aula"` com descrição exata
    `Escolha uma aula com vaga livre para usar um crédito.`; grupos por data com
    linhas leves, horário/modalidade/vagas livres/total e ação `Agendar`; link
    `Voltar para a Home`; empty state `Nenhuma aula disponível para agendar` +
    motivo; erros com `Tentar de novo` para `/aluno/repor`.
- **Dependencies**: `StudentPage`, `PageHeader`, `StatePanel`, `VacancyDucks`,
  `Chip`, `Button`, ícones, serviços de leitura existentes.
- **Reuses**: dados e regras de `getStudentHome`, `getStudentCreditsView`,
  `getStudentProfile`, `getStudentMakeupOptions`; nenhuma regra é recalculada na
  view.

### Student calendar domain

- **Purpose**: Centralizar validação/navegação de URL, rótulos de status/tipo,
  formatação de indicadores e conversão de ocupação para props de
  `VacancyDucks` sem contaminar componentes.
- **Location**: `src/modules/student-area/domain/calendar.ts` (revisar),
  `src/modules/student-area/domain/presentation.ts` (adicionar helpers),
  `src/modules/student-area/domain/makeup.ts` (copy/erros).
- **Interfaces**:
  - `resolveStudentCalendarParams({view, data, today}): StudentCalendarWindow`
    — aceita `dia|semana|mes` + data válida; qualquer outro valor cai em
    `semana` + `today`; usa `resolveCalendarWindow` por baixo.
  - `buildStudentCalendarHref({view, data}): string` — `/aluno/calendario?view=...&data=...`;
    usado também no retry de erro preservando os dois parâmetros.
  - `shiftStudentCalendarDate(date, view, amount): string` — ±1 dia, ±7 dias,
    ou ±1 mês com clamp no último dia do mês de destino.
  - `formatStudentCalendarPeriod(view, date): string` — contexto do período no
    cabeçalho: data longa no Dia, intervalo seg–dom na Semana, mês/ano no Mês.
  - `studentOwnTypeLabel(bookingType): "Fixa" | "Aula extra"` e
    `studentStatusLabel(...)` — status próprios `Agendada`, `Presença`,
    `Cancelada`, `Falta`; sessão de terceiros `Agendada`, `Bloqueada`,
    `Cancelada`.
  - `formatAvailabilityIndicator(count)`, `formatOwnClassIndicator(count)`,
    `formatStudioClassCount(count)` — singular/plural exatos (`1 turma com
    vaga`/`N turmas com vaga`, `1 sua aula`/`N suas aulas`, `1 aula`/`N aulas`).
  - `occupancyDuckProps(occupancy): VacancyDucksProps` — quando o próprio aluno
    está incluído na composição, subtrai 1 do balde correspondente e passa
    `own`; quando não está, mantém os agregados e `own=false`.
  - `noticeRegisteredMessage(status, date): string` — mesma mensagem já usada
    na Home (crédito de reposição com vencimento ou aviso abaixo de 24h).
- **Dependencies**: helpers puros de
  `modules/bookings/domain/calendar.ts`, `classes/domain/occurrences.ts`,
  `student-area/domain/presentation.ts`.
- **Reuses**: `resolveCalendarWindow`, `weekStartOf`, `weekEndOf`,
  `monthBoundsOf`, `weekdayOf`, `absenceCreditExpiresAt`, `formatLongDate`,
  `formatDayMonth`; preserva `resolveCalendarStatus` existente para os status
  próprios.

### Student calendar read service

- **Purpose**: Produzir em uma única leitura a agenda completa agregada da
  janela e o estado de ações/indicadores, sem expor dados de outros alunos.
- **Location**: `src/modules/student-area/services/calendar.ts` (substituir a
  leitura de listas/20 itens), com apoio em `services/makeups.ts`.
- **Interfaces**:
  - `getStudentCalendarAgenda(db, {studentId, window, now?}): Promise<StudentCalendarAgenda>`
    — valida `studentId` (UUID inválido devolve agenda vazia, sem banco); executa
    primeiro `listOccurrences` na janela, depois em paralelo lê reservas/fixos
    do aluno e as opções elegíveis na janela; lança erro sanitizado se qualquer
    leitura falhar (a página converte em estado de erro).
  - `sanitizeStudioOccurrence(row): StudentOccurrenceBase` — mapeia somente
    `key`, `classSlotId`, `date`, `startTime`, `endTime`, `classTypeName`,
    `capacity`, `sessionStatus` e os quatro contadores agregados +
    `availableSpots`; descarta participantes, nomes, avisos de terceiros e
    identificadores de sessão.
  - `getStudentMakeupOptionsInWindow(db, studentId, window, now): Promise<MakeupOption[]>`
    — expõe para o calendário o mesmo coletor interno de
    `getStudentMakeupOptions`, limitado à interseção da janela com o intervalo
    `[today, latest credit expiry]`.
- **Dependencies**: `listOccurrences`, `getOccurrenceComposition`,
  `getStudentMakeupOptionsInWindow`, Drizzle (`bookings`, `fixedEnrollments`,
  `classSessions`, `classSlots`, `classTypes`), helpers puros de domínio.
- **Reuses**: composição única do módulo de bookings; cálculo de elegibilidade,
  crédito mais antigo, limite semanal e checagem de aula no dia já existentes.

### Calendar views and cards

- **Purpose**: Renderizar Dia como lista vertical, Semana como grade seg–dom no
  desktop e chooser de 7 dias abaixo de 1024px, Mês como grade mensal no desktop
  e lista compacta de dias com aula/vaga abaixo de 1024px.
- **Location**:
  - `src/app/(aluno)/aluno/calendario/page.tsx` (substituir)
  - `student-calendar-view.tsx` (frame + escolha de view)
  - `student-calendar-nav.tsx` (novo)
  - `student-calendar-date-picker.tsx` (novo, client)
  - `student-calendar-card.tsx` (novo)
  - `student-calendar-month.tsx` / `student-calendar-week.tsx` /
    `student-calendar-day.tsx` (novos, ou views coesas separadas)
- **Interfaces**:
  - `StudentCalendarPage({searchParams})` — aguarda `searchParams`, resolve o
    ator da sessão, calcula `today = todayInStudio()`, resolve a janela, chama o
    serviço em `try/catch` e renderiza `StudentPage` + `StudentCalendarFrame`
    com o corpo ou com `StatePanel kind="error"` e retry preservando view/data.
  - `StudentCalendarNav({window, today})` — `PageHeader` com título `Meu
    calendário` e descrição do período; ação `Hoje`; abas `Dia`/`Semana`/`Mês`
    como links com `aria-current`; setas anterior/próximo; date picker nativo
    estilizado sobre o rótulo do dia/mês (input `aria-label="Data"`, `name="data"`,
    `view` hidden e submit no `change`).
  - `StudentCalendarOccurrenceCard({occurrence, variant})` — em `Dia`: tempo,
    modalidade, `Chip` de status, contexto de data, `Fixa`/`Aula extra` quando
    próprio, `VacancyDucks` e, somente em Dia, ações elegíveis (`Avisar que não
    vou`, `Cancelar aula extra`, `Agendar`); em `Semana` desktop: versão
    compacta com tempo/modalidade/status/tipo próprio/patinhos e sem ações.
    Card próprio: `border-[var(--preto)] bg-[var(--pessego)]`; não próprio:
    `border-[var(--linha)] bg-[var(--pena)]`.
  - `DayView`, `WeekView`, `MonthView` — recebem `days`/`window` já resolvidos.
    `DayView` mostra estado vazio quando não há ocorrências; `WeekView` sempre
    mostra 7 dias (grade `lg:grid` e chooser `lg:hidden`) com links para Dia;
    `MonthView` usa `monthGridDates` no desktop com dias fora do mês mudos/não
    navegáveis, e lista somente dias com aula ou opção no mobile, com empty
    state mensal quando nenhum dia qualifica.
- **Dependencies**: `StudentCalendarAgenda`, helpers de domínio,
  `NoticeAction`, `CancelMakeupAction`, `MakeupBookingAction`, `PageHeader`,
  `StatePanel`, `VacancyDucks`, `Chip`, `Icon`, `Link`.
- **Reuses**: composição visual da Agenda admin (abas, setas, grid, month
  summary), sem copiar dados/participantes nem alterar o admin.

### Calendar action clients

- **Purpose**: Reaproveitar uma única implementação de agendamento/confirmação
  para `/aluno/repor` e para o card `Agendar` do Dia, com feedback persistente.
- **Location**: `src/app/(aluno)/aluno/repor/makeup-booking-action.tsx` (novo),
  `repor/makeup-booking.tsx` (revisar), `notice-action.tsx` (integrar provider),
  `cancel-makeup-action.tsx` (integrar provider + copy).
- **Interfaces**:
  - `MakeupBookingActionView({classSlotId, date, creditId, state?, pending?,
    formAction?, hideFeedback?})` — formulário oculto + `ConfirmDialog` com
    gatilho `Agendar`, título `Agendar aula`, consequência exata `Você usará 1
    crédito para agendar esta aula. Deseja confirmar?`, confirmação `Confirmar
    agendamento`, cancelar `Voltar`; feedback local quando não há provider.
  - `MakeupBookingAction({classSlotId, date, creditId})` — cliente com
    `useActionState`, chama `bookMakeupAction`, reporta sucesso/erro ao provider
    e faz `router.refresh()` no sucesso; mantém a URL atual.
  - `MakeupBookingView({options, emptyReason})` — renderiza grupos por data e,
    para cada opção, `MakeupBookingAction`; `/aluno/repor` e o calendário usam o
    mesmo componente de ação. Mensagem de sucesso vem de
    `makeupBookedMessage` atualizado (`Aula extra agendada para ...`).
  - `NoticeAction` / `CancelMakeupAction` — wrappers existentes passam a
    reportar o `state` ao provider; `CancelMakeupAction` usa a copy `Cancelar
    aula extra`, `Confirmar cancelamento` e consequência com `a aula extra`.
- **Dependencies**: `bookMakeupAction`, `notifyFixedAbsenceAction`,
  `cancelMakeupAction`, `ConfirmDialog`, `ActionFeedback`,
  `useStudentActionFeedback`, `useRouter`, `useActionState`.
- **Reuses**: validações, transações, escolha de crédito e mensagens de
  erro/sucesso existentes; nenhuma nova action.

---

## Data Models

### StudentCalendarWindow e parâmetros

```typescript
type StudentCalendarView = "dia" | "semana" | "mes";

type StudentCalendarWindow = {
  view: StudentCalendarView;
  date: string; // AAAA-MM-DD, dentro do período selecionado
  from: string; // primeira data da janela (inclusive)
  to: string;   // última data da janela (inclusive)
};
```

### Modelo sanitizado da agenda

```typescript
type StudentCalendarStatus =
  | "AGENDADA"
  | "PRESENCA"
  | "CANCELADA"
  | "FALTA"
  | "BLOQUEADA"; // este último só para sessão não própria

type StudentCalendarOccupancy = {
  fixedCount: number;
  makeupCount: number;
  experimentalCount: number;
  singleCount: number;
  availableSpots: number;
  capacity: number;
  // Tipo do próprio aluno quando ele está incluído nos contadores agregados;
  // null quando não ocupa vaga (cancelado/falta/ausência) ou é card de terceiro.
  ownType: "FIXED" | "MAKEUP" | "EXPERIMENTAL" | "SINGLE" | null;
};

type StudentCalendarNotice = {
  status: "CANCELADA" | "FALTA";
  message: string; // mensagem existente de crédito ou abaixo de 24h
};

type StudentCalendarBookOption = {
  creditId: string;
  availableSpots: number;
  capacity: number;
};

type StudentCalendarOccurrence = {
  key: string; // estável: classSlotId + date
  classSlotId: string;
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
  capacity: number;
  own: boolean;
  ownTypeLabel: "Fixa" | "Aula extra" | null;
  status: StudentCalendarStatus;
  statusLabel: string; // Agendada, Presença, Cancelada, Falta, Bloqueada
  occupancy: StudentCalendarOccupancy;
  // Ações só são renderizadas pela UI em Dia; o servidor ainda assim só
  // preenche os campos quando a regra existente permite.
  noticeState: "can-notice" | "registered" | "none";
  notice: StudentCalendarNotice | null;
  cancelMakeupBookingId: string | null;
  makeupOption: StudentCalendarBookOption | null;
};

type StudentCalendarDay = {
  date: string;
  occurrences: StudentCalendarOccurrence[];
  ownCount: number; // derivado no serviço, para indicadores Mês/Semana
  eligibleOptionCount: number; // opções elegíveis na data
};

type StudentCalendarAgenda = {
  window: StudentCalendarWindow;
  days: StudentCalendarDay[];
};
```

**Regras de preenchimento do modelo:**

- **Mescla sem duplicar**: a chave é `classSlotId + date`. O mapa parte das
  ocorrências do estúdio sanitizadas; em seguida recebe as ocorrências do aluno
  (fixos ativos/inativos cobertos pela data, reservas de qualquer tipo) na mesma
  chave. Se um fixo e uma reserva existem para o mesmo slot/data, há **um** card,
  com precedência de reserva ativa não fixa para tipo/booking de cancelamento e
  `Fixa` quando só há vínculo fixo/aviso `FIXED`. Datas de fixo são geradas da
  interseção `[window.from, window.to]` com `[startDate, endDate-1]` (ou fim do
  vínculo inativo), sem limite de 20; vínculo encerrado não gera datas futuras.
- **Status**: card não próprio usa o `sessionStatus` (`AGENDADA`, `BLOQUEADA`,
  `CANCELADA`) e os rótulos correspondentes; card próprio usa
  `resolveCalendarStatus` existente (sessão cancelada/bloqueada → `Cancelada`;
  reserva `CANCELADA` → `Cancelada`; reserva `FALTA` → `Falta`; fim já passou →
  `Presença`; senão `Agendada`). O status do card próprio cancelado por estúdio
  continua `Cancelada`, mantendo o destaque da ocorrência.
- **Ocupação**: contadores vêm de `occurrence.composition` para ocorrências do
  estúdio. Para ocorrência própria sem ocorrência de estúdio (fixo virtual
  passado ou reserva de turma inativa), calcula a composição agregada via
  `getOccurrenceComposition` com `sessionId` da reserva ou `null` para fixo
  virtual; se um fixo histórico não está mais incluído nos fixos ativos, soma 1
  fixo para representar a própria presença histórica (sem tocar no banco). O
  `ownType` é preenchido quando o aluno está de fato incluído no agregado; a UI
  usa `occupancyDuckProps` para substituir um patinho do balde correto por
  `own`, nunca somando uma vaga a mais. Card próprio cancelado/falta não ocupa
  vaga (`ownType: null`). Nenhum nome/identidade entra no modelo.
- **Ações no Dia**:
  - `noticeState = "can-notice"` somente para aula própria `FIXED` com vínculo
    fixo ativo cobrindo a data, início futuro (`hoursUntilOccurrence > 0`),
    ocorrência de estúdio com `sessionStatus === "AGENDADA"`, ausência de
    bloqueio/feriado e sem reserva `FIXED` de aviso. `registered` quando existe
    reserva `FIXED` própria com status `CANCELADA`/`FALTA` (mostra botão
    desabilitado `Aviso registrado` + mensagem). Caso contrário `none`.
  - `cancelMakeupBookingId` somente para reserva própria `MAKEUP` com status
    `ATIVA`, status resolvido `Agendada`, sessão `AGENDADA` e início futuro. Tipos
    `EXPERIMENTAL`/`SINGLE` nunca recebem esse campo.
  - `makeupOption` vem do mapa de `getStudentMakeupOptionsInWindow` indexado por
    `classSlotId + date`; é anexado ao card correspondente mesmo que a opção
    tenha sido calculada para uma ocorrência sem vínculo próprio. A UI só o
    renderiza no Dia; Semana/Mês usam apenas `eligibleOptionCount`.
- **Ordenação**: dias em ordem crescente; ocorrências por `date`, depois
  `startTime` crescente, depois `key` para determinismo. Reservas duplicadas da
  mesma chave são resolvidas deterministicamente (preferir `ATIVA`, depois
  `createdAt` mais recente, depois `id`) para nunca duplicar o card.

### Home — extras agendadas

```typescript
type UpcomingMakeup = {
  bookingId: string;
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
  bookingType: "MAKEUP" | "EXPERIMENTAL" | "SINGLE";
};
```

`StudentHome.makeups` mantém o nome interno existente, mas a consulta passa a
incluir os três tipos não fixos, filtrando `bookings.status = ATIVA`, sessão
`AGENDADA` e início futuro. A Home só renderiza `CancelMakeupAction` quando
`bookingType === "MAKEUP"`; a seção é omitida inteiramente quando a lista está
vazia.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| --- | --- | --- |
| `view` inválido ou `data` ausente/malformada | `resolveStudentCalendarParams` cai em `Semana` + `todayInStudio()` antes de ler o banco; não lança nem propaga parâmetro cru. | Calendário abre na semana atual; URL de navegação passa a carregar valores válidos. |
| Falha em `listOccurrences` (agenda) | Serviço lança erro genérico; página captura e substitui o corpo por `StatePanel kind="error"` com título amigável e retry para `/aluno/calendario?view=<view>&data=<data>`. | Estado de erro distinto de vazio, com `Tentar de novo` preservando o período. |
| Falha nas reservas/fixos do aluno | Mesma captura da página; nenhum dado parcial ou mensagem de banco aparece. | Usuário vê erro com retry; nunca agenda incompleta ou dados de outro aluno. |
| Falha nas opções de aula extra | Propagada pelo serviço (não é engolida como `options: []`); página mostra erro com retry. | Erro explícito em vez de indicador falso de ausência de vagas. |
| Falha de action de aviso/cancelamento/agendamento no Dia | Wrapper cliente devolve `{ok:false,message,field}` ao provider; `ActionFeedback` renderiza `role="alert"`; não há redirect e o Dia/cards permanecem montados. | Mensagem de erro existente em `role="alert"`, data/seleção preservadas, card `Agendar` continua disponível para retry. |
| Falha de leitura em Home/Créditos/Perfil/Agendar aula | Página captura e mostra `StudentPage` + `PageHeader` + `StatePanel error` com retry para a própria rota. | Estado de erro claro, sem stack trace ou detalhe interno. |
| Vazio legítimo | `StatePanel kind="empty"` ou painel vazio com copy específica (sem `Tentar de novo`): Dia sem aulas, Mês sem aulas/opções no mobile, Home sem fixos, `/aluno/repor` sem opções. | Diferencia vazio de erro e mantém controles de navegação disponíveis. |
| Sessão inválida/sem vínculo | Guardas de `layout.tsx`/`requireStudentPageActor` inalteradas. | Redirects existentes; acesso sem aluno mantém `Acesso indisponível` + `Sair`. |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| Exposição de nomes/participantes ao cliente | `src/modules/bookings/services/occurrences.ts` retorna `fixedStudents`, `participants`, `notices` | Vazamento de dados pessoais de outros alunos se o objeto cru for passado à UI | Mapear imediatamente para `StudentCalendarOccurrence` sanitizado no serviço; nunca tipar componentes com `OccurrenceRow`; teste de markup verifica ausência de nomes de participantes. |
| Contagem duplicada de patinhos do próprio aluno | `src/modules/ui/components/vacancy-ducks.tsx` soma `own` aos contadores | Vagas exibidas erradas e resumo acessível inconsistente | Helper único `occupancyDuckProps` subtrai do balde quando `ownType` está incluído ou mantém `own=false`; testar casos próprio fixo, própria extra, cancelado e card de terceiro. |
| Feedback desaparece após refresh | `NoticeAction`, `CancelMakeupAction`, `MakeupBookingAction` renderizam `ActionFeedback` dentro do card/ação | Sucesso de aviso/agendamento some quando o card muda ou a ação deixa de ser elegível | Provider `StudentActionFeedbackProvider` na página guarda o estado fora da árvore que o refresh substitui; wrappers reportam antes de `router.refresh()`. |
| Corrida de materialização de sessões | `listOccurrences` e `getComposition` podem materializar a mesma sessão futura | Conflito de inserção ou comportamento instável | Executar `listOccurrences` primeiro na janela; só depois, em paralelo, ler próprios e opções; `getComposition` já usa idempotência existente. |
| Custo de agenda completa em janelas grandes | `listOccurrences` materializa sessões futuras de todas as turmas ativas; `getMakeupOptionsInWindow` varre slots/dias | Latência em meses distantes com muitas turmas | Limitar opções à interseção com `[today, latest credit expiry]` e retornar cedo quando a janela está fora desse intervalo; manter uma única materialização em lote de `listOccurrences`; não fazer consultas N+1 para ocorrências de estúdio (só próprias virtuais raras). |
| Fixos históricos sem sessão materializada | `listOccurrences` (AD-008) não retorna sessões passadas nunca materializadas | Histórico próprio sumiria ao navegar para o passado | Gerar ocorrências virtuais dos fixos cobertos pela janela, sem criar sessão, e compor ocupação via agregação; testar vínculo encerrado, futuro e passado além de 20 aulas. |
| Duplicidade de reservas/fixos na mesma ocorrência | `bookings` pode ter mais de um registro histórico para o mesmo aluno/sessão | Card duplicado no calendário | Agrupar por `classSlotId+date`; selecionar registro próprio determinístico (ATIVA > recente > id); teste de interseção fixo+reserva. |
| Fuso horário e datas de calendário | `todayInStudio`, `resolveCalendarWindow` e `formatLongDate` usam fuso do estúdio | Dia/semana/mês deslocados em UTC ou browser fora do studio | Toda resolução/leitura usa helpers existentes de `classes/domain/occurrences` e `bookings/domain/calendar`; UI recebe datas `YYYY-MM-DD` prontas; testes de virada de mês/ano e 31→mês menor. |
| Input de data controlado/não sincronizado | `student-calendar-date-picker` recebe nova `date` após navegação | Input mantendo data antiga ou submit duplicado | Usar `defaultValue` com `key={date}` (ou sincronização equivalente) e `onChange` com `requestSubmit`; testar no walk de browser. |
| HTML inválido `main` aninhado no loading | `loading.tsx` renderiza `<main>` dentro do `<main>` da casca | Semântica/landmarks e possíveis ajustes de layout | Ajustar `loading.tsx` para um contêiner de estado dentro do shell mantendo `role="status"` e o texto `Respirando fundo…`; teste de markup/loading. |
| Regressão dos testes antigos de 760px/listas e copy `Reposição` | `student-calendar.test.ts`, `student-shell.test.ts`, `student-home.test.ts`, `student-makeup.test.ts` | Suíte vermelha ou expectativas antigas mascarando regressão | Atualizar cada teste na mesma tarefa que altera a camada; manter suítes de integração de regras existentes (`makeups.int`, `notice.int`, `home.int`) verdes e adicionar casos novos. |
| Admin e site público alterados por engano | `src/app/(admin)/**`, `src/modules/bookings/domain/calendar.ts`, `src/modules/ui/components/*` | Mudança fora do escopo / acoplamento visual | Não editar arquivos admin; adicionar ícones de forma aditiva sem alterar os existentes; validar `npm run build`, `npm run lint`, `npm test` e walk comparando snapshots admin. |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Onde ler a agenda completa | Serviço dedicado em `student-area/services/calendar.ts` que reutiliza `listOccurrences` e mapeia para um view model sanitizado | Mantém regras/consultas testáveis sem banco no domínio e impede exposição de participantes; componentes de UI não dependem de tipos do admin. |
| Reaproveitamento do agendamento | Extrair `MakeupBookingAction` compartilhado entre `/aluno/repor` e o card do Dia, mantendo as actions existentes | Uma única confirmação/copy/feedback/chamada de action evita divergência entre as duas superfícies. |
| Feedback após refresh | Provider de feedback no nível da página em vez de estado local do card | O card pode deixar de existir depois do refresh (aviso registrado, opção vira `Aula extra`), mas o feedback precisa permanecer visível e acessível. |
| Leitura de opções na janela | Refatorar o coletor interno de `makeups.ts` para aceitar `from/to`, preservando a assinatura pública | Reutiliza exatamente as regras de crédito, limite semanal, aula no dia e vagas; evita consulta duplicada de regras na UI ou no serviço de calendário. |
| Status/ocupação | Reutilizar `resolveCalendarStatus` e `calculateOccurrenceComposition`; derivar rótulos e subtração de patinho em helpers puros | Preserva o domínio verificado (incluindo cancelamento/aviso/bloqueio) e concentra contagem/rotulagem em funções unit-testáveis. |
| Navegação do calendário | Links GET com `view`/`data` e date picker nativo; componentes próprios do aluno espelhando o admin | Atende navegação livre, retry preservando estado e fallback; evita alterar `grade`/admin. |
| Feedback visual e marca | Tokens `--pessego`, `--pena`, `--linha`, `--preto`, Outfit, pílulas, chips, patinhos e cartões leves do admin | Mantém AD-041/AD-049 e a coerência visual pedida em AD-055 sem novo framework. |
