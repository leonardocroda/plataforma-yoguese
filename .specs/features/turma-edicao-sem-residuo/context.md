# Turma Edicao Sem Residuo Context

**Gathered:** 2026-12-10
**Spec:** `.specs/features/turma-edicao-sem-residuo/spec.md`
**Status:** Ready for spec approval

---

## Feature Boundary

Editar o dia ou o horario de uma turma nao deixa ocorrencias futuras vazias da
grade antiga na grade como `CANCELADA` para sempre: as que nao tem historico sao
apagadas na propria edicao; as que tem historico continuam `CANCELADA` e
visiveis na data delas.

---

## Implementation Decisions

### Residuo da grade antiga

- Apagar (`DELETE`) as ocorrencias futuras da grade antiga sem historico.
- "Sem historico" = sem reserva, sem credito (`source_session_id`), sem
  experimental e sem reagendamento apontando para a sessao.
- As ocorrencias com qualquer um desses vinculos ficam no banco como
  `CANCELADA`, com as reservas canceladas e os creditos gerados como hoje.
- A limpeza vale so para as ocorrencias que a edicao cancela; nao ha limpeza
  retroativa de residuo antigo (o banco ja esta limpo depois da correcao
  manual da turma `Superioga Classico` 09:30 de quinta).

### Exibicao da grade

- O que tem historico continua aparecendo na grade na data dela, com o selo
  `Cancelada`, como hoje (CAL-08). Nada muda no leitor de ocorrencias.

### Edicao so de horario

- Mantida a regra do AD-013: editar horario cancela as ocorrencias futuras.
- Efeito colateral aceito: as vazias sao apagadas e a proxima leitura da grade
  as recria `AGENDADA` com o novo horario; as com historico continuam
  `CANCELADA` e as alunas recebem credito.

### Agent's Discretion

- Forma da limpeza (um `delete` condicional unico apos `cancelFutureSessions`,
  ou dentro do mesmo fluxo) e o texto exato do resumo na tela.

### Declined / Undiscussed Gray Areas → Assumptions

- Limpeza unica de residuo existente: recusada ("nao, so daqui pra frente").
- Filtro de exibicao no leitor de ocorrencias: recusado ("apagar as sem
  historico"); `listOccurrences` fica como esta.

---

## Specific References

- Turma real que motivou a feature: `class_slots.id = 0f6f45f8-0574-4dbd-98a6-1f4314b38035`
  (`Superioga Classico`, 09:30, editada de quinta para quarta em 2026-12-10).
  A edicao deixou 8 quintas `CANCELADA`; 7 sem nenhum vinculo e 1 (2026-12-10)
  com 3 reservas canceladas e 3 creditos.
- Convencao de dia da semana: `class_slots.weekday` 1 = domingo ... 7 = sabado
  (quinta = 5, quarta = 4).

---

## Deferred Ideas

- Mostrar o horario antigo na ocorrencia cancelada que fica com historico: hoje
  ela exibe o horario atual da turma, porque o horario vive no slot. Fora do
  escopo; exige guardar snapshot por ocorrencia.
- Notificar alunas fixas sobre a mudanca de grade. Feature propria.
