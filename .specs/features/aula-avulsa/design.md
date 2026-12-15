# Aula Avulsa Design

**Spec**: `.specs/features/aula-avulsa/spec.md`
**Status**: Approved

---

## Architecture Overview

A avulsa é uma reserva comum com três atributos independentes, exatamente como a
spec fechou: a pessoa (`AVULSO` no cadastro), o canal de acesso (`STUDIO`,
`WELLHUB`, `TOTALPASS`) e a política de ausência (resolvida por tipo + canal +
antecedência). Nada disso vira um subtipo de reserva por parceiro.

O caminho de escrita continua sendo o de reserva: ação do admin → `createBooking`
→ trava da ocorrência → composição → insert. A unique de reserva ativa por aluna
e ocorrência continua valendo, então não existe reserva duplicada entre fixa,
reposição, experimental e avulsa.

```mermaid
flowchart TD
    A[Admin escolhe Avulsa no formulário] --> B[Canal STUDIO / WELLHUB / TOTALPASS]
    B --> C[createBookingAction]
    C --> D[createBooking: trava ocorrência + valida aluna ATIVO/AVULSO + canal]
    D --> E[(bookings: booking_type SINGLE + access_channel)]
    E --> F[Composição: singleCount ocupa vaga]
    F --> G[Grade: participante avulsa + patinho]
    G --> H{Aviso de falta}
    H -->|>= 24h| I[CANCELADA, sem crédito, vaga liberada]
    H -->|< 24h| J[FALTA, sem crédito, vaga liberada]
```

O caminho de leitura também é o existente: `listOccurrences` monta a ocorrência,
`occurrenceParticipants` rotula o participante, `calculateOccurrenceComposition`
conta a ocupação e `buildAttendanceOptions` alimenta o select de aviso. A avulsa
entra nesses pontos como mais um `kind`, não como um fluxo paralelo.

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| Reserva com trava e unique ativa | `src/modules/bookings/services/bookings.ts` | Estender `BookingInput` com `accessChannel`; o restante da transação e dos guards é reutilizado |
| Composição pura | `src/modules/bookings/domain/composition.ts` | Adicionar `singleCount` à soma; nenhuma fórmula nova |
| Leitura da ocorrência | `src/modules/bookings/services/occurrences.ts` | Trazer `accessChannel` no select e repassar aos participantes/avisos |
| Participantes e avisos | `src/modules/bookings/services/participants.ts` | Novo `kind: "avulsa"` e canal no participante/aviso |
| Aviso de falta de reserva | `src/modules/credits/services/booking-cancellations.ts` | Aceitar `SINGLE`, devolver `credit: null` e `creditEffect: "NONE"` |
| Aviso de falta de fixa | `src/modules/credits/services/cancellations.ts` | Trocar o `if` de 24h pela política única, preservando os efeitos |
| Opções do select de aviso | `src/modules/credits/domain/attendance-options.ts` | Incluir o participante avulsa com o canal no rótulo |
| Formulário de reserva | `src/app/(admin)/grade/booking-form.tsx` | Novo tipo “Avulsa” + select de canal condicional |
| Formulário de aluna | `src/app/(admin)/alunos/student-forms.tsx` | Novo status “Avulsa” + campos condicionais |
| Patinhos | `src/modules/ui/components/vacancy-ducks.tsx` | `single` reutiliza o estado pessego sólido (“sua vaga”) |
| Cancelamento pelo estúdio | `src/modules/credits/services/cancellations.ts` | Já cancela toda reserva ativa e só devolve crédito por `usedBookingId`; `SINGLE` não tem crédito |

### Integration Points

| System | Integration Method |
| --- | --- |
| Postgres/Drizzle | `student_status` ganha `AVULSO`; `booking_type` ganha `SINGLE`; novo enum `access_channel`; `students.birth_date` nullable; check de canal por tipo em `bookings` |
| Grade admin | `OccurrenceRow` → `GradeOccurrence` ganha `singleCount`; participante/aviso ganham canal |
| Server actions | `createBookingAction` e as ações de aviso existentes continuam sendo a única porta; a autorização `requireAdminSession` não muda |
| Cadastro | `validateStudent`, `createStudent`, `updateStudent`, `setStudentStatus` e `listBookableStudents` passam a conhecer `AVULSO` |

---

## Components

### Access channel domain

- **Purpose**: Dar tipo, rótulo e guarda de canal sem espalhar strings.
- **Location**: `src/modules/bookings/domain/access-channel.ts`
- **Interfaces**:
  - `type AccessChannel = "STUDIO" | "WELLHUB" | "TOTALPASS"` — derivado do enum do schema.
  - `ACCESS_CHANNEL_LABELS: Record<AccessChannel, string>` — “Estúdio”, “Wellhub”, “TotalPass”.
  - `isAccessChannel(value: unknown): value is AccessChannel` — usado pelo serviço.
- **Dependencies**: `src/db/schema/sessions.ts`.
- **Reuses**: padrão de enums e labels já usado em `studentStatusEnum`.

### Absence policy

- **Purpose**: Uma única regra pura para status e efeito de crédito por tipo, canal e antecedência.
- **Location**: `src/modules/credits/domain/absence-policy.ts`
- **Interfaces**:
  - `type CreditConsequence = "GENERATE" | "RETURN" | "CANCEL" | "NONE"`
  - `type AbsenceOutcome = { status: "CANCELADA" | "FALTA"; credit: CreditConsequence }`
  - `resolveAbsence({ bookingType, accessChannel, noticeHours }): AbsenceOutcome`
- **Dependencies**: `BookingType`, `AccessChannel`, `MIN_CREDIT_NOTICE_HOURS`.
- **Reuses**: `isEligibleForCredit` de `credit-rules.ts` para o corte de 24h.
- **Regra**:
  - `FIXED`: `>= 24h` → `CANCELADA` + `GENERATE`; abaixo → `FALTA` + `NONE`.
  - `MAKEUP`: `>= 24h` → `CANCELADA` + `RETURN`; abaixo → `FALTA` + `CANCEL`.
  - `EXPERIMENTAL`: sempre `CANCELADA` + `GENERATE` (AD-050).
  - `SINGLE`: nos canais atuais, `>= 24h` → `CANCELADA` + `NONE`; abaixo → `FALTA` + `NONE`.
- **Extensão**: um canal futuro com crédito entra como nova linha no mapa de `SINGLE`, sem mudar os serviços.

### Booking service

- **Purpose**: Persistir a reserva avulsa com canal e recusar combinações inválidas.
- **Location**: `src/modules/bookings/services/bookings.ts`
- **Interfaces**:
  - `BookingInput` ganha `accessChannel?: AccessChannel | null`.
  - `createBooking` valida: `SINGLE` exige canal; outros tipos proíbem canal; `SINGLE` só aceita aluna `ATIVO` ou `AVULSO`; `SINGLE` não usa crédito.
- **Dependencies**: `students` (status), `bookings` (canal), `access-channel.ts`.
- **Reuses**: trava `FOR UPDATE`, composição, unique de reserva ativa e guards de ocorrência já existentes.

### Student registration

- **Purpose**: Criar e manter a aluna `AVULSO` com cadastro simplificado, sem plano.
- **Location**: `src/modules/students/domain/validators.ts`, `src/modules/students/services/students.ts`
- **Interfaces**:
  - `StudentData.birthDate: string | null`; `AVULSO` aceita vazio, demais status exigem data válida.
  - `AVULSO` recusa `planId`; `ATIVO` continua exigindo plano e nascimento.
  - `setStudentStatus` recusa `ATIVO` sem plano/nascimento e recusa `AVULSO` com plano ou fixa ativa.
  - `listBookableStudents` inclui `ATIVO` e `AVULSO`; `listActiveStudents` (fixas) continua só `ATIVO`.
- **Dependencies**: schema de `students`, validadores existentes.
- **Reuses**: normalização de e-mail, checagem de duplicidade e transações atuais.

### Grade read model and UI

- **Purpose**: Mostrar a avulsa na grade, no resumo, nos patinhos e no aviso.
- **Location**: `src/modules/bookings/services/participants.ts`, `occurrences.ts`, `src/app/(admin)/grade/*`
- **Interfaces**:
  - `OccurrenceParticipant.kind` ganha `"avulsa"`; participante e aviso ganham `accessChannel`.
  - `OccurrenceNotice.bookingType` ganha `SINGLE`.
  - `Composition` e `GradeOccurrence` ganham `singleCount`.
  - `VacancyDucks` ganha `single?: number`, pintado com o estado pessego sólido já existente.
  - `AttendanceOption.kind` ganha `"avulsa"`; rótulo inclui o canal.
- **Dependencies**: read model, composição.
- **Reuses**: `VacancyDucks`, chips e `AttendanceActions` existentes.

---

## Data Models

### `students` (alteração)

```typescript
// student_status: EXPERIMENTAL | AGUARDANDO_MATRICULA | ATIVO | AVULSO | INATIVO
birthDate: date("birth_date") // nullable; AVULSO pode não informar
planId: uuid("plan_id")       // AVULSO sempre null (regra de serviço)
```

### `bookings` (alteração)

```typescript
// booking_type: FIXED | MAKEUP | EXPERIMENTAL | SINGLE
// access_channel: STUDIO | WELLHUB | TOTALPASS
accessChannel: accessChannelEnum("access_channel") // nullable
// CHECK: (booking_type = 'SINGLE') = (access_channel IS NOT NULL)
```

### `AbsenceOutcome` (novo, domínio puro)

```typescript
type CreditConsequence = "GENERATE" | "RETURN" | "CANCEL" | "NONE";

type AbsenceOutcome = {
  status: "CANCELADA" | "FALTA";
  credit: CreditConsequence;
};
```

**Relationships**: uma `SINGLE` pertence a uma aluna `ATIVO` ou `AVULSO` e a uma
ocorrência; não tem `booking_credit_uses`; ao ser cancelada pelo aviso ou pelo
estúdio, libera a vaga e não movimenta crédito.

### `BookingNonAttendanceResult` (alteração)

```typescript
type BookingCreditEffect = "RETURNED" | "CANCELLED" | "GRANTED" | "NONE";
// value.credit passa a ser Credit | null
```

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| --- | --- | --- |
| `SINGLE` sem canal ou canal inválido | `createBooking` recusa com `field: "accessChannel"` | Formulário mostra “Escolha o canal da avulsa.” |
| Canal enviado em tipo que não é `SINGLE` | `createBooking` recusa com `field: "accessChannel"` | Nenhuma reserva é criada |
| Aluna `EXPERIMENTAL`/`AGUARDANDO`/`INATIVO` em `SINGLE` | `createBooking` recusa com `field: "studentId"` | Formulário mostra que a aluna não é elegível |
| `AVULSO` com plano ou fixa ativa | Validador/serviço recusa com `field: "planId"`/`"status"` | Cadastro não é salvo |
| `ATIVO` sem nascimento ou plano | `validateStudent`/`setStudentStatus` recusam | Cadastro não é salvo |
| Aviso de avulsa sem 24h | `FALTA`, `creditEffect: "NONE"` | “Falta registrada, sem crédito.” |
| Aviso de avulsa com 24h+ | `CANCELADA`, `creditEffect: "NONE"` | “Cancelamento registrado, sem crédito.” |
| Desfazer aviso com vaga ocupada/início chegado | Serviço recusa sem mudanças | “Não é possível desfazer…” |
| Duas ações concorrentes | Trava da ocorrência + unique ativa serializam | Uma ação vence, a outra vê o estado atualizado |
| Ação sem sessão ADMIN | `requireAdminSession` recusa antes do serviço | Erro de autorização, sem escrita |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| `birthDate` é consumido como `string` no formulário e no perfil | `src/app/(admin)/alunos/student-forms.tsx:50`, `src/app/(admin)/alunos/[id]/page.tsx:117` | Quebra de tipo e data “null” na tela | Mapear `?? ""` no formulário e “Não informado” no perfil; teste de markup |
| Botão de status trata `AVULSO` como `ATIVO` | `src/app/(admin)/alunos/student-forms.tsx:299` | Oferece “Ativar” sem plano/nascimento | Esconder o botão para `AVULSO`; promoção só pelo formulário de edição |
| Duas ordenações de status (SQL e domínio) | `src/modules/students/services/students.ts`, `src/modules/students/domain/list.ts:27` | Lista fora da ordem esperada | Adicionar `AVULSO` nos dois e testar a ordem |
| `else` da composição conta qualquer tipo novo como experimental | `src/modules/bookings/domain/composition.ts`, `src/modules/bookings/services/composition.ts` | Avulsa inflaria o contador de experimentais | Branch explícito para `SINGLE` + teste de contadores |
| `else` dos participantes rotula qualquer tipo novo como fixa | `src/modules/bookings/services/participants.ts` | Avulsa apareceria como fixa | Branch explícito `SINGLE` + teste de `kind` |
| `BookingNonAttendanceResult` assume crédito sempre presente | `src/modules/credits/services/booking-cancellations.ts` | `SINGLE` não consegue devolver `credit: null` | `Credit | null` + `creditEffect: "NONE"`; UI já trata ausência |
| `createBooking` não consulta o status da aluna | `src/modules/bookings/services/bookings.ts` | `SINGLE` para experimental/inativa passaria | Select de status dentro da transação + erro `studentId` |
| Enum novo e `DROP NOT NULL` em migration | `drizzle/` | Ordem/transação do Postgres pode falhar | Gerar com `drizzle-kit generate`, revisar SQL, sem backfill; Testcontainers aplica tudo |
| `VacancyDucks` tem 5 estados e branches de overflow | `src/modules/ui/components/vacancy-ducks.tsx:17` | Contagem de livres errada com avulsa | `single` reutiliza “eu”; testar contagem e overflow |
| Select de aviso filtra só reposição/experimental | `src/modules/credits/domain/attendance-options.ts:39` | Avulsa não aparece para aviso | Incluir `avulsa` no filtro + teste |
| Canal não chega ao aviso/grade | `src/modules/bookings/services/occurrences.ts` | Rótulo sem Wellhub/TotalPass | `accessChannel` no select e no tipo de participante/aviso |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Como modelar o canal | Enum `access_channel` nullable em `bookings` | Uma reserva tem um canal; é atributo, não entidade. Evita join e tabela de lookup para 3 valores. Novo canal = migration de enum. |
| Alternativa descartada | Tabela `access_channels` + FK | Flexível, mas adiciona join e complexidade sem necessidade; a política ainda precisaria conhecer o canal. |
| Alternativa descartada | Texto livre + check | Perde type safety e permite canal inválido. |
| Onde a política de ausência roda | Domínio puro, chamado pelos dois serviços de aviso | Uma regra, testável sem banco; os serviços mantêm os efeitos (crédito, auditoria, vaga). |
| Como a avulsa ocupa vaga | `singleCount` na composição | Reutiliza a fórmula existente (`fixed + makeup + experimental + single`); sem cálculo paralelo. |
| Visual da avulsa | Estado pessego sólido já existente (“sua vaga”) | A administração nunca renderiza a vaga da própria aluna; não cria um sexto desenho. |
| Elegibilidade da `SINGLE` | `ATIVO` ou `AVULSO` | É a regra da spec; `EXPERIMENTAL` continua no fluxo experimental. |
| Promoção avulsa → completa | Formulário de edição (nascimento + plano) | Sem fluxo dedicado; a validação de `ATIVO` já é a mesma. |
| Enforcement do canal | Check no banco + validação no serviço | O serviço dá a mensagem; o banco impede escrita direta inválida. |
