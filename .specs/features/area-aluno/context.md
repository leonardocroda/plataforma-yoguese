# Área do Aluno Context

**Gathered:** 2026-12-21
**Spec:** `.specs/features/area-aluno/spec.md`
**Status:** Ready for design

---

## Feature Boundary

Primeiro recorte da área logada do aluno (PRD FASE 2, menos a troca de horário
fixo): o admin libera o acesso e gera senha temporária; o aluno entra pelo
`/login` único, troca a senha no primeiro acesso, vê a Home (composição do
guia de marca), Meu calendário, Meus créditos e Meu perfil somente leitura;
avisa falta em aula fixa, agenda e cancela reposição usando os serviços de
domínio já existentes, com o limite de uma aula por dia no autoatendimento
(AD-011).

---

## Implementation Decisions

### Terminologia: aluno é o termo neutro (AD-053)

- User: "nao devemos chamar de aluna, mas sim de aluno, pois temos homens
  tambem, aluno é neutro, aluna é só feminino".
- Toda copy nova (UI, mensagens, seed, testes e specs) usa "aluno", "alunos",
  "do aluno", "o aluno". Nunca "aluna"/"alunas" para se referir a quem estuda.
- User escolheu "Varredura em feature separada (Recomendado)" para a copy que
  já existe hoje em admin, site, login e testes; a área do aluno nasce neutra
  e a varredura fica para uma feature própria.

### Porta de entrada

- User escolheu "Login único em /login (Recomendado)".
- O `/login` atual passa a aceitar `ADMIN` e `ALUNO`, com texto neutro (sem
  "Área da professora"); `ADMIN` vai para `/grade`, `ALUNO` vai para `/aluno`
  (ou para a tela de criar nova senha quando a troca estiver pendente).
- Credencial inválida continua com a mesma mensagem genérica para os dois
  papéis.

### Conta e acesso do aluno

- User escolheu "Admin libera + senha temporária (Recomendado)".
- No detalhe do aluno (`/alunos/[id]`), botão "Liberar acesso" cria o usuário
  `ALUNO` com o e-mail do aluno, vincula em `students.user_id` e mostra a
  senha temporária uma única vez para o admin repassar por WhatsApp (AD-006).
- No primeiro login o aluno é obrigado a criar a própria senha; o admin pode
  gerar uma nova senha temporária se o aluno esquecer.
- Só o hash da senha temporária é gravado; a senha em texto existe apenas na
  resposta da ação que a gerou.
- Liberar acesso e gerar nova senha não tocam vínculos, reservas, créditos nem
  a conversão de experimental.

### Status do aluno e conversão de experimental

- User: "nao devemos limitar o acesso por status de aluno, podem ter momentos
  onde experimental precisa do acesso". Qualquer aluno com conta liberada
  entra, inclusive `EXPERIMENTAL`, `AVULSO` e `INATIVO`; o admin controla
  pelo acesso, não pelo status.
- User: "o admin deve poder liberar o acesso independente da conversão, mas
  essa ação sempre parte do admin". A conversão de experimental continua como
  está (AD-037); a conta nunca nasce automática, só por ação explícita do
  admin.

### Home e guia de marca

- A Home segue as capturas exportadas do guia (`guide-home-aluno.png` e
  `guide-home-aviso.png`): saudação "Oi, <nome>", cartão "créditos de
  reposição" com "Repor", "Suas aulas fixas" com patinhos de vaga e "Avisar
  que não vou", "Reposições marcadas" com estado vazio e pato.
- O guia diz que as regras (24h, 8 vagas, 30 dias) vêm da especificação do
  produto; por isso valem a confirmação do PRD 6.1 antes do aviso e o botão
  "Repor" só enquanto houver crédito válido disponível.
- A captura desenha uma única tela sem navegação; o produto ganha casca com
  navegação para Home, Meu calendário, Meus créditos, Meu perfil e "Sair"
  (AD-054).
- "Avisos do estúdio" ficam fora: não há tabela nem origem de conteúdo.

### Meu perfil

- User escolheu "Somente leitura (Recomendado)".
- Mostra nome, telefone, e-mail, data de nascimento, plano, data de início e
  horários fixos ativos; sem controles de edição nesta entrega.

### Reposição e limite de uma aula por dia

- User escolheu "Qualquer aula ativa no dia (Recomendado)" para o limite de
  uma aula por dia no autoatendimento (AD-011): se o aluno já tem aula fixa
  ativa ou reserva ativa naquela data, não marca reposição no mesmo dia; o
  admin continua podendo marcar a segunda.
- Limite semanal de 2 reposições ativas por semana (segunda a domingo, fuso do
  estúdio) permanece só para o autoatendimento; o admin não tem limite
  (AD-019/AD-024).
- Aviso de falta em aula fixa e cancelamento de reposição usam os serviços
  existentes com a regra de 24 horas (PRD 6.1 e 6.5).

### Cortes do primeiro recorte

- User escolheu "Sim, todos fora (Recomendado)" para:
  - Alterar meu horário fixo (PRD 5.2) — feature posterior;
  - Pato Yoga Club (PRD 11) — FASE 4;
  - Avisos do estúdio na Home (PRD 9.1) — sem tabela/origem de conteúdo;
  - Retirada de aviso pelo aluno — o aviso do aluno é definitivo; o admin
    continua podendo retirar (AD-048).

### Agent's Discretion

- Layout das telas sem captura (Meu calendário, Meus créditos, Meu perfil,
  fluxo de reposição, criar nova senha) dentro do design system da marca.
- Textos das mensagens que o PRD e o guia não fixam literalmente (erros,
  estados vazios, confirmações de reposição).
- Composição dos formulários de nova senha e de confirmação de cancelamento.

### Declined / Undiscussed Gray Areas → Assumptions

Nenhum declined. Defaults registrados na spec com `n` (para o usuário
corrigir): senha com no mínimo 8 caracteres e diferente da temporária; senha
temporária sem validade automática; sessões já abertas continuam válidas até o
cookie de 7 dias; editar o e-mail do aluno com acesso sincroniza o e-mail de
login; crédito usado é o disponível válido que vence primeiro; aula já
avisada como `CANCELADA`/`FALTA` ou ocorrência cancelada/bloqueada não conta
para o limite de uma aula por dia; histórico do calendário limitado às 20
aulas passadas mais recentes; presença inferida pela ausência de aviso ou
cancelamento; "próxima aula" é o primeiro item em ordem cronológica das
listas do guia; vencimento próximo sinalizado com 7 dias ou menos ("Vence em
N dias"/"Vence hoje"); rótulos de situação no calendário ("Agendada",
"Presença", "Cancelada", "Falta").

---

## Specific References

- Guia de marca `yogue-se-brand.html`, seção "Telas de exemplo": tela "Área da
  aluna ou do aluno" (Home), incluindo o estado após "Avisar que não vou" com
  as duas mensagens de 24 horas.
- Guia de marca, voz e vocabulário: usar "turma e vaga", "aula fixa",
  "reposição e crédito de reposição", "aula experimental", "Avisar que não
  vou"; nunca "slot", "booking", "sessão", "agendamento recorrente".
- PRD 6.1: confirmação "Você deseja avisar que não poderá comparecer a esta
  aula?" e regra de 24 horas.
- PRD 6.4: "O botão só deve aparecer quando o aluno tiver crédito disponível
  e estiver apto a agendar."
- PRD 6.5: cancelamento de reposição com 24 horas ou mais devolve o crédito;
  abaixo disso o crédito é perdido; não gera novo crédito.

---

## Deferred Ideas

- Varredura de "aluna" para "aluno" na copy existente (admin, site, login,
  testes) — feature separada decidida pelo usuário.
- Alterar meu horário fixo (PRD 5.2) — troca transacional de horário fixo
  pelo aluno.
- Avisos do estúdio na Home — exige tabela e publicação pelo admin.
- Pato Yoga Club (PRD 11) — FASE 4.
- Retirada de aviso pelo aluno e edição de dados pessoais no Meu perfil.
- Revogar acesso do aluno — não pedido nesta entrega.
