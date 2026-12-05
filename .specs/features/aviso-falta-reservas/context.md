# Aviso de Falta em Reservas Context

**Gathered:** 2026-12-04
**Spec:** `.specs/features/aviso-falta-reservas/spec.md`
**Status:** Design approved; tasks drafted

---

## Feature Boundary

Registrar e retirar avisos de não comparecimento de reservas `MAKEUP` e `EXPERIMENTAL` de alunas cadastradas pela grade administrativa. A reposição movimenta o crédito original. A experimental recebe um crédito novo de reposição. A experimental pública e o fluxo das fixas não mudam.

---

## Implementation Decisions

### Escopo da experimental

- O usuário escolheu “Aluna cadastrada”: a feature cobre a reserva `EXPERIMENTAL` da grade ligada a uma aluna.
- A solicitação pública em `experimentals` mantém cancelamento e reagendamento atuais.
- O usuário escolheu incluir alunas com status `EXPERIMENTAL` no agendamento manual e em `/creditos`.
- Horário fixo continua seguindo as regras atuais de plano e vínculo.

### Aviso da reposição

- O usuário escolheu “Manter regra de 24h”.
- Com 24h ou mais: reserva `CANCELADA`, vaga liberada e o mesmo crédito original `DISPONIVEL` com o vencimento original.
- Com menos de 24h: reserva `FALTA`, vaga liberada e o mesmo crédito original `CANCELADO`.
- Nenhum aviso de reposição cria crédito novo.
- O aviso vale somente antes do início. O usuário escolheu “Antes do início”.

### Aviso da experimental cadastrada

- O usuário escolheu “Sempre gerar reposição”: qualquer aviso antes do início gera um crédito de reposição.
- O usuário escolheu “Sempre cancelamento”: a reserva fica `CANCELADA` com qualquer antecedência.
- O crédito vence no fim do 30º dia após a aula perdida, no fuso do estúdio.
- O crédito pode ser usado em reposição de qualquer modalidade, seguindo as regras atuais.
- A origem `CANCELAMENTO_AULA_EXPERIMENTAL` diferencia esse crédito na auditoria.

### Retirada dos avisos

- O usuário escolheu “Sim, mesma retirada” para reposição e experimental.
- A retirada somente ocorre antes do início e com vaga disponível.
- Na reposição, a reserva volta a `ATIVA` e o mesmo crédito volta a `RESERVADO` com o vencimento original.
- Se o crédito da reposição foi reutilizado, o usuário escolheu “Recusar a retirada”.
- Na experimental, a reserva volta a `ATIVA`, e o crédito gerado e suas transações são apagados se ele não estiver reservado nem utilizado.
- Crédito experimental `RESERVADO` ou `UTILIZADO` bloqueia a retirada.
- O usuário escolheu “Recusar sem vagas” se outra pessoa já ocupou a vaga liberada.

### Interação

- O usuário escolheu “No seletor atual”.
- O seletor “Avisar que não vou” passa a identificar fixa, reposição e experimental cadastrada.
- A experimental pública sem `studentId` não entra nesse seletor.
- Avisos e retiradas continuam no painel da ocorrência, com feedback e atualização dos participantes.

### Persistência do crédito original

- O usuário escolheu “Tabela de uso” no Design.
- `booking_credit_uses` preserva o vínculo histórico entre a reposição e o crédito que a agendou.
- `credits.used_booking_id` continua representando somente o uso atual.
- A alternativa `bookings.credit_id` foi descartada pela referência circular; reconstruir pela auditoria foi descartada pelo acoplamento.

### Agent's Discretion

Nenhuma decisão de produto foi delegada. Arquitetura, migração, interfaces e bloqueios transacionais serão definidos no Design sem alterar as regras aprovadas.

### Declined / Undiscussed Gray Areas → Assumptions

Nenhuma. As decisões de produto identificadas foram respondidas e a spec foi aprovada com “pode seguir”.

---

## Specific References

- Manter o seletor atual “Avisar que não vou”.
- Manter o painel de avisos e a retirada junto da ocorrência.
- Preservar o admin mobile-first e os padrões atuais de feedback.

---

## Deferred Ideas

- Aviso e retirada pela área da aluna.
- Unificação dos dois modelos de experimental.
- Registro retroativo de falta de reposição ou experimental cadastrada depois do início.
