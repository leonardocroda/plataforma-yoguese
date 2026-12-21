# Área do Aluno Design

**Spec**: `.specs/features/area-aluno/spec.md`
**Status**: Draft

---

## Approach Selection

| Abordagem | Trade-off | Decisão |
| --- | --- | --- |
| Módulo `student-area` orquestrando os serviços existentes, com guarda de sessão própria e adaptadores transacionais mínimos nos serviços de crédito/reserva | Adiciona um módulo de leitura/ação e pequenos pontos de extensão nos serviços já verificados; concentra o autoatendimento sem duplicar regras de crédito, aviso ou reserva | Escolhida |
| Colocar tudo dentro de `credits/` e `bookings/` | Evita módulo novo, mas mistura leitura de telas, sessão e composição da Home com regras de crédito e aumenta o acoplamento | Descartada |
| Uma única action genérica de mutação para a área do aluno | Menos arquivos, mas perde validação por operação, mensagens específicas e rastreabilidade das recusas | Descartada |

A escolha mantém as regras de negócio nos serviços que já têm testes de integração. O módulo novo cuida do ator autenticado (`ALUNO` ligado a `students`), das leituras agregadas das telas e da tradução de erros para a voz do aluno. O admin continua nos caminhos atuais, sem herdar os limites do autoatendimento.

---

## Architecture Overview

A feature tem quatro blocos:

1. **Acesso e sessão:** o admin libera a conta no detalhe do aluno; `/login` aceita `ADMIN` e `ALUNO`; a sessão assinada carrega um claim opcional de troca de senha obrigatória; `/nova-senha` conclui o primeiro acesso.
2. **Casca do aluno:** `(aluno)/aluno/layout.tsx` resolve a sessão antes de renderizar, redireciona por papel/estado e oferece navegação entre as quatro telas e "Sair".
3. **Leituras da área:** serviços em `src/modules/student-area/services/` montam Home, calendário, créditos, perfil e opções de reposição a partir dos serviços existentes e de consultas em lote. Toda decisão de estado, ordenação, corte, status efetivo e limite fica no servidor/domínio.
4. **Mutações do aluno:** actions em `src/modules/student-area/actions.ts` derivam o `studentId` exclusivamente da sessão e chamam adaptadores que reutilizam os serviços transacionais de aviso, reserva e cancelamento.

```mermaid
sequenceDiagram
    actor Pessoa
    participant Login as LoginPage
    participant Action as auth/actions
    participant Cred as verifyCredentials
    participant Session as signed cookie
    Pessoa->>Login: envia e-mail e senha em /login
    Login->>Action: loginAction
    Action->>Cred: valida e-mail normalizado + hash (ADMIN ou ALUNO)
    alt inválido
        Action-->>Login: "E-mail ou senha inválidos"
    else ADMIN
        Action->>Session: setSessionCookie(role ADMIN)
        Action-->>Pessoa: redirect /grade
    else ALUNO com troca pendente
        Action->>Session: setSessionCookie(role ALUNO, passwordChangeRequired)
        Action-->>Pessoa: redirect /nova-senha
    else ALUNO com senha própria
        Action->>Session: setSessionCookie(role ALUNO)
        Action-->>Pessoa: redirect /aluno
    end
```

```mermaid
flowchart TD
    A[Clique na área do aluno] --> B[Action da área]
    B --> C[Sessão ALUNO + vínculo students + sem troca pendente]
    C -->|falha| Z[Recusa sem alterar nada]
    C -->|ok| D[Ator com studentId da sessão]
    D --> E{Operação}
    E -->|Aviso de fixa| F[student-area/services/notice]
    F --> G[registerNonAttendance com adminLabel aluno]
    E -->|Agendar reposição| H[student-area/services/makeups]
    H --> I[bookMakeupByStudent com limite semanal + 1 por dia + crédito mais antigo]
    E -->|Cancelar reposição| J[student-area/services/makeups]
    J --> K[registerBookingNonAttendance com guarda de dono e tipo MAKEUP]
    G --> L[Postgres em transação]
    I --> L
    K --> L
    L --> M[router.refresh na tela]
```

### Fluxo de acesso administrativo

```mermaid
sequenceDiagram
    actor Admin
    participant Page as /alunos/[id]
    participant UI as StudentAccessCard
    participant Act as student-access-actions
    participant Svc as student-access service
    participant DB as Postgres
    Admin->>Page: abre o detalhe do aluno
    Page->>DB: getStudentProfile + estado de acesso
    Page-->>UI: hasAccess, loginEmail
    Admin->>UI: "Liberar acesso" ou "Gerar nova senha temporária"
    UI->>Act: studentId (nunca user id)
    Act->>Act: requireAdminSession
    Act->>Svc: release / regenerate
    Svc->>DB: transação + locks + hash da senha temporária
    Svc-->>UI: senha temporária em texto puro uma única vez
    UI->>UI: estado local exibe a senha; recarregar limpa
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| Sessão assinada | `src/modules/auth/services/session.ts` e `domain/session-token.ts` | Estender com claim opcional `passwordChangeRequired` compatível com tokens atuais; reutilizar `getSession`, `setSessionCookie`, `clearSessionCookie` |
| Credenciais e hash | `src/modules/auth/services/credentials.ts` e `domain/password.ts` | Remover o filtro de papel; reutilizar `hashPassword`/`verifyPassword` e `normalizeEmail`; adicionar geração e validação de nova senha no domínio |
| Contexto admin | `src/modules/auth/services/session.ts` | `requireAdminSession` continua guardando as actions de acesso |
| Perfil e vínculos | `src/modules/students/services/students.ts` e `enrollments.ts` | Reutilizar `getStudentProfile`, `updateStudent` e a definição de vínculo ativo; sincronizar e-mail de login no `updateStudent` |
| Créditos | `src/modules/credits/services/credits.ts` | Reutilizar `listStudentCredits` e o status efetivo (AD-007); acrescentar a ocorrência de uso para "Meus créditos" |
| Reposição | `src/modules/credits/services/makeups.ts` | Reutilizar `bookMakeupByStudent`, `cancelMakeup` e `getMakeupEligibility`; adicionar o limite de uma aula por dia, checagem de início e `cancelMakeupByStudent` |
| Aviso e cancelamento | `src/modules/credits/services/cancellations.ts` e `booking-cancellations.ts` | Reutilizar `registerNonAttendance` (24h, crédito, falta) e `registerBookingNonAttendance` (devolução/cancelamento do crédito); adicionar guardas opcionais de dono/tipo e lock da ocorrência no aviso |
| Composição e ocorrência | `src/modules/bookings/services/composition.ts`, `sessions.ts` e `domain/composition.ts` | Reutilizar `getComposition` para vagas/patinhos e `materializeSession` para ocorrências futuras |
| Regras de crédito/data | `src/modules/credits/domain/credit-rules.ts`, `credit-week.ts` e `classes/domain/occurrences.ts` | Reutilizar `isCreditValidForOccurrence`, `isCreditValidForDate`, `hoursUntilOccurrence`, `absenceCreditExpiresAt`, `countWeeklyMakeups`, `todayInStudio`, `addDays`, `weekdayOf`, `studioDateTimeToInstant` |
| Labels de crédito | `src/modules/credits/domain/labels.ts` | Reutilizar `creditStatusLabel`, `creditSourceLabel` e `creditTransactionLabel` |
| Data/hora de apresentação | `src/modules/bookings/domain/presentation.ts` | Reutilizar `hourLabel`, `formatGradeDate`, `formatGradeTime`; criar rótulos curtos do aluno em domínio próprio |
| UI kit | `src/modules/ui/components/kit.tsx`, `vacancy-ducks.tsx`, `action-feedback.tsx`, `confirm-dialog.tsx` | Reutilizar `Button`, `Field`, `Chip`, `VacancyDucks`, `ActionFeedback` e `ConfirmDialog` em todas as telas |
| Shell admin | `src/app/(admin)/layout.tsx`, `src/modules/ui/components/admin-navigation.tsx` | Referência de guarda, logout e navegação responsiva; o shell do aluno reutiliza o padrão sem sidebar administrativa |
| Testes e fixtures | `src/test/auth.ts`, `src/test/fixtures.ts`, `src/test/postgres.ts` | Reutilizar mock de `next/headers`, `clearTables`, `createTestClass`, `createStudents`, `grantTestCredit` |

### Integration Points

| System | Integration Method |
| --- | --- |
| Schema Postgres/Drizzle | `users.must_change_password` (default `false`) e índice único em `students.user_id` (nullable, vários nulos permitidos); migrations geradas em `drizzle/` |
| Login | `/login` continua sendo a única porta; `loginAction` decide o destino por papel e pendência |
| Sessões | Cookie assinado de 7 dias; claim booleano opcional só é gravado quando verdadeiro e só bloqueia a área se o banco ainda marcar `must_change_password = true` |
| Avisos do aluno | `registerNonAttendance` com `adminLabel: "aluno"` e lock da ocorrência dentro da transação |
| Reposições | `bookMakeupByStudent` ganha verificação de aula ativa no dia e de início futuro; `bookMakeupByAdmin` não muda |
| Cancelamento pelo aluno | `registerBookingNonAttendance` aceita guardas opcionais `expectedStudentId`/`expectedBookingType`; `cancelMakeupByStudent` passa `studentId` da sessão e `MAKEUP` |
| E-mail do aluno | `updateStudent` atualiza `students.email` e `users.email` na mesma transação quando há conta vinculada |
| Rotas | Novo route group `(aluno)/aluno` com Home, calendário, créditos, perfil e fluxo de reposição; `/nova-senha` fora do layout do aluno |

---

## Components

### Schema e migrações

- **Purpose**: persistir a pendência de troca de senha e garantir um único aluno por conta de acesso.
- **Location**: `src/db/schema/users.ts`, `src/db/schema/students.ts` e migrations em `drizzle/`.
- **Interfaces**:
  - `users.mustChangePassword: boolean` (`must_change_password`, not null, default false).
  - `students.userId` com índice único `students_user_id_unico` (nullable).
- **Dependencies**: Drizzle ORM e Postgres.
- **Reuses**: padrão de migrations versionadas e `clearTables`.

### Domínio de autenticação

- **Purpose**: concentrar geração/validação de senha e claim de sessão sem banco.
- **Location**: `src/modules/auth/domain/password.ts`, `session-token.ts`.
- **Interfaces**:
  - `generateTemporaryPassword(): string` - 10 caracteres aleatórios de alfabeto sem caracteres ambíguos, via `randomInt`.
  - `validateNewPassword(input: { newPassword: string; confirmation: string; verifyCurrent: (candidate: string) => boolean }): { ok: true } | { ok: false; error: string; field: "newPassword" | "confirmation" }`.
  - `SessionPayload` ganha `passwordChangeRequired?: true`; `verifySessionToken` rejeita claim que não seja booleano.
- **Dependencies**: `node:crypto`.
- **Reuses**: `hashPassword`/`verifyPassword` atuais.

### Serviços de sessão e acesso administrativo

- **Purpose**: autenticar os dois papéis, guardar claim de troca e executar liberação/geração de senha temporária.
- **Location**: `src/modules/auth/services/credentials.ts`, `session.ts`, `student-access.ts`, `student-password.ts`; actions em `src/modules/auth/actions.ts`, `student-access-actions.ts`, `student-password-actions.ts`.
- **Interfaces**:
  - `verifyCredentials(db, { email, password })` - busca por e-mail normalizado sem filtrar papel nem status do aluno.
  - `setSessionCookie(user: { id; role; passwordChangeRequired?: boolean })` - grava claim só quando `true`; `getSession()` devolve `passwordChangeRequired?: true`.
  - `getStudentAccessState(db, studentId): Promise<StudentAccessState>`.
  - `releaseStudentAccess(db, { studentId }, now?): Promise<StudentAccessResult>` - cria usuário `ALUNO` com e-mail normalizado, senha temporária aleatória só em hash, `mustChangePassword = true`, vincula em `students.user_id`, retorna `{ temporaryPassword, loginEmail }`.
  - `generateNewTemporaryPassword(db, { studentId }, now?): Promise<StudentAccessResult>` - troca o hash, marca `mustChangePassword = true`, retorna nova senha temporária; invalida a anterior.
  - `changeStudentPassword(db, { userId, newPassword, confirmation }, now?)` - exige `role = ALUNO` e `mustChangePassword = true`, grava novo hash e limpa a flag.
  - Actions administrativas exigem `requireAdminSession()` e retornam `ok/value` ou `ok:false/error`.
  - `changePasswordAction(prevState, formData)` exige sessão `ALUNO` com claim pendente, chama o serviço, renova o cookie sem claim e redireciona `/aluno`; erro mantém sessão, claim e flag.
- **Dependencies**: `users`, `students`, `hashPassword`, `generateTemporaryPassword`, `validateNewPassword`, `normalizeEmail`.
- **Reuses**: guarda admin, padrão `ok/value` e mensagens de erro dos serviços.

### Guarda e serviço de sessão do aluno

- **Purpose**: resolver quem é o aluno autenticado e impedir acesso cruzado ou com troca pendente.
- **Location**: `src/modules/student-area/services/session.ts`.
- **Interfaces**:
  - `resolveStudentAreaAccess(db): Promise<StudentAreaAccess>` - lê o cookie e devolve `no-session | admin | no-student | password-change | student`.
  - `getStudentActionActor(db): Promise<{ ok: true; value: StudentActor } | { ok: false; error: string }>` - para actions; exige papel `ALUNO`, vínculo na sessão e sem claim pendente ativo.
  - `requireStudentPageActor(db): Promise<StudentActor | null>` - para páginas: redireciona `no-session` → `/login`, `admin` → `/grade`, `password-change` → `/nova-senha`; `no-student` devolve `null` para o layout mostrar a recusa.
  - `resolveStudentLoginDestination(db, session): Promise<"/aluno" | "/nova-senha" | "/grade">`.
  - Regra de pendência: `session.passwordChangeRequired === true && user.mustChangePassword === true`; sessão antiga sem claim continua válida após reset (default do spec).
- **Dependencies**: `getSession`, tabelas `users` e `students`.
- **Reuses**: `getSession` e `redirect`.

### Serviços da área do aluno

- **Purpose**: montar as leituras das telas e adaptar as mutações do aluno aos serviços existentes.
- **Location**: `src/modules/student-area/services/` e `src/modules/student-area/actions.ts`.
- **Interfaces**:
  - `getStudentHome(db, studentId, now?): Promise<StudentHome>` - resumo de créditos, próximas aulas fixas (próxima ocorrência `AGENDADA` futura de cada vínculo ativo, até 8 semanas), reposições `ATIVA` futuras, aviso já registrado e mensagem correspondente.
  - `notifyFixedAbsence(db, { studentId, classSlotId, date }, now?): Promise<ServiceResult<NoticeOutcome>>` - valida UUID/data, materializa a ocorrência futura se preciso e recusa sessão `BLOQUEADA`/`CANCELADA` ou início `<= 0`; chama `registerNonAttendance` com `adminLabel: "aluno"`; traduz erros.
  - `getStudentMakeupOptions(db, studentId, now?): Promise<MakeupFlow>` - lista opções futuras `AGENDADAS` com vaga, crédito válido pelo início da aula, semana abaixo de 2 e sem aula ativa no dia; devolve `emptyReason` quando vazio.
  - `bookMakeupAsStudent(db, { studentId, classSlotId, date, creditId }, now?): Promise<ServiceResult<MakeupOutcome>>` - valida UUIDs; recusa crédito que não pertence ao aluno, não está `DISPONIVEL` ou não cobre o início da ocorrência; escolhe o crédito válido que vence primeiro; chama `bookMakeupByStudent`; traduz erros.
  - `cancelMakeupAsStudent(db, { studentId, bookingId }, now?): Promise<ServiceResult<CancellationOutcome>>` - chama `cancelMakeupByStudent` (dono + tipo `MAKEUP`).
  - `getStudentCalendar(db, studentId, now?): Promise<StudentCalendar>` - listas `upcoming` e `history` derivadas de reservas + ocorrências de vínculos fixos, com status, tipo, ordenação e corte.
  - `getStudentCreditsView(db, studentId, now?): Promise<StudentCreditsView>` - créditos efetivos do aluno, resumo de disponíveis e ocorrência de uso.
  - Actions `notifyFixedAbsenceAction({ classSlotId, date })`, `bookMakeupAction({ classSlotId, date, creditId })`, `cancelMakeupAction({ bookingId })`: obtêm ator via `getStudentActionActor` e recusam sem efeito quando falta sessão/papel/vínculo ou há troca pendente.
- **Dependencies**: serviços de créditos, reservas, composição, alunos e domínio de apresentação/calendário/reposição.
- **Reuses**: `registerNonAttendance`, `bookMakeupByStudent`, `cancelMakeupByStudent`, `getComposition`, `listStudentCredits`, `materializeSession`.

### Domínio de apresentação e regras do aluno

- **Purpose**: concentrar cálculos puros e testáveis de rótulos, prazos, status de calendário e escolha de crédito.
- **Location**: `src/modules/student-area/domain/presentation.ts`, `calendar.ts`, `makeup.ts`.
- **Interfaces**:
  - `formatRelativeFuture(target: Date, now: Date): string` - `daqui a N dias/horas/minutos` com piso; abaixo de 1 minuto, `daqui a menos de 1 minuto`.
  - `formatCreditExpiryHint(expiresAt: Date, now: Date): string` - dias de calendário no fuso do estúdio: `Vence hoje`, `Vence em N dias` para 1..7, senão `O mais antigo vence em <dia> <mês>`.
  - `summarizeAvailableCredits(credits, now)` - `{ count, oldestExpiresAt, expiryHint, canBook }`.
  - `formatWeekdayTime(date, startTime)` (`Terça, 19h`), `formatLongDate(date)` (`Terça, 10 de dezembro`), `formatDayMonth(date)` (`12 dez`), `formatDateTime(instant)`, `formatCreditDateTime(instant)`.
  - `selectEarliestValidCredit(credits, occurrence, now)` - filtra `DISPONIVEL` (`status` efetivo), vencimento > agora e `start <= expiresAt` via `isCreditValidForOccurrence`; ordena por `expiresAt` ascendente e devolve o primeiro.
  - `resolveCalendarStatus(input)` e `buildCalendarLists(entries, now)` - status `AGENDADA | PRESENCA | CANCELADA | FALTA`, rótulos `Agendada | Presença | Cancelada | Falta`, tipo `Fixa | Reposição | Experimental | Avulsa`, ordenação e corte de 20 no histórico.
  - `emptyMakeupReason(flags)` e `mapStudentMakeupError(raw)` - mensagens claras em português do aluno.
  - `cancelMakeupFeedback(creditStatus)` e `makeupBookedMessage(option)` - feedback de sucesso com consequência do crédito e data/hora/modalidade.
- **Dependencies**: funções puras de `credits/domain` e `bookings/domain/presentation`.
- **Reuses**: `isCreditValidForOccurrence`, `hoursUntilOccurrence`, `weekdayOf`, `hourLabel`, `creditStatusLabel`.

### UI do admin: acesso do aluno

- **Purpose**: mostrar o estado de acesso e entregar a senha temporária uma única vez no detalhe do aluno.
- **Location**: `src/app/(admin)/alunos/[id]/student-access.tsx` e `page.tsx`.
- **Interfaces**:
  - `StudentAccessCard({ studentId, hasAccess, loginEmail })` cliente com `useActionState`; botões "Liberar acesso" ou "Gerar nova senha temporária"; sucesso exibe e-mail e senha em `<code>`; `router.refresh()` atualiza o estado; recarregar a página perde a senha.
  - Página `alunos/[id]` chama `getStudentAccessStateAction(student.id)` e renderiza o cartão junto do perfil.
- **Dependencies**: `releaseStudentAccessAction`, `generateNewTemporaryPasswordAction`, `ActionFeedback`.
- **Reuses**: layout do detalhe, `Button`, `Field`, tokens de marca.

### UI do aluno

- **Purpose**: entregar as telas do recorte com a composição do guia, responsivas e acessíveis.
- **Location**: `src/app/(aluno)/aluno/` e `src/app/nova-senha/`.
- **Rotas**:
  - `/login` (atualizada): copy neutra ("Entre com seu e-mail e senha. Se você ainda não tem acesso, fale com o estúdio."), sem "Área da professora" e sem o feminino de aluno.
  - `/nova-senha`: cartão centralizado com logo, campos "Nova senha" e "Confirme a nova senha", botão "Salvar nova senha" e link "Sair"; fora do layout do aluno.
  - `/aluno`: Home com "Oi, <nome>", cartão de créditos, "Suas aulas fixas", "Reposições marcadas"; link "Repor" para `/aluno/repor`.
  - `/aluno/repor`: lista de opções elegíveis com confirmação; estado vazio com motivo e sem controle de confirmação.
  - `/aluno/calendario`: seções "Próximas aulas" e "Histórico" (até 20), estado vazio.
  - `/aluno/creditos`: resumo de disponíveis, lista de créditos com status/saldo/histórico, estado vazio.
  - `/aluno/perfil`: descrição somente leitura, sem campos ou botões de edição, estado vazio para dados ausentes.
- **Componentes**:
  - `StudentShell({ studentName, logoutAction, children })` cliente com navegação superior no desktop e barra inferior no mobile; links "Home", "Meu calendário", "Meus créditos", "Meu perfil" e ação "Sair".
  - `layout.tsx` resolve `getStudentAreaAccess` e mostra `Acesso indisponível` + "Sair" quando `no-student`.
  - `loading.tsx` mostra "Respirando fundo…".
  - `NoticeAction` cliente reutiliza `ConfirmDialog` com confirmação exata `Você deseja avisar que não poderá comparecer a esta aula?`, trigger "Avisar que não vou", feedback e `router.refresh()`.
  - `CancelMakeupAction` cliente reutiliza `ConfirmDialog` e `cancelMakeupFeedback`.
  - `MakeupBookingFlow` cliente lista opções agrupadas por data, mostra patinhos/vagas e usa `ConfirmDialog`; em sucesso mostra a confirmação com data, hora e modalidade e chama `router.refresh()`.
- **Dependencies**: services/actions da área, UI kit e tokens do guia.
- **Reuses**: `VacancyDucks`, `ConfirmDialog`, `ActionFeedback`, `Button`, `Field`, `Chip`, classes `.btn-*`, `.papel`, `.bolha`, `formatGradeDate`.

---

## Data Models

### Schema

```typescript
// users
interface User {
  id: string;
  name: string;
  email: string; // único, normalizado
  passwordHash: string;
  role: "ADMIN" | "ALUNO";
  mustChangePassword: boolean; // novo: default false
  createdAt: Date;
  updatedAt: Date;
}

// students (trecho alterado)
interface StudentLink {
  userId: string | null; // índice único: no máximo 1 aluno por conta ALUNO
}
```

### Tipos de domínio e serviço

```typescript
type StudentActor = {
  userId: string;
  studentId: string;
  name: string;
  email: string;
};

type StudentAreaAccess =
  | { kind: "no-session" }
  | { kind: "admin" }
  | { kind: "no-student" }
  | { kind: "password-change"; userId: string }
  | { kind: "student"; actor: StudentActor };

type StudentAccessState = {
  hasAccess: boolean;
  loginEmail: string | null;
};

type StudentAccessResult =
  | { ok: true; value: { temporaryPassword: string; loginEmail: string } }
  | { ok: false; error: string; field?: string };

type UpcomingFixedClass = {
  enrollmentId: string;
  classSlotId: string;
  sessionId: string;
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
  weekday: number;
  startInstant: Date;
  relativeLabel: string;
  capacity: number;
  composition: {
    fixedCount: number;
    makeupCount: number;
    experimentalCount: number;
    singleCount: number;
    availableSpots: number;
    own: boolean;
  };
  notice: null | {
    status: "CANCELADA" | "FALTA";
    message: string;
  };
  canNotice: boolean;
};

type UpcomingMakeup = {
  bookingId: string;
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
};

type StudentHome = {
  studentName: string;
  availableCredits: { count: number; expiryHint: string | null; canBook: boolean };
  fixedClasses: UpcomingFixedClass[];
  makeups: UpcomingMakeup[];
};

type MakeupOption = {
  classSlotId: string;
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
  capacity: number;
  availableSpots: number;
  creditId: string;
  creditExpiresAt: Date;
};

type MakeupFlow = {
  options: MakeupOption[];
  emptyReason: string | null;
};

type CalendarEntry = {
  key: string;
  bookingId: string | null;
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
  bookingType: "FIXED" | "MAKEUP" | "EXPERIMENTAL" | "SINGLE";
  typeLabel: string;
  status: "AGENDADA" | "PRESENCA" | "CANCELADA" | "FALTA";
  statusLabel: string;
};

type StudentCalendar = {
  upcoming: CalendarEntry[];
  history: CalendarEntry[];
};

type StudentCredit = {
  // campos atuais +
  usedOccurrence: null | {
    date: string;
    startTime: string;
    endTime: string;
    classTypeName: string;
  };
};

type StudentCreditsView = {
  count: number;
  expiryHint: string | null;
  canBook: boolean;
  credits: StudentCredit[];
};
```

**Relationships**: `students.user_id` aponta para `users.id` e é único quando não nulo; `users.role = ALUNO` só acessa a área quando existe `students.user_id` correspondente. Créditos, reservas e vínculos continuam pertencendo a `students.id`; a conta de acesso nunca é usada como identidade de dados.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| --- | --- | --- |
| Credencial inválida em `/login` | `verifyCredentials` devolve `ok: false` sem distinguir campo ou papel; action devolve a mesma mensagem | "E-mail ou senha inválidos" |
| Liberar acesso de aluno que já tem conta ou e-mail ocupado | Transação com lock do aluno e verificação de `users.email`; rollback completo; violação de unicidade vira recusa | Erro claro no cartão de acesso ou no formulário de aluno |
| Gerar nova senha sem conta | Serviço recusa antes de gerar/gravar | Erro claro; nenhuma senha exibida |
| Action administrativa sem sessão `ADMIN` | `requireAdminSession()` redireciona ao login; nenhuma escrita | Redirecionamento sem alteração |
| Nova senha fraca, igual à temporária ou confirmação diferente | `validateNewPassword` + `verifyPassword` contra o hash atual; action devolve `{ error }` e mantém flag/claim | Mensagem no campo; aluno continua em `/nova-senha` |
| Sessão `ALUNO` sem vínculo | Layout mostra "Acesso indisponível"; actions recusam | Sem dados do aluno; botão "Sair" |
| Sessão com troca pendente em rota da área | Layout/página redirecionam para `/nova-senha`; actions recusam | Volta para a criação da senha |
| Aviso em aula iniciada, cancelada, bloqueada, sem vínculo fixo ou já avisada | `notifyFixedAbsence` valida estado/início; `registerNonAttendance` revalida vínculo/duplicidade/elegibilidade; falha não grava booking nem crédito | Mensagem clara; botão continua disponível se nada foi registrado |
| Corrida de dois avisos da mesma ocorrência | Lock da linha de `class_sessions` na transação antes de ler o aviso; segundo espera e vê o registro | Um aviso, um crédito no máximo |
| Reposição sem crédito válido, semana cheia, aula ativa no dia, sem vaga, cancelada/bloqueada ou iniciada | Validações no domínio/serviço antes de `createBooking` ou dentro da transação; erro sem escrita | Mensagem com o motivo; crédito e vaga intactos |
| Crédito/classe forjados no navegador | Action ignora `studentId` do cliente; valida UUID, dono do crédito, status, vencimento pelo início e vaga; serviço reserva o crédito válido mais antigo | Recusa sem efeito |
| Duas reposições simultâneas do mesmo aluno ou pela última vaga | Lock de `students` na transação de `bookMakeupByStudent` e lock da ocorrência em `createBooking` | No máximo uma confirmada; a outra recebe motivo |
| Cancelamento de reserva de outro aluno, tipo diferente de `MAKEUP`, inativa ou iniciada | `registerBookingNonAttendance` com guardas opcionais sob locks de ocorrência/reserva; `cancelMakeupByStudent` passa dono/tipo | Recusa sem alterar reserva, vaga ou crédito |
| Duplo cancelamento concorrente | Lock de ocorrência e reserva; segundo vê status diferente de `ATIVA` | Um único efeito |
| Falha ao carregar leitura da Home/calendário/créditos | Páginas tratam erro com estado de falha e tentativa novamente (padrão do painel), sem vazar erro do banco | Mensagem amigável com ação de tentar de novo |
| E-mail do aluno já usado por outro acesso | `updateStudent` verifica `users.email` e reverte tudo em caso de conflito | Erro no campo e-mail; login antigo continua funcionando |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| `verifyCredentials` filtra apenas `ADMIN` | `src/modules/auth/services/credentials.ts:33` | `ALUNO` não consegue entrar; teste AUTH-09 atual espera recusa | Remover filtro e atualizar o teste para o novo contrato ALU-17/18/20 |
| `users` sem flag de troca e `students.user_id` sem unicidade | `src/db/schema/users.ts:8`, `src/db/schema/students.ts:48` | Senha temporária não força troca; duas contas poderiam apontar para o mesmo aluno | Duas migrations pequenas com default e índice único; testes de schema |
| `registerNonAttendance` aceita início exato, não recusa `BLOQUEADA` e checa duplicidade sem lock de ocorrência | `src/modules/credits/services/cancellations.ts:80`, `:101`, `:147` | Aviso do aluno após início ou em feriado; corrida pode gerar erro de unicidade em vez de recusa limpa | Wrapper do aluno exige `AGENDADA` e `hours > 0`; serviço ganha lock da linha de `class_sessions` antes da leitura do aviso |
| `registerBookingNonAttendance` não valida dono nem exige `MAKEUP` | `src/modules/credits/services/booking-cancellations.ts:102` | Aluno poderia cancelar reserva de outro aluno ou `EXPERIMENTAL`/`SINGLE` por ID forjado | Guardas opcionais `expectedStudentId`/`expectedBookingType` sob os locks já existentes; admin continua sem novas restrições |
| `bookMakeupByStudent` não aplica AD-011 nem rejeita aula já iniciada | `src/modules/credits/services/makeups.ts:52` | Aluno agenda duas aulas no mesmo dia ou aula já começada | Checagens na transação após lock do aluno, antes de `createBooking`; admin (`bookMakeupByAdmin`) intacto |
| `listStudentCredits` não devolve data/hora do uso | `src/modules/credits/services/credits.ts:348` | "Meus créditos" não consegue mostrar onde o crédito foi usado (ALU-91) | Selecionar `sessionDate`, `startTime`, `endTime` e modalidade pelo `usedBookingId` e expor `usedOccurrence` |
| Testes existentes de reposição agendam duas no mesmo dia | `src/modules/credits/services/__tests__/makeups.int.test.ts:84` | Falham com a regra nova de uma aula por dia | Ajustar cenários de limite semanal para dias diferentes da mesma semana e adicionar testes dedicados de AD-011/administrador |
| Varredura de copy proíbe "sessão", "slot", "booking", "Enviar", "OK" e atalhos `N/8` em todo `src` | `src/app/__tests__/brand-copy.test.ts:116` | Texto novo pode quebrar teste de marca | Vocabulário do aluno em domínio próprio, com "N vagas livres de 8" e sem termos proibidos; teste de copy das telas novas |
| Login atual tem "Área da professora." e não contém "você" | `src/app/login/page.tsx:30` | Falha ALU-19 e o contrato de copy pública no Linux | Copy neutra com "você", sem o feminino de aluno e sem "Área da professora" |
| Sessão `ALUNO` órfã poderia redirecionar em laço com `/login` | `src/app/login/page.tsx:13`, `src/modules/student-area/services/session.ts` | Loop `/login` ↔ `/aluno` se login mandasse órfão para `/aluno` e layout para `/login` | Destino de login do aluno é `/aluno`; o layout mostra "Acesso indisponível" sem redirecionar o órfão; `/login` só manda para `/nova-senha` quando a pendência é real |
| Leituras podem materializar muitas ocorrências | `src/modules/bookings/services/composition.ts:240` | Home/calendário lentos com muitos vínculos | Home consulta só a próxima ocorrência ativa de cada vínculo em janela de até 8 semanas; calendário materializa apenas os próximos 60 dias e limita o histórico gerado a 20 ocorrências por vínculo, com corte global de 20 |
| `registerNonAttendance` retorna mensagens sem acento e com "aluna" | `src/modules/credits/services/cancellations.ts:137` | Exposição de voz fora do padrão e termo não neutro | Wrapper do aluno traduz erros para mensagens próprias; copy existente do admin fica para a varredura separada (AD-053/AD-054) |
| Páginas de leitura não podem vazar dados de outro aluno | `src/modules/student-area/services/*` | ID forjado em URL ou input | Nenhuma rota recebe `studentId`; todas derivam o ID do ator da sessão; actions ignoram identificadores de aluno enviados pelo cliente |

---

## Tech Decisions (only non-obvious ones)

| Decision | Choice | Rationale |
| --- | --- | --- |
| Persistência da troca de senha | `users.must_change_password` + claim opcional no cookie assinado | O cookie stateless não revoga sessões (default do spec); o claim força a troca no login com senha temporária, e sessões antigas continuam válidas até 7 dias |
| Sessão após troca de senha | Action renova o cookie sem claim e redireciona `/aluno` | Garante que a pendência termina na mesma transação lógica da troca |
| Identidade do aluno | `StudentActor` derivado de `users.id` da sessão + `students.user_id` | Atende AD-005/ALU-25 sem aceitar `studentId` do navegador |
| Validação do crédito na reposição | Action aceita `creditId`, valida dono/status/validade pelo início da ocorrência e o serviço reserva o crédito válido que vence primeiro | Atende ALU-59 e ALU-67 ao mesmo tempo; o navegador não escolhe crédito de outro aluno nem crédito inválido |
| Limite de uma aula por dia | Checagem `hasActiveClassOnDate` dentro de `bookMakeupByStudent`, após lock do aluno | Conta vínculo fixo ativo cobrindo a data e reserva `ATIVA` de qualquer tipo, ignorando ocorrência cancelada/bloqueada e aula `CANCELADA`/`FALTA`; admin segue livre |
| Cancelamento de reposição pelo aluno | `cancelMakeupByStudent` delega a `registerBookingNonAttendance` com guardas opcionais de dono e tipo | Reutiliza locks, transação, 24h, devolução/cancelamento do crédito e auditoria já verificados |
| Ordenação e classificação no calendário | Próximas ordenadas por data/hora ascendente; histórico por data/hora descendente; aula entra no histórico quando `endInstant <= now` | Evita marcar "Presença" durante a aula em andamento e mantém os quatro rótulos aprovados |
| Janela do calendário | Próximas ocorrências fixas nos próximos 60 dias; histórico fixo gerado para trás até 20 ocorrências por vínculo, limitado às 20 mais recentes no total | Evita renderizar anos de aulas e atende ALU-85; ocorrências passadas sem sessão materializada contam como presença |
| Crédito perto de vencer | Dias de calendário no fuso do estúdio: 0 → "Vence hoje"; 1..7 → "Vence em N dias"; > 7 → "O mais antigo vence em <dia> <mês>" | Segue a captura e a voz do guia, sem depender de diferença de 24h |
| Reposição no dia do vencimento | Elegível quando o início da aula é `<= expiresAt` (`isCreditValidForOccurrence`) | O crédito vale até 23:59:59.999 do dia de vencimento (AD-047) e a aula precisa começar até lá |
| Home sem bloco de próxima aula | A primeira aula em ordem cronológica das listas do guia representa a próxima aula | Decisão registrada no spec (default `n`) e na captura |
| Saudação | "Oi," + nome cadastrado do aluno | Mantém a composição da captura sem inventar apelido ou primeiro nome |
| Tratamento de erro nas telas | Páginas de leitura capturam falha e mostram estado de erro com "Tentar de novo"; actions devolvem `ok: false` com motivo | Segue o padrão já verificado em `/grade` e não expõe erro do banco |

> **Project-level decisions:** nenhuma nova convenção de projeto além das já registradas em AD-053/AD-054; decisões locais ficam nesta tabela.
