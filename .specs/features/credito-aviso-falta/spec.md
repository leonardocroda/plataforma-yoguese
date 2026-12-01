# Crédito do Aviso de Falta Specification

**Approved**: 2026-11-30 - user: "Aprovar o spec"

## Problem Statement

O crédito gerado quando um aluno fixo avisa que não vai em uma aula vence 30
dias depois do aviso, e não 30 dias depois da aula que ele vai perder. Com
isso, um aviso dado com muita antecedência pode gerar um crédito que vence
antes da própria aula, e um aviso dado perto da aula gera um crédito com
validade menor do que a regra de negócio pretende. Além disso, um aviso
registrado por engano não pode ser retirado: o aluno continua fora da aula e,
quando o aviso gerou crédito, o crédito também fica no sistema.

## Goals

- [ ] O crédito de `CANCELAMENTO_AULA_FIXA` passa a vencer no fim do 30º dia
      após a data da aula perdida, no fuso America/Sao_Paulo.
- [ ] A aula de reposição só pode acontecer até o vencimento do crédito, mesmo
      que a reserva seja feita antes.
- [ ] O admin consegue retirar um aviso registrado por engano, antes do início
      da aula, e o aluno volta a ocupar a vaga.
- [ ] Créditos de aviso já existentes não são recalculados.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Recalcular o vencimento dos créditos `CANCELAMENTO_AULA_FIXA` já gravados | Decisão do usuário: a correção vale só para novos avisos |
| Retirar aviso depois do início da aula | Decisão do usuário: a partir do início da aula o aviso vira histórico |
| Retirar aviso quando o crédito já está `RESERVADO` ou `UTILIZADO` | Decisão do usuário: o admin precisa resolver a reposição antes |
| Retirar cancelamento feito pelo estúdio | O cancelamento do estúdio não é um aviso do aluno e tem outra origem de crédito |
| Botão de aviso/retirada na área do aluno | A área do aluno continua fora do escopo (AD-016); a ação fica na grade do admin |
| Alterar a validade de créditos `CANCELAMENTO_ESTUDIO` e `CONCESSAO_MANUAL` | Continuam com 30 dias a partir da geração (PRD 6.3 e 7.3) |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Instante de vencimento do crédito de aviso | 23:59:59.999 do 30º dia após a data da aula, no fuso America/Sao_Paulo | Decisão do usuário: "fim do 30º dia" e a validade serve para fazer a aula até esse momento | y |
| Aula de reposição posterior ao vencimento | Recusada no agendamento, mesmo que a reserva seja feita antes do vencimento | Decisão do usuário: a aula precisa acontecer até o vencimento, não basta usar o crédito antes | y |
| Créditos de aviso já existentes | Não são recalculados; a regra nova vale só para novos avisos | Decisão do usuário: "Só para novos avisos" | y |
| O que a retirada apaga | O registro `BOOKING` FIXED do aviso, o crédito gerado e as transações desse crédito | Decisão do usuário: "apagar como se nunca tivesse existido" | y |
| Retirada com crédito reservado ou utilizado | Recusada; o aviso, o crédito e a reposição ficam intactos | Decisão do usuário: "Recusar a retirada" | y |
| Prazo da retirada | Até o início da aula; a partir do início, recusada | Decisão do usuário: "Até o início da aula" | y |
| Onde a retirada aparece | No painel da ocorrência em `/grade`, junto de cada aviso | Decisão do usuário: "Na grade, junto do aviso" | y |
| Avisos que podem ser retirados | Somente registros `FIXED` com status `CANCELADA` ou `FALTA` e `cancelled_by = ALUNO` | Cancelamento do estúdio tem outra origem e não é um aviso do aluno | n |
| Crédito já `CANCELADO` no momento da retirada | É apagado junto com o aviso, sem devolução | O crédito já está inativo; a retirada remove o registro do aviso por inteiro | n |
| Como o aluno volta à aula | O registro `BOOKING` do aviso é apagado e o aluno volta a contar pelo vínculo fixo ativo | A presença do fixo é derivada do `FIXED_ENROLLMENT` (AD-008); apagar o aviso devolve o estado anterior | y |
| Novo aviso depois de uma retirada | Gera um novo crédito normalmente, porque o crédito anterior foi apagado | Decisão do usuário: apagar como se nunca tivesse existido | y |
| Créditos `CANCELAMENTO_ESTUDIO` e `CONCESSAO_MANUAL` | Continuam vencendo 30 dias após a geração | O pedido fala do crédito gerado pelo aviso do aluno; as outras origens seguem o PRD | n |
| Autenticação da retirada | A ação exige sessão de ADMIN, como as demais ações de crédito | Padrão existente (AUTH-01, PRD 13.3) | n |
| Atomicidade da retirada | A retirada roda em uma transação; qualquer recusa não altera o aviso nem o crédito | Estado do aviso e do crédito precisam mudar juntos | n |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Vencimento do crédito ancorado na aula perdida ⭐ MVP

**User Story**: Como admin, quero que o crédito do aviso vença 30 dias depois
da aula que o aluno vai perder, para que o aluno tenha o prazo cheio para
repor a aula, inclusive quando avisa com muita antecedência.

**Why P1**: É a regra central do crédito de aviso; sem ela o aluno pode perder
o crédito antes da própria aula ou ter menos de 30 dias para repor.

**Acceptance Criteria**:

1. WHEN um aviso de não comparecimento com 24h ou mais de antecedência é registrado THEN o sistema SHALL criar 1 crédito `CANCELAMENTO_AULA_FIXA` com vencimento às 23:59:59.999 do 30º dia após a data da aula perdida, no fuso America/Sao_Paulo <!-- event-driven --> (AVC-01)
2. WHEN o aviso é registrado mais de 30 dias antes da aula THEN o crédito SHALL continuar válido depois da data da aula e até o vencimento ancorado na aula <!-- event-driven --> (AVC-02)
3. IF a ocorrência escolhida para a reposição começar depois do vencimento do crédito THEN o sistema SHALL recusar o agendamento sem reservar o crédito e sem criar a reserva <!-- unwanted-behavior --> (AVC-03)
4. WHEN a ocorrência escolhida para a reposição começar no próprio dia do vencimento THEN o sistema SHALL aceitar o crédito, respeitadas as demais regras da reposição <!-- event-driven --> (AVC-04)
5. The system SHALL manter os créditos `CANCELAMENTO_ESTUDIO` e `CONCESSAO_MANUAL` vencendo 30 dias após a geração <!-- ubiquitous --> (AVC-05)
6. The system SHALL NOT alterar o vencimento dos créditos `CANCELAMENTO_AULA_FIXA` já gravados antes desta correção <!-- ubiquitous --> (AVC-06)

**Independent Test**: registrar um aviso com 40 dias de antecedência, conferir
que o crédito vence no fim do 30º dia após a aula (e não 30 dias após o aviso),
agendar uma reposição no próprio dia do vencimento e ver a confirmação, tentar
agendar outra no dia seguinte e ver a recusa.

---

### P1: Retirar aviso registrado por engano ⭐ MVP

**User Story**: Como admin, quero retirar um aviso de não comparecimento
registrado por engano, para que o aluno volte a ocupar a vaga na aula e o
crédito gerado por engano não fique no sistema.

**Why P1**: Sem a retirada, um erro de operação deixa o aluno fora da aula e,
quando há crédito, cria um direito que não deveria existir.

**Acceptance Criteria**:

1. WHEN o admin retira um aviso antes do início da aula THEN o sistema SHALL apagar o registro `BOOKING` FIXED do aviso e, quando o crédito gerado não estiver reservado nem utilizado, SHALL apagar também o crédito e as transações dele <!-- event-driven --> (AVC-07)
2. WHEN o aviso retirado não gerou crédito THEN o sistema SHALL apagar somente o registro do aviso e o aluno SHALL voltar a ocupar a vaga <!-- event-driven --> (AVC-08)
3. IF o crédito gerado pelo aviso estiver `RESERVADO` ou `UTILIZADO` THEN o sistema SHALL recusar a retirada sem alterar o aviso, o crédito ou a reposição <!-- unwanted-behavior --> (AVC-09)
4. IF a aula já tiver começado THEN o sistema SHALL recusar a retirada sem alterar nenhum registro <!-- unwanted-behavior --> (AVC-10)
5. IF a ocorrência estiver `CANCELADA` ou o registro não for um aviso do aluno THEN o sistema SHALL recusar a retirada sem alterar nenhum registro <!-- unwanted-behavior --> (AVC-11)
6. WHEN o admin retira o aviso na grade THEN o sistema SHALL remover o aviso do painel da ocorrência e SHALL mostrar o aluno novamente entre os fixos daquela aula <!-- event-driven --> (AVC-12)
7. IF a chamada da retirada não tiver sessão de ADMIN THEN o sistema SHALL recusar a operação <!-- unwanted-behavior --> (AVC-13)
8. The system SHALL executar a retirada em uma transação, de modo que uma recusa não altere o aviso, o crédito nem as transações <!-- ubiquitous --> (AVC-14)
9. WHEN um novo aviso é registrado para a mesma aula depois de uma retirada THEN o sistema SHALL gerar um novo crédito normalmente <!-- event-driven --> (AVC-15)

**Independent Test**: registrar um aviso com crédito, retirar pela grade e ver
o aluno de volta entre os fixos e o crédito fora da lista; registrar de novo e
ver um novo crédito; com um crédito já reservado numa reposição, tentar retirar
e ver a recusa.

---

## Edge Cases

- IF o aviso for registrado exatamente 30 dias antes da aula THEN o crédito SHALL vencer no fim do 30º dia após a aula, e não no dia do aviso (AVC-01)
- IF a reposição for marcada para o dia seguinte ao vencimento THEN o sistema SHALL recusar, mesmo que o agendamento aconteça antes do vencimento (AVC-03)
- IF o admin tentar retirar o aviso no exato instante de início da aula THEN o sistema SHALL recusar (AVC-10)
- IF o crédito do aviso já tiver sido cancelado manualmente THEN a retirada SHALL apagar o aviso e o crédito cancelado (AVC-07)
- IF duas retiradas do mesmo aviso correrem juntas THEN exatamente uma SHALL concluir e a outra SHALL ser recusada pela ausência do registro (AVC-14)
- IF o aluno não tiver mais vínculo fixo ativo cobrindo a aula no momento da retirada THEN o aviso SHALL ser apagado e o aluno SHALL voltar a contar apenas se o vínculo ainda cobrir a data (AVC-08)

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| AVC-01 | P1: Vencimento do crédito | - | Pending |
| AVC-02 | P1: Vencimento do crédito | - | Pending |
| AVC-03 | P1: Vencimento do crédito | - | Pending |
| AVC-04 | P1: Vencimento do crédito | - | Pending |
| AVC-05 | P1: Vencimento do crédito | - | Pending |
| AVC-06 | P1: Vencimento do crédito | - | Pending |
| AVC-07 | P1: Retirar aviso | - | Pending |
| AVC-08 | P1: Retirar aviso | - | Pending |
| AVC-09 | P1: Retirar aviso | - | Pending |
| AVC-10 | P1: Retirar aviso | - | Pending |
| AVC-11 | P1: Retirar aviso | - | Pending |
| AVC-12 | P1: Retirar aviso | - | Pending |
| AVC-13 | P1: Retirar aviso | - | Pending |
| AVC-14 | P1: Retirar aviso | - | Pending |
| AVC-15 | P1: Retirar aviso | - | Pending |

**Coverage:** 15 total, 15 mapped to tasks, 0 unmapped.

---

## Design (inline)

Nenhuma migration: o schema atual já guarda `expires_at`, e a correção não
recalcula linhas existentes.

### Domínio (`src/modules/credits/domain/credit-rules.ts`)

- `absenceCreditExpiresAt(sessionDate)`: fim do 30º dia após `sessionDate`, no
  fuso do estúdio (23:59:59.999).
- `isCreditValidForOccurrence(expiresAt, sessionDate, startTime)`: o início da
  ocorrência de reposição é menor ou igual a `expiresAt`.
- `isCreditValidForDate(expiresAt, date)`: a data da ocorrência é menor ou
  igual à data do vencimento, para a elegibilidade por data.
- `creditExpiresAt(generatedAt)` continua sendo a regra das origens
  `CANCELAMENTO_ESTUDIO` e `CONCESSAO_MANUAL`.

### Serviços

- `grantCredit` aceita `expiresAt` opcional; sem ele, mantém geração + 30 dias.
- `registerNonAttendance` passa o vencimento ancorado na data da aula.
- `createBooking` valida, depois de travar o crédito, se a ocorrência de
  reposição começa até o vencimento; recusa sem reservar quando não.
- `getMakeupEligibility` considera válidos apenas os créditos cujo vencimento
  cobre a data consultada.
- `withdrawNonAttendance` (novo, em `cancellations.ts`): trava o aviso, valida
  os guardas, apaga as transações do crédito, o crédito e o registro FIXED.
  Retorna o aluno, a ocorrência e se havia crédito removido.

### Ações e tela

- `withdrawNonAttendanceAction({ bookingId })` em `credits/actions.ts`, com
  `requireAdminSession`.
- Em `/grade`, cada aviso do painel ganha o botão "Retirar aviso" (somente em
  datas futuras e antes do início da aula); o sucesso atualiza o painel.

### Concorrência e integridade

- A retirada usa `SELECT ... FOR UPDATE` no `BOOKING` do aviso e roda em
  transação; a segunda chamada não encontra o registro e recusa.
- O crédito só é apagado quando o status persistido não é `RESERVADO` nem
  `UTILIZADO`; a checagem acontece dentro da transação.
- Apagar o crédito libera o índice único de origem, permitindo um novo aviso
  para a mesma aula depois da retirada.

---

## Differences from the source

| Source shows | Product shows | Confirmed |
| --- | --- | --- |
| PRD 6.1: "Definir vencimento para 30 dias após a geração" | Crédito de `CANCELAMENTO_AULA_FIXA` vence no fim do 30º dia após a data da aula perdida | y - AD-047 |
| PRD 6.4: não diz que a aula de reposição precisa acontecer antes do vencimento | A ocorrência de reposição precisa começar até o vencimento do crédito, mesmo que a reserva seja feita antes | y - AD-047 |
| PRD 6.1: não prevê retirar um aviso depois de registrado | O admin pode retirar o aviso antes do início da aula; o registro e o crédito não utilizado são apagados | y - AD-048 |

## Sources

- `PRD.md.txt` - binding - seções 6.1 (aviso de não comparecimento, regra de 24h, crédito automático), 6.3 (validade de 30 dias), 6.4 (agendamento de reposição), 6.6 (administração de créditos), 7.3 (cancelamento pelo estúdio) e 15 (critérios de aceitação de créditos).
- Pedido do usuário (2026-11-30): "quando um aluno avisa que não vai em uma aula, o crédito é gerado com validade de 30 dias, mas esses 30 dias atualmente estão sendo contados a partir da data do aviso, quando na verdade deveriam ser contados a partir da data da aula onde o aluno vai precisar faltar, mas ele pode usar antes da aula tambem, os 30 dias a partir da aula que ele faltou seria a validade maxima do credito. além disso, quando avisa por engano que o aluno não vai, atualmente não tem como retirar esse aviso e o aluno voltar a ficar agendado na aula."
- `.specs/features/core-creditos-cancelamentos/spec.md` - regras e vocabulário do módulo de créditos (CRD-01..CRD-47).
- `.specs/STATE.md` - AD-007 (expiração na leitura), AD-008 (fixos derivados de `FIXED_ENROLLMENTS`), AD-016 (escopo da UI), AD-022 (aviso no status da reserva), AD-023 (admin registra o aviso), AD-047 e AD-048.

---

## Success Criteria

- [ ] Um aviso com 40 dias de antecedência gera crédito que continua válido depois da aula e vence no fim do 30º dia após ela
- [ ] Uma reposição marcada para depois do vencimento é recusada sem reservar o crédito
- [ ] Uma reposição marcada para o próprio dia do vencimento é aceita
- [ ] Retirar um aviso com crédito disponível devolve o aluno à turma e remove o crédito
- [ ] Retirar um aviso sem crédito devolve o aluno à turma
- [ ] Retirar um aviso com crédito reservado ou utilizado é recusado sem alterar nada
- [ ] Créditos de aviso já gravados mantêm o vencimento original
- [ ] Créditos de estúdio e manuais continuam vencendo 30 dias após a geração
- [ ] A suíte inteira, o build e o lint passam
