# Turma Edição Sem Resíduo Specification

**Approved**: 2026-12-10 - user: "sim" (aprovou o texto do feedback "N ocorrências da grade antiga removidas, M canceladas com histórico e K créditos gerados", marcado `y` na tabela de premissas)

## Problem Statement

Editar o dia ou o horário de uma turma cancela as ocorrências futuras da grade
antiga (AD-013) e a grade passa a mostrar essas ocorrências `CANCELADA` em datas
que não são mais da turma. Como nada apaga `class_sessions`, o resíduo fica para
sempre: a turma `Superioga Clássico` 09:30 acumulou 8 quintas canceladas depois
de uma edição para quarta, 7 delas sem nenhuma aluna, nenhuma reserva e nenhum
crédito — lixo visível na agenda do estúdio.

## Goals

- [ ] Depois de editar dia/horário, a grade não mostra nenhuma ocorrência
      `CANCELADA` da grade antiga que não tenha histórico.
- [ ] Ocorrências com reserva, crédito, experimental ou reagendamento continuam
      `CANCELADA`, com as reservas canceladas e os créditos gerados como hoje.
- [ ] Editar só o horário deixa a turma viva no novo horário em vez de sumir da
      grade para sempre.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Limpeza dos resíduos que já existem no banco | Decisão do usuário: "não, só daqui pra frente"; a turma afetada foi corrigida à mão |
| Filtro de exibição no leitor de ocorrências | O usuário escolheu apagar o resíduo; `listOccurrences` e CAL-08 ficam como estão |
| Guardar o horário antigo na ocorrência cancelada com histórico | Fora do escopo; o horário vive no slot e exige snapshot por ocorrência (Deferred Ideas) |
| Notificar alunas sobre a mudança de grade | Feature própria; o crédito já registra o efeito |
| Mudar a regra de crédito do AD-017 | O crédito por aluno fixo afetado continua igual |
| Exclusão física de turmas, modalidades ou histórico de alunas | Nenhuma linha de reserva, crédito, experimental ou reagendamento é apagada |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Critério de "sem histórico" | Sessão sem nenhuma linha em `bookings` (`class_session_id`), `credits` (`source_session_id`), `experimentals` (`class_session_id`) e `experimental_reschedules` (`from_session_id`/`to_session_id`) | São todas as FKs que apontam para `class_sessions`; qualquer uma delas é histórico de alguém | y |
| Escopo da limpeza | Só as ocorrências futuras que esta edição cancelou; resíduo de edições anteriores fica no banco | Decisão do usuário: "não, só daqui pra frente" | y |
| Data de corte | Nunca apagar sessão anterior ao dia da edição | O passado é histórico mesmo sem vínculo; a edição só cancela `session_date >= hoje` | y |
| Ocorrência `BLOQUEADA` da grade antiga | Entra na mesma regra: cai para `CANCELADA` e, sem histórico, é apagada | Hoje ela já é fechada na edição (AD-027); sem apagar, vira resíduo igual | y |
| Texto do feedback da tela | "Turma atualizada. N ocorrências da grade antiga removidas, M canceladas com histórico e K créditos gerados." | Mostra o que saiu e o que ficou; o admin precisa saber que alunas foram afetadas | n |

**Open questions:** none.

---

## User Stories

### P1: Edição de dia/horário sem resíduo na grade ⭐ MVP

**User Story**: Como administradora, quero que editar o dia ou o horário de uma
turma remova as ocorrências futuras da grade antiga que não têm ninguém, para
que a agenda não acumule aulas canceladas que nunca existiram de verdade.

**Why P1**: Hoje toda edição deixa uma trilha de `CANCELADA` que dura para
sempre e aparece nas três visualizações da grade.

**Acceptance Criteria**:

1. WHEN a edição muda o dia ou o horário e cancela uma ocorrência futura da
   grade antiga sem reserva, crédito, experimental nem reagendamento THEN o
   sistema SHALL apagar essa sessão de `class_sessions` na mesma edição. <!-- event-driven -->
2. WHEN uma ocorrência futura da grade antiga tem ao menos uma reserva, um
   crédito, uma experimental ou um reagendamento THEN o sistema SHALL
   mantê-la com status `CANCELADA` e não apagá-la. <!-- event-driven -->
3. The system SHALL not delete any booking, credit, experimental or reschedule
   record while cleaning the old schedule. <!-- ubiquitous -->
4. The system SHALL never delete a session dated before the day of the edit. <!-- ubiquitous -->
5. WHEN uma ocorrência futura da grade antiga está `BLOQUEADA` e não tem
   histórico THEN o sistema SHALL apagá-la, sem gerar crédito de estúdio. <!-- event-driven -->
6. WHEN a edição termina THEN o resumo devolvido ao admin SHALL informar
   quantas ocorrências foram apagadas, quantas ficaram canceladas com histórico
   e quantos créditos foram gerados. <!-- event-driven -->
7. WHEN o admin edita só o horário de uma turma e as ocorrências futuras não
   têm histórico THEN a próxima leitura da grade SHALL mostrar essas datas
   `AGENDADA` com o novo horário da turma. <!-- event-driven -->

**Independent Test**: numa turma de teste com uma ocorrência futura vazia e uma
com reserva, editar o dia e conferir no banco que a vazia sumiu, a com reserva
ficou `CANCELADA`, nenhuma reserva foi apagada e o resumo contou 1 remoção, 1
cancelamento com histórico e N créditos.

---

## Edge Cases

- IF a ocorrência futura da grade antiga já está `CANCELADA` antes da edição
  (resíduo de uma edição anterior, fora do escopo da limpeza) THEN o sistema
  SHALL mantê-la como está. <!-- unwanted-behavior -->
- IF a turma é editada de volta para o dia original antes de qualquer leitura da
  grade THEN o sistema SHALL recriar as datas como `AGENDADA`, porque as linhas
  apagadas não existem mais. <!-- unwanted-behavior -->
- IF a ocorrência antiga está no passado THEN o sistema SHALL mantê-la, com ou
  sem histórico. <!-- unwanted-behavior -->

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| EDIT-01 | P1: Edição sem resíduo | Design | Pending |
| EDIT-02 | P1: Edição sem resíduo | Design | Pending |
| EDIT-03 | P1: Edição sem resíduo | Design | Pending |
| EDIT-04 | P1: Edição sem resíduo | Design | Pending |
| EDIT-05 | P1: Edição sem resíduo | Design | Pending |
| EDIT-06 | P1: Edição sem resíduo | Design | Pending |
| EDIT-07 | P1: Edição sem resíduo | Design | Pending |
| EDIT-08 | Edge: resíduo pré-existente | Design | Pending |
| EDIT-09 | Edge: volta ao dia original | Design | Pending |
| EDIT-10 | Edge: ocorrência passada | Design | Pending |

**Coverage:** 10 total, 0 mapeados a tasks, 10 não mapeados (tasks ainda não
escritas).

---

## Sources

- Pedido do usuário (2026-12-10): apagar ou filtrar as sessões futuras de slots
  editados, mantendo as que têm histórico e o comportamento da edição só de
  horário.
- AD-013/AD-017 (edição de dia/horário cancela as ocorrências futuras antigas e
  gera crédito por aluna fixa afetada) e AD-027 (ocorrência bloqueada fecha).
- CAL-08 (ocorrência `CANCELADA` continua visível na grade) e TURM-15/TURM-16
  (o resumo da edição informa ocorrências canceladas e créditos).

---

## Success Criteria

- [ ] Editar uma turma sem participantes não deixa nenhuma linha `CANCELADA`
      futura da grade antiga para o slot.
- [ ] Editar uma turma com participantes deixa `CANCELADA` só as ocorrências que
      tinham vínculo, com as reservas canceladas e os créditos gerados intactos.
- [ ] Editar só o horário mantém as aulas futuras na grade, `AGENDADA` no novo
      horário, quando não havia ninguém.
- [ ] Suíte de testes, build e lint verdes, sem enfraquecer nenhum teste
      existente.
