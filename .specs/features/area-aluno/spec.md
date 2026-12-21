# Área do Aluno Specification

**Approved**: 2026-12-21 - user: "aprovado"

## Problem Statement

O aluno ainda não tem porta de entrada na plataforma: o `/login` só aceita ADMIN e não existe rota `(aluno)`. Tudo que envolve a rotina do aluno — avisar falta, ver créditos, consultar o calendário e agendar ou cancelar reposição — depende da professora, mesmo com os serviços de domínio de aviso, créditos e reposição já implementados e testados no lado administrativo.

Este primeiro recorte entrega o acesso do aluno, a Home na composição do guia de marca, Meu calendário, Meus créditos, Meu perfil somente leitura, o aviso de não comparecimento na aula fixa e o agendamento e cancelamento de reposição pelo próprio aluno, com isolamento total de dados por sessão. A copy nova usa "aluno" como termo neutro, nunca "aluna" (AD-053).

## Goals

- [ ] O admin libera e recupera o acesso do aluno pelo detalhe do aluno, com senha temporária exibida uma única vez e troca obrigatória no primeiro login.
- [ ] O aluno entra pelo `/login` único, com redirecionamento por papel, e só acessa os próprios dados, com todas as ações derivando a identidade da sessão.
- [ ] A Home segue a composição das capturas do guia, com créditos, aulas fixas, "Avisar que não vou" e reposições marcadas.
- [ ] O aluno avisa falta em aula fixa com confirmação e as duas consequências de 24 horas do guia.
- [ ] O aluno consulta Meu calendário, Meus créditos e Meu perfil somente leitura.
- [ ] O aluno agenda reposição somente com crédito válido, vaga, dentro do limite semanal de 2 e de uma aula por dia no autoatendimento (AD-011), e cancela reposição com a regra de 24 horas.
- [ ] Os fluxos administrativos e as regras já verificadas de aviso, crédito e reserva permanecem inalterados.

## Out of Scope

| Feature | Reason |
| --- | --- |
| "Alterar meu horário fixo" (PRD 5.2) | Decisão do usuário: fica para feature posterior; a troca transacional de horário fixo pelo aluno é escopo próprio (AD-054) |
| Pato Yoga Club (PRD 11) | FASE 4 do PRD; comunidade fica para depois (AD-054) |
| "Avisos do estúdio" na Home (PRD 9.1) | Decisão do usuário: não há tabela nem origem de conteúdo; cortado deste recorte (AD-054) |
| Retirada do aviso de falta pelo aluno | Decisão do usuário: o aviso do aluno é definitivo; somente o admin retira (AD-048, AD-054) |
| Edição de dados pessoais no Meu perfil (PRD 9.2) | Decisão do usuário: Meu perfil somente leitura nesta entrega (AD-054) |
| Limitar login por status do aluno | Decisão do usuário: qualquer aluno com conta liberada entra, inclusive `EXPERIMENTAL`, `AVULSO` e `INATIVO`; o admin controla pelo acesso (AD-054) |
| Varredura de "aluna" para "aluno" na copy existente (admin, site, login, testes) | Decisão do usuário: feature separada (AD-053, AD-054) |
| Cancelamento de reserva `FIXED`, `EXPERIMENTAL` ou `SINGLE` pelo aluno | O PRD 6.1 trata do aviso da aula fixa e o PRD 6.5 do cancelamento de reposição; os demais tipos seguem com o admin |
| Revogar ou apagar conta de acesso do aluno | Não pedido nesta entrega; o admin libera e gera nova senha, mas não há ação de revogação |
| Notificação automática por e-mail ou WhatsApp | A credencial é repassada manualmente pelo admin; não há integração de mensageria (AD-006) |
| Integração, cobrança ou conciliação Wellhub/TotalPass | Fora do escopo da área do aluno (AD-052) |
| Recuperação de senha pelo próprio aluno (e-mail) | Sem integração de e-mail no v1 (AD-006); o admin gera nova senha temporária |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Termo neutro | Toda copy nova diz "aluno", nunca "aluna" | Instrução do usuário; AD-053 | y |
| Varredura da copy existente | Feature separada de limpeza | Escolha do usuário ("Varredura em feature separada") | y - AD-054 |
| Login único | `/login` aceita ADMIN e ALUNO, com copy neutra, e redireciona por papel | Escolha do usuário ("Login único em /login") | y - AD-054 |
| Criação e recuperação de acesso | Admin libera no detalhe do aluno com senha temporária mostrada uma vez; aluno cria a própria senha no 1º login; admin gera nova senha temporária | Escolha do usuário ("Admin libera + senha temporária") e AD-006 | y - AD-054 |
| Status não limita o login | Qualquer aluno com conta liberada entra, inclusive `EXPERIMENTAL`, `AVULSO` e `INATIVO` | Palavras do usuário: "nao devemos limitar o acesso por status de aluno, podem ter momentos onde experimental precisa do acesso" | y - AD-054 |
| Conversão de experimental | A conversão não cria conta; somente ação explícita do admin libera acesso | Palavras do usuário: "o admin deve poder liberar o acesso independente da conversão, mas essa ação sempre parte do admin" | y - AD-054 |
| Meu perfil | Somente leitura | Escolha do usuário ("Somente leitura") | y - AD-054 |
| Limite de uma aula por dia no autoatendimento | Conta contra qualquer aula ativa no dia: aula fixa ativa ou reserva `ATIVA` de qualquer tipo; o admin continua podendo marcar a segunda | Escolha do usuário ("Qualquer aula ativa no dia") e AD-011 | y - AD-054 |
| Cortes do recorte | Fora: alterar horário fixo, Pato Yoga Club, avisos do estúdio na Home e retirada de aviso pelo aluno | Escolha do usuário ("Sim, todos fora") | y - AD-054 |
| Home segue o guia | Composição de `guide-home-aluno.png` e `guide-home-aviso.png`; regras do PRD valem sobre a parte interativa | Guia é referência de composição e declara que as regras vêm da especificação do produto; AD-041, AD-042 e AD-054 | y - AD-054 |
| Home ganha navegação | Casca com Home, Meu calendário, Meus créditos, Meu perfil e "Sair" | O guia desenha uma única tela sem navegação; o recorte aprovado tem quatro telas | y - AD-054 |
| Representação de "próxima aula" na Home | É o primeiro item em ordem cronológica das listas do guia ("Suas aulas fixas" e "Reposições marcadas"); não há bloco separado | A captura não desenha bloco de próxima aula e o guia lista as aulas futuras com tempo relativo | n |
| Crédito perto de vencer | Sinalizado como "Vence em N dias" (1 a 7 dias) ou "Vence hoje"; acima de 7 dias, "O mais antigo vence em <dia> <mês>" | Tabela de voz do guia ("Crédito perto de vencer: Vence em 3 dias") e captura ("O mais antigo vence em 18 dez") | n |
| Regra da nova senha | Mínimo de 8 caracteres, diferente da senha temporária e igual à confirmação | Default de segurança razoável; o PRD não fixa o mínimo | n |
| Validade da senha temporária | Sem expiração automática; deixa de funcionar quando o aluno cria a própria senha ou o admin gera outra | Credencial entregue manualmente por WhatsApp, sem integração de e-mail (AD-006) | n |
| Sessões após nova senha temporária | Sessões já abertas continuam válidas até o cookie de 7 dias expirar; a troca de senha não revoga sessões | Sessão stateless em cookie assinado (AD-001/AUTH-01); revogação não está no escopo | n |
| Editar e-mail do aluno com acesso | Atualiza também o e-mail de login, recusando se já pertencer a outro usuário | O login é o e-mail do aluno; evita divergência entre cadastro e conta | n |
| Crédito usado na reposição | O crédito disponível válido para a ocorrência que vence primeiro | Regra simples e previsível; evita o aluno perder crédito mais antigo | n |
| Aula já avisada no limite de uma por dia | Aula `CANCELADA` ou `FALTA` e ocorrência cancelada ou bloqueada não contam como aula ativa no dia | A aula não acontece; o limite é sobre aulas ativas | n |
| Histórico do calendário | Mostra no máximo as 20 aulas passadas mais recentes | Evita renderizar anos de aulas fixas; suficiente para consulta no celular | n |
| Inferência de presença | Aula passada sem aviso de ausência nem cancelamento aparece como presença | Não há registro de check-in no modelo; a ausência de aviso é o que o sistema conhece | n |
| Rótulos de situação no calendário | "Agendada" para reserva ativa futura, "Presença" para aula passada ativa, "Cancelada" e "Falta" para os status registrados | Traduz os status existentes sem jargão interno | n |
| Rate limiting de login e ações | N/A: o app não tem mecanismo de throttle e o PRD não exige; a falha de credencial continua genérica | Fora do escopo deste recorte | n |
| Observabilidade | Aproveita os campos de auditoria existentes (`adminLabel` "aluno" em reservas e transações de crédito) e o registro de `createdAt`/`updatedAt`; sem infraestrutura nova | O modelo já registra responsável e horário das movimentações (AD-016/AD-023) | n |

**Open questions:** none - all resolved or logged above.

### Implicit-requirement dimensions

- **Input validation & bounds:** login exige e-mail e senha preenchidos e e-mail com formato válido (como hoje); nova senha segue a regra da tabela; identificadores de ação precisam ser UUID válidos e são recusados se malformados; a validação de data, turma, ocorrência, crédito e limites fica no servidor (PRD 13.6).
- **Failure / partial-failure states:** toda mutação roda nas transações existentes ou em transação equivalente; qualquer falha (reserva, aviso, cancelamento, crédito, vínculo) não deixa efeito parcial (ALU-03, ALU-51, ALU-66, ALU-67, ALU-78).
- **Idempotency / duplicate handling:** duplo envio de aviso, cancelamento, agendamento, "Liberar acesso" ou "Gerar nova senha" não duplica reserva, crédito, usuário nem vínculo; a segunda geração de senha temporária invalida a anterior (ALU-03, ALU-12, ALU-52, ALU-68, ALU-79).
- **Auth boundaries & rate limits:** login aceita os dois papéis com falha genérica; `/login` é a única porta; toda rota e action da área exige sessão `ALUNO`; toda action de acesso exige sessão `ADMIN`; toda leitura e escrita ignora identificador enviado pelo navegador (ALU-05, ALU-19, ALU-20, ALU-22 a ALU-29, ALU-67); rate limit N/A (tabela acima).
- **Concurrency / ordering:** disputa pela última vaga, dois agendamentos simultâneos do mesmo aluno, avisos e cancelamentos simultâneos da mesma reserva e liberações simultâneas de acesso são resolvidos no servidor com no máximo um efeito válido (ALU-12, ALU-52, ALU-68, ALU-79).
- **Data lifecycle / expiry:** status e vencimento de crédito são calculados na leitura (AD-007; ALU-87 a ALU-89, ALU-94); a troca obrigatória de senha só termina com nova senha válida (ALU-10, ALU-11); a senha temporária não é recuperável depois (ALU-06, ALU-07); o cookie de sessão dura 7 dias (ALU-29).
- **Observability:** avisos e cancelamentos do aluno gravam o responsável "aluno" e as movimentações de crédito mantêm responsável, motivo e horário (ALU-54); sem métricas ou logs novos.
- **External-dependency failure:** N/A porque não há integração externa neste recorte; a senha temporária é entregue manualmente pelo admin via WhatsApp (AD-006).
- **State-transition integrity:** aviso de fixa (`ATIVA` → `CANCELADA` ou `FALTA`), reserva de reposição (`crédito DISPONIVEL` → `RESERVADO`), cancelamento de reposição (`CANCELADA` com crédito devolvido ou `FALTA` com crédito `CANCELADO`), troca de senha pendente → concluída e bloqueios de login/rotas são todos guardados no servidor (ALU-09 a ALU-11, ALU-43 a ALU-52, ALU-58 a ALU-79).

---

## User Stories

### P1: Liberar e recuperar acesso do aluno ⭐ MVP

**User Story**: As the admin, I want to release and reset a student's access from the student's detail page so that the student can log in with a temporary password I hand over by WhatsApp and then set their own password.

**Why P1**: Without an access account no student can enter the area; the account lifecycle is the entry point of the whole feature (AD-006).

**Acceptance Criteria** (each line is one EARS pattern):

1. WHEN the admin clicks "Liberar acesso" on the detail page of a student without an access account THEN the system SHALL create an `ALUNO` user with the student's normalized email and link it to the student. <!-- event-driven, ALU-01 -->
2. WHEN the admin clicks "Liberar acesso" THEN the system SHALL generate a temporary password on the server for that user and show it once to the admin with a success confirmation. <!-- event-driven, ALU-02 -->
3. IF the student already has an access account or the student's email already belongs to another user THEN the system SHALL refuse the release with a clear error, without creating or changing any user or link. <!-- unwanted-behavior, ALU-03 -->
4. WHEN the admin clicks "Gerar nova senha temporária" for a student with access THEN the system SHALL replace the user's password with a new server-generated temporary password, mark the password change as required at the next login and show the new temporary password once. <!-- event-driven, ALU-04 -->
5. IF a release-access or new-temporary-password action is called without an `ADMIN` session THEN the system SHALL refuse without changing user, link or password. <!-- unwanted-behavior, ALU-05 -->
6. The system SHALL persist only the hash of the temporary password, never its plain text. <!-- ubiquitous, ALU-06 -->
7. WHEN the page that showed a temporary password is reloaded or visited again THEN the system SHALL NOT show the temporary password in plain text. <!-- event-driven, ALU-07 -->
8. WHEN the admin opens the student detail page THEN the system SHALL show the access state with the login email and the available action: "Liberar acesso" when there is no account, or "Gerar nova senha temporária" when there is one. <!-- event-driven, ALU-08 -->
9. WHEN a student logs in with a temporary password THEN the system SHALL redirect to the create-new-password screen and block every student area screen until the change is complete. <!-- event-driven, ALU-09 -->
10. WHEN the student submits a new password with at least 8 characters, different from the temporary password and equal to its confirmation THEN the system SHALL store it hashed, clear the required password change and open the student Home. <!-- event-driven, ALU-10 -->
11. IF the new password has fewer than 8 characters, equals the temporary password or differs from the confirmation THEN the system SHALL refuse with a clear error and keep the required password change. <!-- unwanted-behavior, ALU-11 -->
12. The system SHALL keep at most one access account per student and at most one student linked to each `ALUNO` account. <!-- ubiquitous, ALU-12 -->
13. WHEN the admin changes the email of a student who has an access account THEN the system SHALL update the login email to the same new email, refusing the change if that email already belongs to another user. <!-- event-driven, ALU-13 -->
14. The system SHALL NOT create, change or remove fixed enrollments, bookings, credits or the conversion of an experimental when it releases access or generates a new temporary password. <!-- ubiquitous, ALU-14 -->
15. The system SHALL create access accounts only through an explicit admin action, never automatically during experimental conversion or student creation. <!-- ubiquitous, ALU-15 -->

**Independent Test**: On a student detail page, click "Liberar acesso" and see the temporary password once; reload and see it gone. Log in with it, be forced to create a new password, and reach the Home. Generate a new temporary password and confirm the old one stops working. Try a second release and a student email that belongs to the admin; both are refused.

---

### P1: Login único e sessão do aluno ⭐ MVP

**User Story**: As a student, I want to log in through the same login page as the teacher so that I reach my own area and can never see anyone else's data.

**Why P1**: The area needs an entry point and strict isolation; the single login is the user's choice (AD-054) and the existing admin login must keep working (AUTH-01/09).

**Acceptance Criteria**:

1. WHEN a person submits valid `ADMIN` credentials on `/login` THEN the system SHALL create an `ADMIN` session and redirect to `/grade`. <!-- event-driven, ALU-16 -->
2. WHEN a student submits valid credentials on `/login` THEN the system SHALL create an `ALUNO` session and redirect to `/aluno`, or to the create-new-password screen while a password change is required. <!-- event-driven, ALU-17 -->
3. The system SHALL allow login for any student with an access account regardless of the student's status, including `EXPERIMENTAL`, `AVULSO` and `INATIVO`. <!-- ubiquitous, ALU-18 -->
4. The login page SHALL show neutral copy for both roles, without "Área da professora" and without the feminine form of the student noun. <!-- ubiquitous, ALU-19 -->
5. IF the email does not exist or the password is wrong, for any role THEN the system SHALL return the same generic message "E-mail ou senha inválidos" and create no session. <!-- unwanted-behavior, ALU-20 -->
6. WHEN an authenticated student opens `/login` THEN the system SHALL redirect to `/aluno`, or to the create-new-password screen while a password change is required. <!-- event-driven, ALU-21 -->
7. WHEN any student area route is opened without an `ALUNO` session THEN the system SHALL redirect to `/login` without showing student data. <!-- event-driven, ALU-22 -->
8. WHEN an `ADMIN` session opens a student area route THEN the system SHALL redirect to `/grade` without showing student data. <!-- event-driven, ALU-23 -->
9. WHEN the student clicks "Sair" THEN the system SHALL clear the session cookie and redirect to `/login`. <!-- event-driven, ALU-24 -->
10. The system SHALL derive the student identity for every read and write exclusively from the student linked to the session, ignoring any student identifier sent by the browser. <!-- ubiquitous, ALU-25 -->
11. IF an `ALUNO` session has no linked student THEN the system SHALL deny access to student area routes and refuse its actions. <!-- unwanted-behavior, ALU-26 -->
12. IF a student area action is called without an `ALUNO` session THEN the system SHALL refuse without changing any record. <!-- unwanted-behavior, ALU-27 -->
13. The system SHALL keep every admin route and admin action inaccessible to `ALUNO` sessions. <!-- ubiquitous, ALU-28 -->
14. The system SHALL identify student sessions by the role `ALUNO` in the signed session cookie. <!-- ubiquitous, ALU-29 -->

**Independent Test**: Log in as admin and land on `/grade`; log in as a student and land on `/aluno`. Open `/aluno` without a session and get `/login`; as admin, get `/grade`; as a student, open `/grade` and be refused. Try the same booking id from another student's session; nothing changes.

---

### P1: Casca da área do aluno e navegação ⭐ MVP

**User Story**: As a student, I want to move between the area's screens on my phone so that I can reach my calendar, credits and profile from anywhere.

**Why P1**: Four screens need a shared shell; the guide's Home capture has no navigation and the product adds it (AD-054).

**Acceptance Criteria**:

1. WHEN the student is on any student area screen THEN the system SHALL offer navigation to Home, Meu calendário, Meus créditos and Meu perfil, plus the "Sair" action. <!-- event-driven, ALU-30 -->
2. The student area SHALL render without horizontal overflow at 390px and 1440px viewport widths. <!-- ubiquitous, ALU-31 -->
3. WHEN a student area screen is loading data THEN the system SHALL show the text "Respirando fundo…". <!-- event-driven, ALU-32 -->

**Independent Test**: Navigate across the four screens at 390px and 1440px, checking every link works, "Sair" returns to `/login`, nothing overflows horizontally, and the loading text appears while a screen is streaming.

---

### P1: Home do aluno ⭐ MVP

**User Story**: As a student, I want to open my area and see my credits, fixed classes and marked makeups at a glance so that I know what is coming and can act from one screen.

**Why P1**: The Home is the face of the student area and the binding composition of the brand guide.

**Acceptance Criteria**:

1. WHEN the student opens the Home `/aluno` THEN the system SHALL show the composition of `guide-home-aluno.png` with "Oi," and the student's name, the "créditos de reposição" card, the "Suas aulas fixas" section and the "Reposições marcadas" section. <!-- event-driven, ALU-33 -->
2. WHEN the Home is shown with at least one available credit THEN the system SHALL show the number of available credits and the oldest expiry as "O mais antigo vence em <dia> <mês>", or "Vence em <N> dias" for 1 to 7 days left, or "Vence hoje" on the expiry day. <!-- event-driven, ALU-34 -->
3. WHILE the student has at least one available, unexpired credit THEN the Home SHALL show the "Repor" button in the credits card. <!-- state-driven, ALU-35 -->
4. IF the student has no available, unexpired credit THEN the Home SHALL show zero credits, omit the expiry text and hide the "Repor" button. <!-- unwanted-behavior, ALU-36 -->
5. WHEN the Home is shown THEN "Suas aulas fixas" SHALL list the student's upcoming fixed classes in chronological order, each with day and time, modality name, relative time ("daqui a 4 dias", "daqui a 5 horas"), the 8 vacancy ducks with an accessible free-spots label, and the "Avisar que não vou" button when the class accepts a notice. <!-- event-driven, ALU-37 -->
6. WHEN the student has upcoming `ATIVA` makeups THEN "Reposições marcadas" SHALL list them in chronological order with date, time, modality and the "Cancelar reposição" action. <!-- event-driven, ALU-38 -->
7. IF the student has no upcoming `ATIVA` makeup THEN "Reposições marcadas" SHALL show the empty state of `guide-home-aluno.png` with "Nenhuma reposição marcada", "Você tem créditos para usar quando quiser." and the duck. <!-- unwanted-behavior, ALU-39 -->
8. IF the student has no upcoming fixed class THEN "Suas aulas fixas" SHALL show an empty state and no "Avisar que não vou" button. <!-- unwanted-behavior, ALU-40 -->
9. The Home SHALL show every class date and start time in studio time (America/Sao_Paulo). <!-- ubiquitous, ALU-41 -->

**Independent Test**: Open the Home with real data at 390px and compare it with `guide-home-aluno.png`: greeting, credits card, fixed classes with ducks, empty marked makeups. Add credits near and far from expiry and a fixed class and a makeup to see each state; check zero credits hides "Repor".

---

### P1: Aviso de não comparecimento da aula fixa ⭐ MVP

**User Story**: As a student, I want to tell the studio I will not attend a fixed class so that the spot is freed and I receive a credit when I give 24 hours or more.

**Why P1**: It is the main self-service action of the fixed class (PRD 6.1) and reuses the absence policy already verified for the admin.

**Acceptance Criteria**:

1. WHEN the student clicks "Avisar que não vou" on an upcoming fixed class THEN the system SHALL show the confirmation "Você deseja avisar que não poderá comparecer a esta aula?" before registering any change. <!-- event-driven, ALU-42 -->
2. WHEN the student confirms the notice with 24 hours or more before the class start THEN the system SHALL set the student's `FIXED` booking for that occurrence to `CANCELADA` and free the spot. <!-- event-driven, ALU-43 -->
3. WHEN the student confirms the notice with 24 hours or more before the class start THEN the system SHALL generate exactly one credit of source `CANCELAMENTO_AULA_FIXA` for the student, expiring at 23:59:59.999 of the 30th day after the class date in America/Sao_Paulo (AD-047). <!-- event-driven, ALU-44 -->
4. WHEN the notice is registered with 24 hours or more THEN the class SHALL show, in place of the button, a disabled "Aviso registrado" and the message "Aviso registrado. Você ganhou 1 crédito de reposição, válido até <data>." with the computed expiry date, in the state of `guide-home-aviso.png`. <!-- event-driven, ALU-45 -->
5. WHEN the student confirms the notice with less than 24 hours, including 23h59 THEN the system SHALL set the student's `FIXED` booking for that occurrence to `FALTA` and free the spot. <!-- event-driven, ALU-46 -->
6. WHEN the student confirms the notice with less than 24 hours THEN the system SHALL generate no credit. <!-- event-driven, ALU-47 -->
7. WHEN the notice is registered with less than 24 hours THEN the class SHALL show, in place of the button, a disabled "Aviso registrado" and the message "Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.", in the state of `guide-home-aviso.png`. <!-- event-driven, ALU-48 -->
8. WHEN the notice occurs exactly 24 hours before the class start THEN the system SHALL treat it as 24 hours or more, registering `CANCELADA` and generating a credit. <!-- event-driven, ALU-49 -->
9. IF the student dismisses the confirmation THEN the system SHALL not change booking, spot or credits. <!-- unwanted-behavior, ALU-50 -->
10. IF the occurrence has already started, is cancelled or blocked, or the student has no active fixed enrollment covering the occurrence, or a notice is already registered for it THEN the system SHALL refuse the notice without changing booking, spot or credits. <!-- unwanted-behavior, ALU-51 -->
11. WHEN two notices are sent at the same time for the same fixed class of the student THEN the system SHALL accept at most one and generate at most one credit. <!-- event-driven, ALU-52 -->
12. The student area SHALL NOT offer withdrawal of the student's notice; withdrawal remains exclusive to the admin (AD-048). <!-- ubiquitous, ALU-53 -->
13. WHEN the student registers the notice THEN the system SHALL record the responsible as "aluno" on the booking and on the credit transactions. <!-- event-driven, ALU-54 -->
14. WHEN the student has already noticed a fixed class THEN the Home SHALL NOT offer the "Avisar que não vou" button for that class again. <!-- event-driven, ALU-55 -->

**Independent Test**: With fixed classes 4 days and 5 hours ahead, click "Avisar que não vou" and confirm. The first becomes `CANCELADA`, frees the spot and generates 1 credit expiring 30 days after the class, showing the message of `guide-home-aviso.png`; the second becomes `FALTA` with no credit and its message. Repeat at exactly 24h and 23h59; check cancellation of the dialog changes nothing.

---

### P1: Agendar reposição ⭐ MVP

**User Story**: As a student, I want to book a makeup with my credit on a class with a free spot so that I can replace a missed class without asking the teacher.

**Why P1**: Booking a makeup is the purpose of the credit (PRD 6.4) and the self-service entry that must enforce the weekly limit and AD-011's one class per day.

**Acceptance Criteria**:

1. WHEN the student clicks "Repor" THEN the system SHALL open the booking flow listing only classes that have a future `AGENDADA` occurrence with a free spot and where the student can book a makeup. <!-- event-driven, ALU-56 -->
2. The booking flow SHALL offer only classes whose start is no later than the expiry of at least one unexpired `DISPONIVEL` credit of the student. <!-- ubiquitous, ALU-57 -->
3. WHEN the student selects an eligible class and confirms THEN the system SHALL create a `MAKEUP` booking for that occurrence and occupy the spot. <!-- event-driven, ALU-58 -->
4. WHEN the student confirms a makeup booking THEN the system SHALL mark as `RESERVADO` and link the available unexpired credit of the student valid for that occurrence that expires first. <!-- event-driven, ALU-59 -->
5. WHEN the booking completes THEN the system SHALL show a confirmation with date, time and modality and show the makeup in "Reposições marcadas" and "Meu calendário". <!-- event-driven, ALU-60 -->
6. WHILE the student already has 2 `ATIVA` `MAKEUP` bookings in the week (Monday to Sunday, studio timezone) of the chosen occurrence THEN self-service SHALL refuse a new makeup in that week, even with an available credit. <!-- state-driven, ALU-61 -->
7. WHEN the student already has 2 `ATIVA` `MAKEUP` bookings in another week THEN self-service SHALL allow a makeup in the chosen week if the other rules allow it. <!-- event-driven, ALU-62 -->
8. WHILE the student has any active class on the chosen date — an active fixed enrollment whose class occurs that day or an `ATIVA` booking of any type — THEN self-service SHALL refuse the makeup on that date (AD-011). <!-- state-driven, ALU-63 -->
9. WHEN the student's class on the chosen date is `CANCELADA` or `FALTA`, or the occurrence is cancelled or blocked THEN that class SHALL NOT count as an active class for the one-class-per-day limit. <!-- event-driven, ALU-64 -->
10. The admin makeup booking path SHALL keep allowing makeups beyond the weekly limit and on a day the student already has another class (AD-011, AD-019). <!-- ubiquitous, ALU-65 -->
11. IF there is no available credit valid for the date, the week is at the 2-makeup limit, the student already has an active class that day, the class is full, the occurrence is cancelled or blocked, or the class has already started THEN the system SHALL refuse the booking with a clear message stating the reason, without creating a booking or changing the credit. <!-- unwanted-behavior, ALU-66 -->
12. IF the credit or class sent by the browser does not belong to the session's student or the credit is not `DISPONIVEL` and valid for the occurrence THEN the action SHALL refuse without changing booking, spot or credits. <!-- unwanted-behavior, ALU-67 -->
13. WHEN two booking requests race for the last spot, or the same student tries to book two makeups on the same day at the same time THEN the system SHALL confirm at most one valid operation, respecting capacity and the limits. <!-- event-driven, ALU-68 -->
14. IF the student has no eligible class to book THEN the booking flow SHALL show an empty state with the reason and no confirmation control. <!-- unwanted-behavior, ALU-69 -->

**Independent Test**: With one valid credit, book a makeup on a day with a free class and see the booking, the spot occupied and the credit `RESERVADO`. Try a second makeup on the same day (refused), a third in the same week on another day (refused at 2 active in the week), and a makeup in the next week (accepted). As admin, book a second makeup on the same day and beyond 2 in a week (accepted).

---

### P1: Cancelar reposição ⭐ MVP

**User Story**: As a student, I want to cancel a booked makeup so that I free the spot and keep my credit when I cancel with 24 hours or more.

**Why P1**: It completes the self-service makeup loop (PRD 6.5) and uses the existing cancellation consequences.

**Acceptance Criteria**:

1. WHEN the student clicks "Cancelar reposição" on an upcoming `ATIVA` makeup THEN the system SHALL ask for confirmation before cancelling. <!-- event-driven, ALU-70 -->
2. WHEN the student confirms the cancellation with 24 hours or more before start THEN the system SHALL set the `MAKEUP` booking to `CANCELADA` and free the spot. <!-- event-driven, ALU-71 -->
3. WHEN the student confirms a cancellation with 24 hours or more before start THEN the system SHALL return the same credit to `DISPONIVEL` with its original expiry (CRD-25). <!-- event-driven, ALU-72 -->
4. WHEN the student confirms the cancellation with less than 24 hours, including 23h59 THEN the system SHALL set the `MAKEUP` booking to `FALTA` and free the spot. <!-- event-driven, ALU-73 -->
5. WHEN the student confirms a cancellation with less than 24 hours THEN the system SHALL set the same credit to `CANCELADO`, keep its original expiry and generate no new credit (CRD-26, CRD-27). <!-- event-driven, ALU-74 -->
6. WHEN the cancellation occurs exactly 24 hours before start THEN the system SHALL return the credit. <!-- event-driven, ALU-75 -->
7. WHEN the cancellation completes THEN the system SHALL show clear feedback with the credit consequence and update "Reposições marcadas", "Meu calendário" and "Meus créditos". <!-- event-driven, ALU-76 -->
8. IF the student dismisses the confirmation THEN the system SHALL not change booking, spot or credit. <!-- unwanted-behavior, ALU-77 -->
9. IF the booking does not exist, is not `MAKEUP`, is not `ATIVA`, does not belong to the session's student, or the occurrence has already started THEN the system SHALL refuse the cancellation without changing booking, spot or credit. <!-- unwanted-behavior, ALU-78 -->
10. WHEN two cancellations race for the same booking THEN the system SHALL apply at most one effect. <!-- event-driven, ALU-79 -->
11. The student area SHALL NOT offer self-service cancellation for `FIXED`, `EXPERIMENTAL` or `SINGLE` bookings. <!-- ubiquitous, ALU-80 -->

**Independent Test**: Book two makeups; cancel one with 24h or more and see the spot freed, the booking `CANCELADA` and the same credit `DISPONIVEL` with the original expiry; cancel the other with 23h59 and see `FALTA` and the credit `CANCELADO` with no new credit. Repeat at exactly 24h. Try cancelling another student's booking and a fixed notice; both are refused.

---

### P1: Meu calendário ⭐ MVP

**User Story**: As a student, I want to see all my classes, upcoming and past, so that I know my schedule and my attendance history.

**Why P1**: It is one of the four screens of the slice (PRD 9.3).

**Acceptance Criteria**:

1. WHEN the student opens "Meu calendário" THEN the system SHALL list only the student's own classes, with upcoming classes in chronological order and history from most recent to oldest, each with date, time, modality, type (Fixa, Reposição, Experimental, Avulsa) and status. <!-- event-driven, ALU-81 -->
2. WHEN the student registers a notice, books or cancels a makeup THEN "Meu calendário" SHALL show the new booking status on the next render, including `CANCELADA` and `FALTA`. <!-- event-driven, ALU-82 -->
3. WHEN a past class of the student has no absence notice or cancellation THEN the history SHALL show it as presence. <!-- event-driven, ALU-83 -->
4. WHEN a class was cancelled by the studio THEN "Meu calendário" SHALL show it as cancelled. <!-- event-driven, ALU-84 -->
5. The history SHALL show at most the 20 most recent past classes. <!-- ubiquitous, ALU-85 -->
6. IF the student has no classes THEN "Meu calendário" SHALL show a clear empty state. <!-- unwanted-behavior, ALU-86 -->

**Independent Test**: Open the calendar with fixed classes, a makeup, a noticed class, a studio-cancelled class and past classes; check order, types and statuses, the 20-class history cap and the empty state for a student with no classes. Check another student's classes never appear.

---

### P1: Meus créditos ⭐ MVP

**User Story**: As a student, I want to see my available, reserved, used, expired and cancelled credits with their history so that I know what I can still book and what I lost.

**Why P1**: It is one of the four screens of the slice (PRD 9.4) and where the credit consequences of notices and cancellations become visible.

**Acceptance Criteria**:

1. WHEN the student opens "Meus créditos" THEN the system SHALL list only the student's own credits with the effective status computed on read (AD-007) and its Portuguese label: "Disponível", "Reservado", "Utilizado", "Vencido" or "Cancelado". <!-- event-driven, ALU-87 -->
2. WHEN a `RESERVADO` credit belongs to a makeup whose class has already ended THEN "Meus créditos" SHALL show it as "Utilizado". <!-- event-driven, ALU-88 -->
3. WHEN a credit passes its expiry THEN "Meus créditos" SHALL show it as "Vencido" on the next render and it SHALL NOT count as available. <!-- event-driven, ALU-89 -->
4. WHEN the student has available credits THEN the screen SHALL show how many there are and which expires first. <!-- event-driven, ALU-90 -->
5. WHEN the student has a credit used in a makeup THEN the screen SHALL show the date and time of the class where the credit was used. <!-- event-driven, ALU-91 -->
6. WHEN "Meus créditos" is shown THEN the system SHALL show each credit's source, generation date, expiry date and transaction history (concessão, reserva, devolução, cancelamento, retirada de aviso) with dates. <!-- event-driven, ALU-92 -->
7. IF the student has no credits THEN the screen SHALL show a clear empty state. <!-- unwanted-behavior, ALU-93 -->
8. WHEN a notice with credit, a makeup return or a studio cancellation moves credits THEN "Meus créditos" SHALL show the new balance and the new credit on the next render. <!-- event-driven, ALU-94 -->

**Independent Test**: A student with credits in every status sees the correct labels and history. Move the clock past an expiry and see "Vencido"; let a reserved makeup end and see "Utilizado" with the class date and time. Register a >=24h notice and see the new credit and balance.

---

### P1: Meu perfil (somente leitura) ⭐ MVP

**User Story**: As a student, I want to see my registration data, plan and fixed classes so that I can confirm what the studio has about me.

**Why P1**: It is the fourth screen of the slice (PRD 9.2), scoped to read-only by the user (AD-054).

**Acceptance Criteria**:

1. WHEN the student opens "Meu perfil" THEN the system SHALL show only the student's own data: name, phone, email, birth date, plan, enrollment date and active fixed classes. <!-- event-driven, ALU-95 -->
2. The "Meu perfil" screen SHALL NOT offer editing controls or actions that change the student's data. <!-- ubiquitous, ALU-96 -->
3. IF the student has no birth date, plan or active fixed class THEN "Meu perfil" SHALL show "não informado" or the matching empty state, without error. <!-- unwanted-behavior, ALU-97 -->

**Independent Test**: A complete student sees all fields read-only; a student without birth date, plan or fixed class sees the empty labels. Check the screen has no input or submit control and no other student's data.

---

## Edge Cases

- IF the notice is confirmed at exactly 24 hours before start THEN the system SHALL register `CANCELADA` and generate the credit (ALU-49).
- IF the notice is confirmed at 23h59 THEN the system SHALL register `FALTA` with no credit (ALU-46, ALU-47).
- IF the makeup is cancelled at exactly 24 hours before start THEN the same credit SHALL return to `DISPONIVEL` with its original expiry (ALU-75).
- IF the makeup is cancelled at 23h59 THEN the same credit SHALL become `CANCELADO` with no new credit (ALU-73, ALU-74).
- WHEN the student already has 2 `ATIVA` makeups in week X and books in week X+1 THEN self-service SHALL accept it if the other rules allow (ALU-61, ALU-62).
- WHEN the chosen class happens on the credit expiry date THEN the booking SHALL be accepted, because the credit is valid until 23:59:59.999 of that day (ALU-57, ALU-59).
- WHEN the student's only class on the chosen date is a fixed class already noticed as `CANCELADA` THEN the day SHALL count as free for the one-class-per-day limit (ALU-63, ALU-64).
- IF the student has two credits, one expired and one valid, THEN only the valid one SHALL be offered and reserved (ALU-57, ALU-59).
- IF the admin generates a new temporary password while an older temporary password is still pending THEN only the newest SHALL work (ALU-04, ALU-06).
- IF a student signs in while a password change is required and opens any area route directly THEN the system SHALL send them back to the create-new-password screen (ALU-09).
- IF the studio cancels the occurrence after the student booked a makeup THEN the calendar SHALL show it as cancelled and the credit consequence SHALL appear in Meus créditos (ALU-84, ALU-94).
- IF the admin edits the student's email to one already used by an admin or another student's login THEN the edit SHALL be refused and the old login email SHALL keep working (ALU-13).

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| ALU-01 | P1: Acesso do aluno | - | Pending |
| ALU-02 | P1: Acesso do aluno | - | Pending |
| ALU-03 | P1: Acesso do aluno | - | Pending |
| ALU-04 | P1: Acesso do aluno | - | Pending |
| ALU-05 | P1: Acesso do aluno | - | Pending |
| ALU-06 | P1: Acesso do aluno | - | Pending |
| ALU-07 | P1: Acesso do aluno | - | Pending |
| ALU-08 | P1: Acesso do aluno | - | Pending |
| ALU-09 | P1: Acesso do aluno | - | Pending |
| ALU-10 | P1: Acesso do aluno | - | Pending |
| ALU-11 | P1: Acesso do aluno | - | Pending |
| ALU-12 | P1: Acesso do aluno | - | Pending |
| ALU-13 | P1: Acesso do aluno | - | Pending |
| ALU-14 | P1: Acesso do aluno | - | Pending |
| ALU-15 | P1: Acesso do aluno | - | Pending |
| ALU-16 | P1: Login e sessão | - | Pending |
| ALU-17 | P1: Login e sessão | - | Pending |
| ALU-18 | P1: Login e sessão | - | Pending |
| ALU-19 | P1: Login e sessão | - | Pending |
| ALU-20 | P1: Login e sessão | - | Pending |
| ALU-21 | P1: Login e sessão | - | Pending |
| ALU-22 | P1: Login e sessão | - | Pending |
| ALU-23 | P1: Login e sessão | - | Pending |
| ALU-24 | P1: Login e sessão | - | Pending |
| ALU-25 | P1: Login e sessão | - | Pending |
| ALU-26 | P1: Login e sessão | - | Pending |
| ALU-27 | P1: Login e sessão | - | Pending |
| ALU-28 | P1: Login e sessão | - | Pending |
| ALU-29 | P1: Login e sessão | - | Pending |
| ALU-30 | P1: Casca e navegação | - | Pending |
| ALU-31 | P1: Casca e navegação | - | Pending |
| ALU-32 | P1: Casca e navegação | - | Pending |
| ALU-33 | P1: Home | - | Pending |
| ALU-34 | P1: Home | - | Pending |
| ALU-35 | P1: Home | - | Pending |
| ALU-36 | P1: Home | - | Pending |
| ALU-37 | P1: Home | - | Pending |
| ALU-38 | P1: Home | - | Pending |
| ALU-39 | P1: Home | - | Pending |
| ALU-40 | P1: Home | - | Pending |
| ALU-41 | P1: Home | - | Pending |
| ALU-42 | P1: Aviso de falta | - | Pending |
| ALU-43 | P1: Aviso de falta | - | Pending |
| ALU-44 | P1: Aviso de falta | - | Pending |
| ALU-45 | P1: Aviso de falta | - | Pending |
| ALU-46 | P1: Aviso de falta | - | Pending |
| ALU-47 | P1: Aviso de falta | - | Pending |
| ALU-48 | P1: Aviso de falta | - | Pending |
| ALU-49 | P1: Aviso de falta | - | Pending |
| ALU-50 | P1: Aviso de falta | - | Pending |
| ALU-51 | P1: Aviso de falta | - | Pending |
| ALU-52 | P1: Aviso de falta | - | Pending |
| ALU-53 | P1: Aviso de falta | - | Pending |
| ALU-54 | P1: Aviso de falta | - | Pending |
| ALU-55 | P1: Aviso de falta | - | Pending |
| ALU-56 | P1: Agendar reposição | - | Pending |
| ALU-57 | P1: Agendar reposição | - | Pending |
| ALU-58 | P1: Agendar reposição | - | Pending |
| ALU-59 | P1: Agendar reposição | - | Pending |
| ALU-60 | P1: Agendar reposição | - | Pending |
| ALU-61 | P1: Agendar reposição | - | Pending |
| ALU-62 | P1: Agendar reposição | - | Pending |
| ALU-63 | P1: Agendar reposição | - | Pending |
| ALU-64 | P1: Agendar reposição | - | Pending |
| ALU-65 | P1: Agendar reposição | - | Pending |
| ALU-66 | P1: Agendar reposição | - | Pending |
| ALU-67 | P1: Agendar reposição | - | Pending |
| ALU-68 | P1: Agendar reposição | - | Pending |
| ALU-69 | P1: Agendar reposição | - | Pending |
| ALU-70 | P1: Cancelar reposição | - | Pending |
| ALU-71 | P1: Cancelar reposição | - | Pending |
| ALU-72 | P1: Cancelar reposição | - | Pending |
| ALU-73 | P1: Cancelar reposição | - | Pending |
| ALU-74 | P1: Cancelar reposição | - | Pending |
| ALU-75 | P1: Cancelar reposição | - | Pending |
| ALU-76 | P1: Cancelar reposição | - | Pending |
| ALU-77 | P1: Cancelar reposição | - | Pending |
| ALU-78 | P1: Cancelar reposição | - | Pending |
| ALU-79 | P1: Cancelar reposição | - | Pending |
| ALU-80 | P1: Cancelar reposição | - | Pending |
| ALU-81 | P1: Meu calendário | - | Pending |
| ALU-82 | P1: Meu calendário | - | Pending |
| ALU-83 | P1: Meu calendário | - | Pending |
| ALU-84 | P1: Meu calendário | - | Pending |
| ALU-85 | P1: Meu calendário | - | Pending |
| ALU-86 | P1: Meu calendário | - | Pending |
| ALU-87 | P1: Meus créditos | - | Pending |
| ALU-88 | P1: Meus créditos | - | Pending |
| ALU-89 | P1: Meus créditos | - | Pending |
| ALU-90 | P1: Meus créditos | - | Pending |
| ALU-91 | P1: Meus créditos | - | Pending |
| ALU-92 | P1: Meus créditos | - | Pending |
| ALU-93 | P1: Meus créditos | - | Pending |
| ALU-94 | P1: Meus créditos | - | Pending |
| ALU-95 | P1: Meu perfil | - | Pending |
| ALU-96 | P1: Meu perfil | - | Pending |
| ALU-97 | P1: Meu perfil | - | Pending |

**ID format:** `ALU-[NUMBER]` (área do aluno).

**Status values:** Pending → In Design → In Tasks → Implementing → Verified

**Coverage:** 97 total, 0 mapped to tasks, 97 unmapped (tasks not written yet)

---

## Differences from the source

| Source shows | Product shows | Confirmed |
| --- | --- | --- |
| A single Home screen with no navigation to other screens | Home inside a shell with navigation to Home, Meu calendário, Meus créditos, Meu perfil and "Sair" | y - AD-054 |
| Sample data: "Oi, Marina", 2 credits, "O mais antigo vence em 18 dez", "Terça, 19h", "Quinta, 19h", "válido até 12 dez" | The logged student's real name, credit count, expiry dates computed by the credit rules, fixed classes and notice dates | y - AD-042 |

## Sources

- `PRD.md.txt` §2.2, §5.2, §6.1, §6.4, §6.5, §9, §14 e §16 - binding product requirements; the cuts and the first-slice scope are recorded in AD-054
- `.specs/STATE.md` AD-005 (no cross-student data), AD-006 (admin-created access, credential by WhatsApp, password on first login), AD-007 (credit expiry computed on read), AD-011 (one self-service class per day), AD-016/AD-022/AD-023/AD-024 (responsibility labels, absence statuses, weekly limit), AD-037 (experimental conversion unchanged), AD-041/AD-042 (brand guide system and sample data computed by product rules), AD-047 (credit expiry at the end of the 30th day after the class), AD-048 (admin-only withdrawal), AD-052 (booking types and channels), AD-053 ("aluno" is the neutral term), AD-054 (this slice's product decisions)
- `captures/yogue-se-brand.html` seção "Telas de exemplo" - binding - the student Home reference; its legend states "Referências de composição. Textos e nomes são ilustrativos; as regras (24h, 8 vagas, 30 dias) vêm da especificação do produto." The exported frames are shown below.
- ![guide-home-aluno](captures/guide-home-aluno.png) - binding - student Home at rest: "Oi, <nome>", "créditos de reposição" card with "Repor", "Suas aulas fixas" with vacancy ducks and "Avisar que não vou", "Reposições marcadas" empty state with the duck
- ![guide-home-aviso](captures/guide-home-aviso.png) - binding - student Home after the two notice outcomes: "Aviso registrado" disabled, the credit-generated message with expiry date and the under-24h message without credit
- User request 2026-12-21 - "bora!" plus AD-053 ("aluno" neutral) and the answers recorded in AD-054

---

## Success Criteria

- [ ] Every criterion ALU-01 to ALU-97 is verified by an automated test (integration test for services/actions and browser proof for the screens)
- [ ] A student can log in at 390px, see the Home matching the captures, notice a fixed class, book a makeup and cancel it end to end without the admin
- [ ] A student session can never read or change another student's data, and an admin session can never open `/aluno`
- [ ] Existing admin flows for login, absence notice, makeup booking, credits and experimental conversion stay unchanged and green
- [ ] `npm run build`, `npm run lint` and `npm test` are green at the closing commit
