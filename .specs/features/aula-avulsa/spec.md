# Aula Avulsa Specification

**Approved**: 2026-12-14 - user: "sim"

## Problem Statement

A grade só conhece aula fixa, reposição e experimental. Quem chega para uma aula solta — inclusive por Wellhub ou TotalPass — não tem cadastro adequado nem tipo de reserva: o cadastro completo exige nascimento e plano, e a reserva não registra por qual canal a pessoa veio. O resultado é uma aluna fixa de mentira, uma experimental fora do fluxo ou uma reserva sem rastro do parceiro.

A feature cria a aluna avulsa com cadastro simplificado, a reserva avulsa com canal de acesso e a consequência de ausência sem crédito, mantendo o modelo aberto para a avulsa comprar crédito no futuro.

## Goals

- [ ] O admin cadastra uma aluna avulsa com nome, telefone e e-mail, sem nascimento, plano ou horário fixo.
- [ ] O admin reserva uma aula avulsa em uma ocorrência, escolhendo o canal Estúdio, Wellhub ou TotalPass, e a vaga é ocupada.
- [ ] A avulsa aparece na composição, nos participantes, no seletor de aviso, no resumo da grade e na visualização de vagas.
- [ ] O aviso de falta antes do início libera a vaga, registra `CANCELADA` com 24h ou mais e `FALTA` abaixo disso, sem gerar, devolver ou cancelar crédito.
- [ ] O aviso pode ser retirado antes do início, restaurando a reserva e a vaga.
- [ ] O cancelamento pelo estúdio cancela a avulsa e libera a vaga sem crédito.
- [ ] A consequência da ausência vem de uma política única por tipo de reserva e canal, pronta para a futura avulsa paga com crédito.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Integração, cobrança, repasse ou conciliação Wellhub/TotalPass | O canal é um registro manual; a integração é feature própria |
| Compra de crédito pela aluna avulsa e avulsa paga com crédito | O modelo fica pronto (política e canal futuro), mas o fluxo financeiro não entra agora |
| Promoção automática de avulsa para aluna completa | A PM indicou "talvez depois"; o cadastro completo continua no fluxo atual |
| Alterar a regra de crédito da experimental cadastrada | Comportamento aprovado na AD-050; a intenção da PM de "reserva única sem crédito" será tratada em feature própria |
| Área da aluna e autoatendimento | Continua em feature separada (AD-016) |
| Relatórios por canal | O canal fica gravado para uso futuro; o relatório é feature própria |
| Aula avulsa no site público ou agendamento pelo aluno | A operação é admin-only nesta versão |
| Reagendamento de avulsa | Não há crédito para reagendar; a avulsa agenda outra aula |
| Presença ou falta depois do início da aula | O sistema não tem chamada (AD-018); o aviso é sempre antes do início |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Modelo de avulsa | Tipo de reserva `SINGLE` com `access_channel` (`STUDIO`, `WELLHUB`, `TOTALPASS`); a pessoa pode ser uma aluna com status `AVULSO` | Separa pessoa, canal e política de ausência; não cria um tipo de aluna ou de reserva por parceiro | y |
| Cadastro simplificado | Nome, telefone e e-mail obrigatórios; nascimento, plano e horário fixo ausentes; e-mail único | Pedido da PM; a avulsa não tem plano nem vínculo fixo | y |
| Nascimento nulo | `birth_date` passa a aceitar nulo; só `AVULSO` pode ficar sem data; os demais status continuam exigindo data válida | Cadastro simplificado sem quebrar o cadastro completo | y |
| Status `AVULSO` e plano | `AVULSO` não tem plano; `ATIVO` continua exigindo plano (STUD-09) | O invariante antigo vale só para `ATIVO` | y |
| Elegibilidade da reserva avulsa | `SINGLE` aceita aluna `ATIVO` ou `AVULSO`; `EXPERIMENTAL` continua no fluxo experimental | Pessoa e canal são independentes; evita avulsa criada por engano a partir de uma experimental | n |
| Canal obrigatório | Toda reserva `SINGLE` exige um canal; reservas de outros tipos não têm canal | O canal é o dado que a PM quer para Wellhub e TotalPass | y |
| Antecedência do aviso | 24h ou mais → `CANCELADA`; menos de 24h, incluindo 23h59 → `FALTA` | Mesma regra já usada para fixa e reposição | y |
| Crédito da avulsa | Nenhum crédito é gerado, devolvido ou cancelado nesta versão | "Não gera crédito por enquanto" | y |
| Retirada do aviso | Antes do início, com vaga livre, restaura `ATIVA` | Mesmo fluxo já aprovado para reposição e experimental | y |
| Cancelamento pelo estúdio | Cancela a avulsa e libera a vaga; não gera crédito | A avulsa não tem crédito nem plano | y |
| Política única | A consequência é resolvida por tipo, canal e antecedência em uma função de domínio; a linha futura `SINGLE` + `CREDITO` devolve ou cancela crédito | Deixa a evolução para compra de crédito como uma linha da tabela, não um novo fluxo | y |
| Visual da vaga | A avulsa usa o estado pêssego sólido já existente no guia (o de "sua vaga", que não aparece no admin); o rótulo acessível e a pílula dizem "Avulsa" | Sem capture; reaproveita a paleta existente em vez de criar um sexto estado | n |
| Onde o canal aparece | Pílula do participante, aviso e opção do seletor mostram "Avulsa · Wellhub" ou "Avulsa · TotalPass" quando houver canal | A operação precisa distinguir o parceiro | y |
| Lista de alunas do agendamento | Inclui `AVULSO`; a lista de horário fixo continua só `ATIVO` | A avulsa precisa ser selecionável na reserva | y |
| Edição e promoção | A avulsa pode ser editada no cadastro; virar `ATIVO` exige nascimento e plano; fluxo dedicado fica fora | Evita beco sem saída sem construir a promoção agora | n |
| Experimental cadastrada | Mantém a regra da AD-050 (gera crédito no aviso); a mudança pedida pela PM fica fora desta feature | Evita regressão em comportamento aprovado e mantém o escopo da avulsa | n |
| Migração | `status_aluno` ganha `AVULSO`; `tipo_reserva` ganha `SINGLE`; novo enum `canal_acesso`; `bookings.access_channel` nulo; `students.birth_date` nulo; sem backfill | Não reescreve dados existentes | y |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Cadastro simplificado da aluna avulsa ⭐ MVP

**User Story**: Como admin, quero cadastrar uma aluna avulsa só com nome, telefone e e-mail para reservar a aula sem criar um cadastro completo que ela não tem.

**Why P1**: Sem a pessoa, a reserva avulsa não existe.

**Acceptance Criteria**:
1. WHEN o admin escolhe o status Avulsa no cadastro de aluna THEN o sistema SHALL exigir nome, telefone e e-mail e SHALL NOT exigir data de nascimento, plano ou horário fixo (AVU-01) <!-- event-driven -->
2. WHEN o cadastro avulso é gravado THEN o sistema SHALL persistir a aluna com status `AVULSO`, `birth_date` nulo e `plan_id` nulo (AVU-02) <!-- event-driven -->
3. IF o e-mail já pertence a outra aluna THEN o sistema SHALL recusar o cadastro sem gravar, com erro no campo de e-mail (AVU-03) <!-- unwanted-behavior -->
4. IF o status não é `AVULSO` e a data de nascimento está ausente ou inválida THEN o sistema SHALL recusar o cadastro com erro no campo de nascimento (AVU-04) <!-- unwanted-behavior -->
5. IF o status é `AVULSO` e um plano é informado THEN o sistema SHALL recusar o cadastro com erro no campo de plano (AVU-05) <!-- unwanted-behavior -->
6. WHEN o admin abre `/alunos` THEN o sistema SHALL listar a aluna avulsa com o rótulo "Avulsa" e permitir filtrar por esse status (AVU-06) <!-- event-driven -->
7. WHEN o admin abre o perfil da avulsa THEN o sistema SHALL mostrar o cadastro simplificado e o histórico de reservas com o tipo "Avulsa", sem plano e sem horários fixos (AVU-07) <!-- event-driven -->
8. The system SHALL NOT criar vínculo fixo para uma aluna `AVULSO` (AVU-08) <!-- ubiquitous -->
9. IF o admin tenta mudar uma aluna para `ATIVO` sem data de nascimento ou sem plano THEN o sistema SHALL recusar a mudança sem alterar o status (AVU-09) <!-- unwanted-behavior -->
10. IF uma action de cadastro, edição ou status é chamada sem sessão de ADMIN THEN o sistema SHALL recusar a operação (AVU-10) <!-- unwanted-behavior -->

**Independent Test**: cadastrar uma avulsa só com nome, telefone e e-mail, filtrar `/alunos` por "Avulsas" e abrir o perfil sem plano nem horários fixos. Repetir com e-mail duplicado, nascimento ausente em status `ATIVO` e plano informado em `AVULSO`; todos são recusados.

---

### P1: Reserva avulsa com canal de acesso ⭐ MVP

**User Story**: Como admin, quero reservar uma aula avulsa escolhendo o canal de acesso para que a vaga seja ocupada e o parceiro fique registrado.

**Why P1**: É a operação central da feature; sem ela não há aula avulsa na grade.

**Acceptance Criteria**:
1. WHEN o admin escolhe o tipo "Avulsa" no formulário de agendamento THEN o sistema SHALL exigir um canal entre `STUDIO`, `WELLHUB` e `TOTALPASS` (AVU-11) <!-- event-driven -->
2. WHEN a reserva avulsa é confirmada THEN o sistema SHALL gravar uma reserva `SINGLE` com o canal escolhido e status `ATIVA` (AVU-12) <!-- event-driven -->
3. WHEN uma reserva `SINGLE` está ativa THEN o sistema SHALL contá-la uma vez na ocupação da ocorrência e reduzir as vagas disponíveis em uma (AVU-13) <!-- event-driven -->
4. WHEN a ocorrência é lida THEN o sistema SHALL apresentar a avulsa entre os participantes com o rótulo "Avulsa" e o canal, quando houver (AVU-14) <!-- event-driven -->
5. WHEN o admin abre o seletor "Avisar que não vou" THEN o sistema SHALL listar a reserva avulsa ativa com nome, tipo e canal (AVU-15) <!-- event-driven -->
6. WHEN a ocorrência é resumida na grade THEN o sistema SHALL mostrar a contagem de avulsas separada de fixas, reposições e experimentais (AVU-16) <!-- event-driven -->
7. IF o canal está ausente ou fora dos três valores THEN o sistema SHALL recusar a reserva sem gravar (AVU-17) <!-- unwanted-behavior -->
8. IF a aluna não existe ou não está `ATIVO` nem `AVULSO` THEN o sistema SHALL recusar a reserva avulsa sem gravar (AVU-18) <!-- unwanted-behavior -->
9. IF a aluna já tem reserva ativa na mesma ocorrência ou é fixa nela THEN o sistema SHALL recusar a reserva sem gravar (AVU-19) <!-- unwanted-behavior -->
10. IF a ocorrência está lotada, cancelada ou bloqueada, ou a data é passada THEN o sistema SHALL recusar a reserva sem gravar (AVU-20) <!-- unwanted-behavior -->
11. The system SHALL executar a reserva em transação com bloqueio da ocorrência, de modo que reservas concorrentes na última vaga confirmem no máximo uma (AVU-21) <!-- ubiquitous -->
12. WHEN a reserva avulsa é confirmada THEN o sistema SHALL NOT gerar crédito para a aluna (AVU-22) <!-- event-driven -->

**Independent Test**: reservar uma avulsa em uma ocorrência com vaga, ver a vaga cair de 8 para 7, a pílula "Avulsa · Wellhub" entre os participantes e a contagem "1 avulsa" no resumo. Repetir sem canal, com aluna `EXPERIMENTAL`, na mesma ocorrência da reserva ativa, em ocorrência lotada e com duas reservas concorrentes na última vaga; todas as recusas são sem gravação.

---

### P1: Aviso de falta da aula avulsa ⭐ MVP

**User Story**: Como admin, quero registrar que a aluna avulsa não vai comparecer para liberar a vaga sem mexer em créditos.

**Why P1**: A avulsa precisa do mesmo direito de avisar, com a consequência correta de não gerar crédito.

**Acceptance Criteria**:
1. WHEN o admin registra o aviso de uma reserva `SINGLE` ativa com 24h ou mais de antecedência THEN o sistema SHALL alterar a reserva para `CANCELADA`, liberar a vaga e registrar `cancelled_by = ALUNO` (AVU-23) <!-- event-driven -->
2. WHEN o aviso ocorre com menos de 24h, incluindo 23h59 THEN o sistema SHALL alterar a reserva para `FALTA`, liberar a vaga e registrar `cancelled_by = ALUNO` (AVU-24) <!-- event-driven -->
3. WHEN o aviso da avulsa é concluído THEN o sistema SHALL NOT gerar, devolver ou cancelar crédito (AVU-25) <!-- event-driven -->
4. WHEN o aviso é concluído THEN o sistema SHALL apresentar a avulsa em "Avisos desta aula" com status e a consequência "sem crédito" (AVU-26) <!-- event-driven -->
5. IF a reserva não é `SINGLE`, não está `ATIVA`, ou a ocorrência está cancelada ou bloqueada, ou o início já chegou THEN o sistema SHALL recusar o aviso sem alterar nenhum registro (AVU-27) <!-- unwanted-behavior -->
6. WHEN avisos repetidos ou concorrentes são enviados para a mesma reserva THEN o sistema SHALL aceitar no máximo um e manter a vaga liberada uma única vez (AVU-28) <!-- event-driven -->
7. WHEN o admin retira o aviso antes do início e há vaga disponível THEN o sistema SHALL restaurar a reserva para `ATIVA` e ocupar novamente a vaga (AVU-29) <!-- event-driven -->
8. IF a vaga liberada já foi ocupada, a aula já começou, a ocorrência está cancelada ou o registro não é um aviso da aluna THEN o sistema SHALL recusar a retirada sem alterar nenhum registro (AVU-30) <!-- unwanted-behavior -->
9. WHEN o estúdio cancela a ocorrência THEN o sistema SHALL cancelar a reserva avulsa com `cancelled_by = ESTUDIO`, liberar a vaga e SHALL NOT gerar crédito (AVU-31) <!-- event-driven -->
10. WHEN a retirada é concluída THEN a grade SHALL mostrar a avulsa novamente entre os participantes ativos e apresentar feedback de sucesso (AVU-32) <!-- event-driven -->
11. The system SHALL executar aviso e retirada em transações com bloqueio da ocorrência, impedindo dupla liberação, dupla retirada ou restauração acima da capacidade (AVU-33) <!-- ubiquitous -->
12. IF uma action de aviso ou retirada é chamada sem sessão de ADMIN THEN o sistema SHALL recusar a operação (AVU-34) <!-- unwanted-behavior -->

**Independent Test**: avisar uma avulsa com 24h e ver `CANCELADA`, vaga liberada e "sem crédito"; repetir com 23h59 e ver `FALTA`, também sem crédito. Retirar o aviso com vaga e ver a avulsa de volta; repetir com a vaga ocupada por outra pessoa e ver a recusa. Cancelar a ocorrência pelo estúdio e ver a avulsa cancelada sem crédito.

---

### P1: Política única de ausência por tipo e canal ⭐ MVP

**User Story**: Como time, quero que a consequência da ausência venha de uma política única por tipo de reserva e canal, para que a futura avulsa paga com crédito não exija um novo fluxo.

**Why P1**: É o que mantém o modelo dinâmico em vez de um `if` por tipo de vínculo.

**Acceptance Criteria**:
1. WHEN uma ausência é registrada THEN o sistema SHALL resolver status e consequência de crédito por uma função de domínio que recebe tipo de reserva, canal e antecedência (AVU-35) <!-- event-driven -->
2. WHILE o tipo é `SINGLE` e o canal é `STUDIO`, `WELLHUB` ou `TOTALPASS`, a política SHALL resolver `CANCELADA` com 24h ou mais e `FALTA` abaixo, com consequência de crédito `NONE` (AVU-36) <!-- state-driven -->
3. WHILE o tipo é `FIXED`, a política SHALL resolver `CANCELADA` com geração de crédito para 24h ou mais e `FALTA` sem crédito abaixo disso (AVU-37) <!-- state-driven -->
4. WHILE o tipo é `MAKEUP`, a política SHALL resolver `CANCELADA` com devolução do crédito para 24h ou mais e `FALTA` com cancelamento do crédito abaixo disso (AVU-38) <!-- state-driven -->
5. WHILE o tipo é `EXPERIMENTAL`, a política SHALL resolver `CANCELADA` com geração de crédito, preservando a AD-050 (AVU-39) <!-- state-driven -->
6. The system SHALL resolver a política para todos os valores dos enums de tipo de reserva e canal de acesso, de modo que um novo canal seja uma linha da tabela e não um novo ramo no serviço de aviso (AVU-40) <!-- ubiquitous -->
7. The system SHALL NOT alterar o comportamento observável dos avisos `FIXED`, `MAKEUP` e `EXPERIMENTAL` existentes (AVU-41) <!-- ubiquitous -->

**Independent Test**: chamar a política diretamente para cada tipo e canal e conferir status e consequência de crédito; repetir os fluxos existentes de fixa, reposição e experimental e conferir que os créditos e vencimentos não mudaram.

---

## Edge Cases

- IF o aviso da avulsa ocorrer exatamente com 24 horas THEN o sistema SHALL registrar `CANCELADA` e não movimentar crédito (AVU-23, AVU-25).
- IF o aviso da avulsa ocorrer com 23h59 THEN o sistema SHALL registrar `FALTA` e não movimentar crédito (AVU-24, AVU-25).
- IF a retirada concorrer com uma nova reserva pela última vaga THEN o sistema SHALL permitir somente uma das operações (AVU-30, AVU-33).
- IF duas reservas avulsas concorrerem pela última vaga THEN o sistema SHALL confirmar no máximo uma (AVU-21).
- IF a avulsa já for fixa na ocorrência THEN a reserva `SINGLE` SHALL ser recusada (AVU-19).
- IF a ocorrência for cancelada pelo estúdio depois de a avulsa já ter avisado falta THEN o sistema SHALL manter a reserva `CANCELADA` sem gerar crédito (AVU-31).
- IF a avulsa tiver nascimento nulo e o admin tentar mudá-la para `ATIVO` sem preencher nascimento e plano THEN o sistema SHALL recusar (AVU-09).
- IF o admin tentar mudar para `AVULSO` uma aluna com vínculo fixo ativo THEN o sistema SHALL recusar a mudança sem alterar o status (AVU-08).
- IF uma reserva `SINGLE` for gravada sem canal por uma chamada direta THEN o sistema SHALL recusar (AVU-17).

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| AVU-01 | P1: Cadastro da avulsa | Phase 1 | Done |
| AVU-02 | P1: Cadastro da avulsa | Phase 1 | Done |
| AVU-03 | P1: Cadastro da avulsa | Phase 1 | Done |
| AVU-04 | P1: Cadastro da avulsa | Phase 1 | Done |
| AVU-05 | P1: Cadastro da avulsa | Phase 1 | Done |
| AVU-06 | P1: Cadastro da avulsa | Phase 1 | Done |
| AVU-07 | P1: Cadastro da avulsa | Phase 1 | Done |
| AVU-08 | P1: Cadastro da avulsa | Phase 1 | Done |
| AVU-09 | P1: Cadastro da avulsa | Phase 1 | Done |
| AVU-10 | P1: Cadastro da avulsa | Phase 1 | Done |
| AVU-11 | P1: Reserva avulsa | Phase 2 | Done |
| AVU-12 | P1: Reserva avulsa | Phase 2 | Done |
| AVU-13 | P1: Reserva avulsa | Phase 4 | Done |
| AVU-14 | P1: Reserva avulsa | Phase 4 | Done |
| AVU-15 | P1: Reserva avulsa | Phase 4 | Done |
| AVU-16 | P1: Reserva avulsa | Phase 4 | Done |
| AVU-17 | P1: Reserva avulsa | Phase 2 | Done |
| AVU-18 | P1: Reserva avulsa | Phase 2 | Done |
| AVU-19 | P1: Reserva avulsa | Phase 2 | Done |
| AVU-20 | P1: Reserva avulsa | Phase 2 | Done |
| AVU-21 | P1: Reserva avulsa | Phase 2 | Done |
| AVU-22 | P1: Reserva avulsa | Phase 2 | Done |
| AVU-23 | P1: Aviso da avulsa | Phase 3 | Done |
| AVU-24 | P1: Aviso da avulsa | Phase 3 | Done |
| AVU-25 | P1: Aviso da avulsa | Phase 3 | Done |
| AVU-26 | P1: Aviso da avulsa | Phase 4 | Done |
| AVU-27 | P1: Aviso da avulsa | Phase 3 | Done |
| AVU-28 | P1: Aviso da avulsa | Phase 3 | Done |
| AVU-29 | P1: Aviso da avulsa | Phase 3 | Done |
| AVU-30 | P1: Aviso da avulsa | Phase 3 | Done |
| AVU-31 | P1: Aviso da avulsa | Phase 4 | Done |
| AVU-32 | P1: Aviso da avulsa | Phase 4 | Done |
| AVU-33 | P1: Aviso da avulsa | Phase 3 | Done |
| AVU-34 | P1: Aviso da avulsa | Phase 3 | Done |
| AVU-35 | P1: Política de ausência | Phase 2 | Done |
| AVU-36 | P1: Política de ausência | Phase 2 | Done |
| AVU-37 | P1: Política de ausência | Phase 2 | Done |
| AVU-38 | P1: Política de ausência | Phase 2 | Done |
| AVU-39 | P1: Política de ausência | Phase 2 | Done |
| AVU-40 | P1: Política de ausência | Phase 2 | Done |
| AVU-41 | P1: Política de ausência | Phase 2 | Done |

**Coverage:** 41 total, 0 mapped to tasks (tasks not created yet), 41 unmapped.

---

## Design (inline)

### Schema

- `studentStatusEnum` ganha `AVULSO`; `students.birth_date` deixa de ser `NOT NULL`; `AVULSO` nasce com `plan_id` nulo.
- `bookingTypeEnum` ganha `SINGLE`; novo `accessChannelEnum` (`STUDIO`, `WELLHUB`, `TOTALPASS`); `bookings.access_channel` nulo para os tipos existentes e obrigatório para `SINGLE`.
- Nenhuma tabela nova e nenhuma origem nova de crédito. A migration só adiciona valores de enum, a coluna e o `DROP NOT NULL`, sem backfill.

### Política de ausência

- Função pura `absencePolicy({ bookingType, accessChannel, noticeHours })` devolve `{ status, credit }`, com `credit` em `GENERATE`, `RETURN`, `CANCEL` ou `NONE`.
- `SINGLE` com os canais atuais → `NONE`. `FIXED`, `MAKEUP` e `EXPERIMENTAL` mantêm as regras atuais. A linha futura `SINGLE` + `CREDITO` → `RETURN`/`CANCEL` fica documentada na tabela, sem entrar no formulário agora.
- `registerNonAttendance` (fixa) e `registerBookingNonAttendance` (reserva) consultam a mesma política; o status e o crédito deixam de ser decididos por `if` de tipo.

### Serviços e leitura

- `createBooking` aceita `SINGLE` + `accessChannel`, valida canal, status da aluna e vagas, grava a reserva e não movimenta crédito.
- `registerBookingNonAttendance` aceita `SINGLE`, aplica a política e devolve `credit: null` com `creditEffect: "NONE"`; `withdrawBookingNonAttendance` aceita `SINGLE` e restaura `ATIVA` sem crédito.
- `cancelOccurrence` já cancela qualquer reserva ativa e só devolve crédito vinculado por `usedBookingId`; a avulsa não tem crédito, então o fluxo não muda além dos tipos.
- `Composition` ganha `singleCount`; `occurrenceParticipants` ganha o vínculo `avulsa`; `OccurrenceNotice` e `AttendanceOption` ganham `SINGLE`/`avulsa` e o canal.
- `listBookableStudents` inclui `AVULSO`; `listActiveStudents` (horário fixo) continua só `ATIVO`.
- `setStudentStatus` aceita `AVULSO` sem plano, mas recusa `AVULSO` com vínculo fixo ativo e recusa `ATIVO` sem nascimento ou sem plano.

### Interface

- `/alunos`: status "Avulsa" no cadastro, campos de nascimento/plano ocultos para `AVULSO`, rótulo "Avulsa" na lista e filtro "Avulsas".
- `/grade`: tipo "Avulsa" e select de canal no formulário de agendamento; pílula "Avulsa · Wellhub/TotalPass" nos participantes; "N avulsas" no resumo; opção no seletor de aviso; consequência "sem crédito" no aviso e na retirada.
- `VacancyDucks` ganha a prop de avulsa e usa o estado pêssego sólido do guia (o de "sua vaga", que não aparece no admin), com rótulo acessível que inclui a contagem.

### Concorrência e integridade

- A reserva trava a ocorrência, relê a composição e recusa duplicata, fixa, lotação, ocorrência cancelada/bloqueada e data passada dentro da transação.
- Aviso e retirada travam ocorrência e reserva; a segunda chamada vê status diferente de `ATIVA` e recusa; a retirada revalida a capacidade antes de restaurar.
- A reserva `SINGLE` não tem crédito associado; a política `NONE` não chama nenhum serviço de crédito.

---

## Differences from the source

| Source shows | Product shows | Confirmed |
| --- | --- | --- |
| PRD 4.4 lista quatro status de aluna (`EXPERIMENTAL`, `AGUARDANDO_MATRICULA`, `ATIVO`, `INATIVO`) | Adiciona `AVULSO`, com cadastro simplificado e sem plano | y - AD-052 |
| PRD 12 e o modelo de reservas listam `FIXED`, `MAKEUP` e `EXPERIMENTAL` | Adiciona `SINGLE` e `access_channel` (`STUDIO`, `WELLHUB`, `TOTALPASS`) | y - AD-052 |
| PRD 6.1 e 6.3 dão crédito de ausência a alunas fixas e regras de crédito a reposições | O aviso da avulsa não movimenta crédito nesta versão; a política guarda a linha futura para a avulsa paga com crédito | y - AD-052 |
| PRD 4.4 exige data de nascimento em todo cadastro de aluna | `birth_date` aceita nulo somente para `AVULSO` | y - AD-052 |

## Sources

- Pedido do usuário (2026-12-14): "precisamos ter: aluno fixo... aluno experimental... aluno avulso... aluno avulso Wellhub e aluno avulso TotalPass"; "fechou, segue com a criacao da spec".
- `PRD.md.txt` - binding - seções 4.2 (composição), 4.4 (cadastro e status), 4.6 (reserva manual), 6.1 a 6.6 (créditos), 12 (entidades) e 13 (validação e transações).
- `.specs/STATE.md` - AD-008, AD-012, AD-022, AD-023, AD-047, AD-048, AD-050 e AD-052.
- `.specs/features/aviso-falta-reservas/spec.md` - regras existentes de aviso `MAKEUP` e `EXPERIMENTAL`.
- `.specs/features/credito-aviso-falta/spec.md` - vencimento, retirada e devolução de crédito.
- `src/db/schema/sessions.ts`, `src/db/schema/students.ts` e `src/db/schema/credits.ts` - enums e tabelas atuais.
- `src/modules/bookings/services/bookings.ts`, `composition.ts`, `participants.ts` e `occurrences.ts` - reserva, composição e leitura.
- `src/modules/credits/services/booking-cancellations.ts` - aviso de reposição e experimental.
- `src/modules/students/services/students.ts` e `src/modules/students/domain/validators.ts` - cadastro e invariantes.
- `src/app/(admin)/grade/*`, `src/app/(admin)/alunos/*` e `src/modules/ui/components/vacancy-ducks.tsx` - telas administrativas.
- Sem captures: a feature não veio com design de tela; valem o design system, o guia de marca e o admin mobile-first atuais.

---

## Success Criteria

- [ ] O admin cadastra uma avulsa com nome, telefone e e-mail, sem nascimento nem plano, e ela aparece em `/alunos` como "Avulsa".
- [ ] O admin reserva uma avulsa com canal e a vaga cai de 8 para 7; a avulsa aparece na composição, nos participantes, no seletor de aviso e no resumo da grade.
- [ ] O aviso com 24h fica `CANCELADA`, com 23h59 fica `FALTA`, e nenhum crédito é criado, devolvido ou cancelado.
- [ ] A retirada antes do início devolve a vaga e a reserva; a retirada sem vaga é recusada.
- [ ] O cancelamento do estúdio cancela a avulsa sem crédito.
- [ ] A política de ausência cobre todos os tipos e canais e preserva `FIXED`, `MAKEUP` e `EXPERIMENTAL`.
- [ ] Reservas e avisos concorrentes não duplicam ocupação, aviso ou crédito.
- [ ] A suíte completa, o build e o lint passam.
