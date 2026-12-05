# Aviso de Falta em Reservas Specification

**Approved**: 2026-12-04 - user: "pode seguir"
**Approved**: 2026-12-05 - user: "pode lançar o verifier independente"

## Problem Statement

A administração registra aviso de não comparecimento apenas para alunas fixas. Reservas de reposição e experimentais de alunas cadastradas não possuem esse fluxo na grade, impedindo liberar a vaga e aplicar as consequências corretas aos créditos.

A feature permite o aviso antes do início da aula. Na reposição, ela devolve ou cancela o crédito original conforme a regra de 24 horas. Na experimental cadastrada, ela sempre gera um novo crédito de reposição. Os dois avisos podem ser retirados antes do início quando a vaga e o crédito ainda puderem ser restaurados.

## Goals

- [ ] Registrar aviso administrativo para reservas `MAKEUP` e `EXPERIMENTAL` pelo seletor atual da grade
- [ ] Liberar a vaga imediatamente após o aviso
- [ ] Devolver ou cancelar o mesmo crédito da reposição sem alterar seu vencimento
- [ ] Gerar crédito de reposição para experimental cadastrada em qualquer antecedência antes do início
- [ ] Retirar os novos avisos com restauração transacional da reserva e do crédito
- [ ] Permitir que alunas `EXPERIMENTAL` sejam selecionadas no agendamento manual e na consulta de créditos
- [ ] Preservar os fluxos atuais de fixas e de experimentais públicas

## Out of Scope

| Feature | Reason |
| --- | --- |
| Alterar cancelamento e reagendamento da solicitação pública de experimental | Ela não possui aluna cadastrada para receber o crédito e já tem fluxo próprio |
| Aviso depois do início da reposição ou experimental cadastrada | Decisão do usuário: somente antes do início |
| Autoatendimento na área da aluna | Continua em feature separada |
| Alterar regra, retirada ou vencimento dos avisos de alunas fixas | Evitar regressão em comportamento já aprovado |
| Converter automaticamente a aluna experimental após gerar ou usar crédito | Não faz parte do pedido |
| Retirar aviso com aula lotada ou crédito já reutilizado | A retirada é recusada sem alterar dados |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Fluxo de experimental | Somente reserva `EXPERIMENTAL` de aluna cadastrada; a solicitação pública não muda | O crédito precisa pertencer a uma aluna e a solicitação pública já mantém direito de reagendamento | y |
| Crédito da reposição com 24h ou mais | O mesmo crédito volta a `DISPONIVEL` com o vencimento original | Decisão do usuário e PRD 6.5 | y |
| Crédito da reposição com menos de 24h | O mesmo crédito fica `CANCELADO`, sem criar outro | Decisão do usuário e PRD 6.5 | y |
| Status do aviso da reposição | `CANCELADA` com 24h ou mais e `FALTA` abaixo disso | Mantém a distinção já usada pelo aviso fixo | y |
| Crédito da experimental | Sempre gerado quando o aviso ocorre antes do início | Decisão do usuário | y |
| Status do aviso da experimental | Sempre `CANCELADA`, inclusive abaixo de 24h | Decisão explícita do usuário | y |
| Uso do crédito da experimental | Crédito normal de reposição, inclusive em outra modalidade | Decisão do usuário e regras atuais de reposição | y |
| Vencimento do crédito da experimental | 23:59:59.999 do 30º dia após a aula perdida, em America/Sao_Paulo | Decisão do usuário, alinhada à AD-047 | y |
| Origem do crédito da experimental | Nova origem `CANCELAMENTO_AULA_EXPERIMENTAL` | Distingue a origem na auditoria sem classificá-la como aula fixa | y |
| Limite do aviso | Antes do início; no instante inicial ou depois dele a ação é recusada | Decisão do usuário | y |
| Retirada dos novos avisos | Permitida antes do início para reposição e experimental | Decisão do usuário | y |
| Retirada da reposição com crédito reutilizado | Recusada sem alterar nada | A outra reposição precisa ser resolvida antes | y |
| Retirada sem vaga | Recusada sem alterar nada | A capacidade da turma não pode ser excedida | y |
| Controle na grade | Seletor atual “Avisar que não vou”, ampliado por participante e vínculo | Decisão do usuário | y |
| Aluna `EXPERIMENTAL` nas telas | Incluída no agendamento manual e em `/creditos`; horário fixo mantém suas regras | Necessário para o fluxo completo | y |
| Reservas de reposição já existentes | A referência ao crédito usado precisa ser recuperada na migração quando o vínculo atual permitir | O novo aviso e a retirada dependem do crédito original | y |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Aviso de não comparecimento da reposição ⭐ MVP

**User Story**: Como admin, quero registrar que uma aluna não comparecerá à reposição para liberar a vaga e aplicar a consequência correta ao crédito usado.

**Why P1**: A vaga e o crédito da reposição ficam presos sem esse fluxo.

**Acceptance Criteria**:

1. WHEN o admin registra o aviso de uma reposição `ATIVA` com 24 horas ou mais de antecedência THEN o sistema SHALL alterar a reserva para `CANCELADA` e liberar sua vaga (AVR-01) <!-- event-driven -->
2. WHEN o aviso da reposição ocorre com 24 horas ou mais de antecedência THEN o sistema SHALL devolver o mesmo crédito original para `DISPONIVEL`, preservando seu identificador e seu vencimento original (AVR-02) <!-- event-driven -->
3. WHEN o admin registra o aviso de uma reposição `ATIVA` com menos de 24 horas, incluindo 23h59, THEN o sistema SHALL alterar a reserva para `FALTA` e liberar sua vaga (AVR-03) <!-- event-driven -->
4. WHEN o aviso da reposição ocorre com menos de 24 horas THEN o sistema SHALL alterar o mesmo crédito original para `CANCELADO`, preservando seu vencimento e sem gerar outro crédito (AVR-04) <!-- event-driven -->
5. IF a reserva não existe, não é `MAKEUP`, não está `ATIVA` ou não possui o crédito original identificável THEN o sistema SHALL recusar o aviso sem alterar reserva, ocupação ou créditos (AVR-05) <!-- unwanted-behavior -->
6. IF a ocorrência está cancelada ou bloqueada, ou seu horário de início já chegou THEN o sistema SHALL recusar o aviso sem alterar nenhum registro (AVR-06) <!-- unwanted-behavior -->
7. WHEN o aviso da reposição termina THEN o sistema SHALL registrar as movimentações do crédito com estado anterior, novo estado, motivo, responsável e horário (AVR-07) <!-- event-driven -->

**Independent Test**: agendar uma reposição, registrar o aviso com 24h e conferir a vaga liberada e o mesmo crédito disponível com o vencimento original. Repetir com 23h59 e conferir falta e o mesmo crédito cancelado.

---

### P1: Aviso de não comparecimento da experimental cadastrada ⭐ MVP

**User Story**: Como admin, quero registrar o aviso de uma experimental cadastrada para liberar a vaga e dar a ela uma nova oportunidade de reposição.

**Why P1**: A experimental cadastrada não possui hoje consequência de crédito nem aviso pela grade.

**Acceptance Criteria**:

1. WHEN o admin registra o aviso de uma reserva `EXPERIMENTAL` ativa antes do início THEN o sistema SHALL alterar a reserva para `CANCELADA` e liberar sua vaga, independentemente da antecedência (AVR-08) <!-- event-driven -->
2. WHEN o aviso da experimental cadastrada é confirmado THEN o sistema SHALL gerar exatamente um crédito para a mesma aluna, com origem `CANCELAMENTO_AULA_EXPERIMENTAL` e status `DISPONIVEL` (AVR-09) <!-- event-driven -->
3. WHEN o crédito da experimental é gerado THEN o sistema SHALL definir seu vencimento para 23:59:59.999 do 30º dia após a data da aula perdida, em America/Sao_Paulo (AVR-10) <!-- event-driven -->
4. The system SHALL permitir que o crédito da experimental seja utilizado como crédito normal de reposição, inclusive em outra modalidade, respeitando as regras já existentes de agendamento (AVR-11) <!-- ubiquitous -->
5. WHEN avisos repetidos ou concorrentes são enviados para a mesma reserva experimental THEN o sistema SHALL aceitar no máximo um e impedir créditos duplicados (AVR-12) <!-- event-driven -->
6. IF a reserva não existe, não é `EXPERIMENTAL`, não está ativa, a ocorrência está cancelada ou bloqueada, ou o início já chegou THEN o sistema SHALL recusar sem liberar vaga nem gerar crédito (AVR-13) <!-- unwanted-behavior -->
7. WHEN o crédito da experimental é gerado THEN o sistema SHALL registrar sua concessão e vinculá-lo à reserva experimental de origem (AVR-14) <!-- event-driven -->

**Independent Test**: criar uma reserva `EXPERIMENTAL`, registrar avisos com 24h e 23h59 e conferir `CANCELADA`, vaga liberada e um crédito com a origem e o vencimento definidos. Usar esse crédito em uma reposição de outra modalidade.

---

### P1: Operação pela grade e acesso aos créditos ⭐ MVP

**User Story**: Como admin, quero escolher qualquer participante elegível no seletor atual e visualizar claramente o resultado do aviso.

**Why P1**: Sem a vertical de interface, as regras novas continuam inacessíveis na operação diária.

**Acceptance Criteria**:

1. WHEN o admin abre o seletor “Avisar que não vou” THEN o sistema SHALL listar as fixas atuais e as reservas ativas `MAKEUP` e `EXPERIMENTAL` de alunas cadastradas, identificando nome e tipo de vínculo (AVR-15) <!-- event-driven -->
2. The system SHALL NOT incluir solicitações públicas de experimental sem `studentId` nesse seletor (AVR-16) <!-- ubiquitous -->
3. WHEN o admin confirma o aviso THEN o sistema SHALL escolher a regra pelo tipo persistido da reserva, sem confiar em um tipo informado pelo navegador (AVR-17) <!-- event-driven -->
4. WHEN o aviso é concluído THEN a grade SHALL remover a pessoa dos participantes ativos e apresentar o aviso com nome, tipo, status e consequência do crédito (AVR-18) <!-- event-driven -->
5. WHEN uma aluna possui status `EXPERIMENTAL` THEN o sistema SHALL permitir sua seleção no agendamento manual e sua consulta em `/creditos`, assim como já ocorre para alunas `ATIVO` (AVR-19) <!-- event-driven -->
6. IF não houver participante elegível para aviso THEN o seletor SHALL apresentar estado vazio e impedir o envio (AVR-20) <!-- unwanted-behavior -->
7. WHEN uma action administrativa desta feature é chamada sem sessão de ADMIN THEN o sistema SHALL recusar a operação (AVR-21) <!-- event-driven -->
8. The system SHALL manter inalterados o agendamento de horário fixo, o aviso das fixas e o fluxo da experimental pública (AVR-22) <!-- ubiquitous -->

**Independent Test**: abrir uma ocorrência com fixa, reposição, experimental cadastrada e experimental pública. O seletor mostra somente as três primeiras com seus vínculos. Registrar cada aviso e conferir o feedback. Abrir uma aluna `EXPERIMENTAL` em `/creditos`.

---

### P1: Retirada dos novos avisos ⭐ MVP

**User Story**: Como admin, quero retirar um aviso feito por engano para restaurar a participação e o crédito sem criar inconsistências.

**Why P1**: Um erro de operação não pode deixar a aluna fora da aula nem alterar seu crédito sem caminho de correção.

**Acceptance Criteria**:

1. WHEN o admin retira um aviso de reposição antes do início, com vaga disponível e sem reutilização do crédito THEN o sistema SHALL restaurar a reserva para `ATIVA` e o mesmo crédito original para `RESERVADO`, mantendo seu vencimento e seu vínculo com essa reserva (AVR-23) <!-- event-driven -->
2. WHEN o admin retira um aviso de experimental antes do início e com vaga disponível THEN o sistema SHALL restaurar a reserva para `ATIVA` e apagar o crédito gerado pelo aviso e suas transações, desde que ele não esteja reservado nem utilizado (AVR-24) <!-- event-driven -->
3. IF o crédito original da reposição foi reutilizado em outra reserva THEN o sistema SHALL recusar a retirada sem alterar avisos, reservas, ocupação ou créditos (AVR-25) <!-- unwanted-behavior -->
4. IF o crédito gerado pela experimental está `RESERVADO` ou `UTILIZADO` THEN o sistema SHALL recusar a retirada sem alterar nenhum registro (AVR-26) <!-- unwanted-behavior -->
5. IF outra pessoa ocupou a vaga liberada THEN o sistema SHALL recusar a retirada sem alterar nenhum registro (AVR-27) <!-- unwanted-behavior -->
6. IF a aula já começou, a ocorrência está cancelada ou o registro não é um aviso da aluna THEN o sistema SHALL recusar a retirada sem alterar nenhum registro (AVR-28) <!-- unwanted-behavior -->
7. WHEN a retirada é concluída THEN a grade SHALL remover o aviso, mostrar novamente a participante ativa e apresentar feedback de sucesso (AVR-29) <!-- event-driven -->
8. The system SHALL executar aviso e retirada em transações com bloqueios que impeçam dupla devolução, dupla concessão, dupla retirada ou restauração acima da capacidade (AVR-30) <!-- ubiquitous -->

**Independent Test**: retirar cada aviso antes do início e conferir participante, vaga e crédito restaurados. Repetir com crédito reutilizado, crédito experimental reservado e turma lotada; todas as retiradas são recusadas sem efeitos parciais.

---

## Edge Cases

- IF a reposição é avisada com exatamente 24 horas THEN o sistema SHALL registrar `CANCELADA` e devolver o mesmo crédito (AVR-01, AVR-02).
- IF a reposição é avisada com 23h59 THEN o sistema SHALL registrar `FALTA` e cancelar o mesmo crédito (AVR-03, AVR-04).
- IF a experimental é avisada com 24 horas ou 23h59 THEN o sistema SHALL registrar `CANCELADA` e gerar crédito nos dois casos (AVR-08, AVR-09).
- WHEN o crédito experimental é usado antes da aula perdida THEN o sistema SHALL exigir que a reposição aconteça até o vencimento (AVR-10, AVR-11).
- IF a retirada concorre com uma nova reserva pela última vaga THEN o sistema SHALL permitir somente uma das operações (AVR-27, AVR-30).
- IF uma reserva de reposição já existia antes desta feature THEN o sistema SHALL recuperar o vínculo com o crédito usado antes de permitir o novo aviso (AVR-05).

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| AVR-01 | P1: Aviso da reposição | Tasks | Implementing |
| AVR-02 | P1: Aviso da reposição | Tasks | Implementing |
| AVR-03 | P1: Aviso da reposição | Tasks | Implementing |
| AVR-04 | P1: Aviso da reposição | Tasks | Implementing |
| AVR-05 | P1: Aviso da reposição | Tasks | Implementing |
| AVR-06 | P1: Aviso da reposição | Tasks | Implementing |
| AVR-07 | P1: Aviso da reposição | Tasks | Implementing |
| AVR-08 | P1: Aviso da experimental | Tasks | Implementing |
| AVR-09 | P1: Aviso da experimental | Tasks | Implementing |
| AVR-10 | P1: Aviso da experimental | Tasks | Implementing |
| AVR-11 | P1: Aviso da experimental | Tasks | Implementing |
| AVR-12 | P1: Aviso da experimental | Tasks | Implementing |
| AVR-13 | P1: Aviso da experimental | Tasks | Implementing |
| AVR-14 | P1: Aviso da experimental | Tasks | Implementing |
| AVR-15 | P1: Grade e créditos | Tasks | Implementing |
| AVR-16 | P1: Grade e créditos | Tasks | Implementing |
| AVR-17 | P1: Grade e créditos | Tasks | Implementing |
| AVR-18 | P1: Grade e créditos | Tasks | Implementing |
| AVR-19 | P1: Grade e créditos | Tasks | Implementing |
| AVR-20 | P1: Grade e créditos | Tasks | Implementing |
| AVR-21 | P1: Grade e créditos | Tasks | Implementing |
| AVR-22 | P1: Grade e créditos | Tasks | Implementing |
| AVR-23 | P1: Retirada dos avisos | Tasks | Implementing |
| AVR-24 | P1: Retirada dos avisos | Tasks | Implementing |
| AVR-25 | P1: Retirada dos avisos | Tasks | Implementing |
| AVR-26 | P1: Retirada dos avisos | Tasks | Implementing |
| AVR-27 | P1: Retirada dos avisos | Tasks | Implementing |
| AVR-28 | P1: Retirada dos avisos | Tasks | Implementing |
| AVR-29 | P1: Retirada dos avisos | Tasks | Implementing |
| AVR-30 | P1: Retirada dos avisos | Tasks | Implementing |

**Coverage:** 30 total, 30 mapped to tasks (T1-T11), 0 unmapped.

---

## Differences from the source

| Source shows | Product shows | Confirmed |
| --- | --- | --- |
| PRD 6.2 lista três origens de crédito | A origem `CANCELAMENTO_AULA_EXPERIMENTAL` é adicionada para auditar o novo crédito | y - AD-050 |
| PRD 8.5 mantém direito à experimental somente com 24h ou mais e encerra o direito abaixo disso | Essa regra permanece na experimental pública; a reserva experimental de aluna cadastrada sempre gera crédito de reposição quando avisada antes do início | y - AD-050 |

## Sources

- Pedido do usuário (2026-12-04): avisar falta de reposição e experimental, devolver o crédito original da reposição com a mesma validade e gerar crédito para a experimental cadastrada.
- Respostas do usuário (2026-12-04): escopo, regras de 24h, crédito experimental sempre gerado, status `CANCELADA`, retirada, limites de início, vaga e reutilização, seletor atual e inclusão da aluna experimental nas telas.
- `PRD.md.txt` - binding - seções 6.2 a 6.6 (créditos e cancelamento de reposição), 8.5 (experimental pública), 12 (entidades), 13 (validação no servidor e transações) e 15 (aceites de crédito).
- `.specs/STATE.md` - AD-007, AD-008, AD-012, AD-018 a AD-026, AD-035, AD-039, AD-047, AD-048 e AD-050.
- `src/modules/credits/services/cancellations.ts` - fluxo fixo e retirada existente.
- `src/modules/credits/services/makeups.ts` - regra existente de cancelamento da reposição sem action administrativa.
- `src/modules/experimentals/services/experimentals.ts` - fluxo separado da experimental pública.
- Sem captures: a feature não veio com design de tela; vale o design system e o admin mobile-first atuais.

---

## Success Criteria

- [ ] A admin registra os dois novos tipos de aviso pelo seletor atual
- [ ] Os cenários de 24h, 23h59, devolução, cancelamento e geração experimental têm testes de integração
- [ ] A retirada restaura reserva e crédito sem alterar vencimento e sem exceder capacidade
- [ ] Operações repetidas ou concorrentes não duplicam crédito nem mudanças de estado
- [ ] Alunas `EXPERIMENTAL` conseguem agendar e consultar créditos pela interface
- [ ] Fluxos de fixas e experimentais públicas permanecem cobertos pelos testes atuais
- [ ] Suite completa, build e lint passam
