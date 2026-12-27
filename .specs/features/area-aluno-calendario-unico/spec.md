# Calendário Único da Área do Aluno Specification

**Approved**: 2026-12-26 - user: "pode seguir"

## Problem Statement

A repaginação entregou o calendário Dia/Semana/Mês com ações, mas a experiência continua mais cara do que precisa: o aluno mantém quatro destinos (Home, Meu calendário, Meus créditos, Meu perfil), a Home repete o que o calendário já mostra, Meus créditos existe só para um número e um histórico pouco consultado, e a interação do calendário diverge do admin — na visão Semana o clique não abre o menu de detalhe da aula com ações, como acontece na Agenda do admin. O usuário pediu a página única: créditos como resumo simples acima do calendário, e o clique na aula abrindo o mesmo painel de detalhe do admin com as ações do aluno (avisar ausência, agendar com crédito, cancelar aula extra ou só informativo), eliminando as telas de Home, Meus créditos e Agendar aula.

No mesmo review, o usuário ajustou os estados visuais do calendário: o chip `Agendada` só faz sentido nas aulas em que o aluno está agendado — não em toda aula do estúdio; com isso, as aulas do aluno deixam de ser pintadas de laranja e todos os cards ficam brancos, identificados pelo rótulo do tipo; aulas canceladas pelo estúdio saem do calendário do aluno (continuam no admin); o aviso de ausência faz a aula própria ficar sem chip; e o rótulo genérico `Aula extra` vira o tipo da reserva — `Reposição`, `Experimental`, `Avulsa`, `Wellhub` ou `TotalPass` — mantendo `Fixa` como está (AD-063).

Esta feature revisa as decisões de entrega da `area-aluno-repaginacao`: a Home composta (AD-055, AD-058), o histórico completo de créditos, a tela `/aluno/repor` com título `Agendar aula` (AD-058), as ações inline nos cards do Dia (AD-056, AD-057, AD-058) e a terminologia `Aula extra` (AD-058) saem de cena em favor da página única com painel de detalhe estilo admin e rótulos por tipo de reserva (AD-059 a AD-063). As regras de domínio, server actions, confirmações, guardas e a agenda completa do estúdio continuam exatamente como verificadas.

## Goals

- [ ] `/aluno` é a página única do aluno: resumo compacto de créditos acima do calendário completo Dia/Semana/Mês, sem Home.
- [ ] Clicar numa aula em Dia ou Semana abre o painel de detalhe no padrão do admin (mobile ocupa a página com `Voltar`; desktop vira coluna à direita), com as ações do aluno dentro do painel.
- [ ] As ações do aluno (avisar ausência, cancelar reposição própria, agendar com crédito) migram dos cards para o painel, mantendo diálogos, textos e regras existentes; aulas bloqueadas, passadas ou sem crédito ficam só leitura.
- [ ] O calendário do aluno comunica por rótulo, não por cor: todos os cards brancos, `Agendada` só nas aulas próprias ativas, rótulos `Fixa`, `Reposição`, `Experimental`, `Avulsa`, `Wellhub` e `TotalPass`, sem o genérico `Aula extra`; aulas canceladas pelo estúdio não aparecem para o aluno.
- [ ] A navegação fica com dois destinos (`Meu calendário`, `Meu perfil`); `/aluno/calendario`, `/aluno/creditos` e `/aluno/repor` redirecionam para `/aluno`.
- [ ] Nenhuma regra de negócio, guarda de sessão, server action, migration, schema ou tela do admin/site público muda.
- [ ] Build, lint, testes e walk de browser fecham verdes.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Novas regras de crédito, reserva, aviso, cancelamento ou plano | A feature é de experiência e reorganização de telas; o domínio já está verificado e não muda |
| Novas server actions, migrations, mudanças de schema ou autenticação | O painel reutiliza as actions e regras existentes; os redirects e o filtro de canceladas são de leitura |
| Alterações visuais no admin, no site público, no login ou na tela de nova senha | O admin continua sendo a referência e mantém canceladas visíveis, laranja de participante e seus chips; o pedido é da área do aluno |
| Histórico de créditos na interface do aluno | O usuário escolheu "Só resumo simples"; o histórico sai junto com a página de créditos (AD-061) |
| Edição de perfil ou novas capacidades em `Meu perfil` | A tela permanece como está |
| Novas capacidades de calendário além de Dia/Semana/Mês | Sem arrastar, criar evento, sincronizar agenda ou exportar |
| Novo framework visual, paleta, tipografia ou modo escuro | A marca continua vinculante para tokens, Outfit, pílulas, patinhos e voz |
| PWA ou aplicativo nativo | O produto continua sendo uma aplicação web responsiva |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Página única | `/aluno` vira a página do calendário (resumo de créditos no topo + calendário completo); a antiga Home deixa de existir; `/aluno/calendario` redireciona para `/aluno` preservando `view`, `data` e `ocorrencia`; o login cai direto em `/aluno` | Escolha "Calendário em /aluno (Recomendado)" para matar a Home e os créditos como telas (AD-059) | y - AD-059 |
| Destinos de navegação | A casca fica com exatamente dois destinos: `Meu calendário` → `/aluno` e `Meu perfil` → `/aluno/perfil`, na sidebar (>=1024px) e na bottom bar (<1024px); o avatar mantém nome + `Sair` | Escolha "Calendário + Meu perfil (Recomendado)"; Home e Meus créditos saem da navegação (AD-059) | y - AD-059 |
| Rótulo do destino do calendário | Mantém `Meu calendário` apontando para `/aluno`, sem renomear para "Home" | Menos churn de copy e o calendário continua sendo a identidade da página | n |
| Fim de `/aluno/repor` | A rota `/aluno/repor` (`Agendar aula`) mora e redireciona para `/aluno`; o agendamento passa a existir somente no painel de detalhe da aula elegível | Escolha "Matar também (Recomendado)"; o menu do calendário cobre o fluxo (AD-060) | y - AD-060 |
| Resumo de créditos | Seção compacta acima do calendário com contagem de disponíveis, rótulo `crédito disponível`/`créditos disponíveis` e a dica de vencimento existente; sem lista por crédito, sem histórico | Escolha "Só resumo simples"; histórico sai da interface (AD-061) | y - AD-061 |
| Seção de créditos sem crédito | Com zero créditos disponíveis, a seção segue visível com `0` e a orientação `Faltas avisadas com 24 horas ou mais geram crédito de reposição.`, sem estado parecido com erro | Mantém a orientação que existia na página de créditos sem recriar uma tela | n |
| Interação de detalhe | Paridade total com a Agenda do admin: ativar um card de aula em `Dia` ou na grade `Semana` seleciona a ocorrência por URL (`ocorrencia`) e abre o painel; abaixo de 1024px o painel ocupa a página com `Voltar` para a mesma view/data; a partir de 1024px o calendário fica ao lado e o painel vira a coluna da direita | Escolha "Paridade total com admin (Recomendado)" — o clique na aula abre o menu como no admin (AD-062) | y - AD-062 |
| Navegação entre dias | Cabeçalho do dia na grade `Semana`, linha do dia no seletor mobile de `Semana` e célula do dia em `Mês` continuam abrindo a visão `Dia` da data, sem selecionar ocorrência | Mesmo comportamento responsivo já aprovado para o admin; o painel é por aula, não por dia | y - AD-062 |
| Ações dentro do painel | O painel mostra o informativo base (modalidade, horário, data, status aplicável e ocupação por patinhos, sem participantes) e as ações do aluno: `Avisar que não vou` na fixa elegível (com `Aviso registrado` desabilitado + mensagem quando já avisado), `Cancelar reposição` na MAKEUP própria futura `Agendada`, `Agendar` na aula elegível com crédito e vaga (confirmação existente), e só leitura quando bloqueada, passada, sem crédito ou sem vaga | Escolha múltipla do usuário ("Informar ausência, Cancelar aula extra, Agendar esta aula, Bloqueadas/passadas só leitura") com o botão de cancelamento renomeado em AD-063 | y - AD-062, AD-063 |
| Cards sem ações inline | Os cards do calendário deixam de conter controles de ação; toda ação elegível vive no painel de detalhe | Consequência direta da paridade com o admin escolhida; supersede as ações inline do Dia (AD-056, AD-057, AD-058) | y - AD-062 |
| Rótulos por tipo de reserva | O rótulo do card/painel sai do genérico `Aula extra` e passa a ser o tipo da reserva: `Fixa` (fixo/`FIXED`, inalterado), `Reposição` (`MAKEUP`), `Experimental` (`EXPERIMENTAL`), `Avulsa` (`SINGLE` de estúdio), `Wellhub` (`SINGLE` Wellhub) e `TotalPass` (`SINGLE` TotalPass) | Pedido do usuário: manter `Fixa` e trocar o genérico pelo tipo de reserva; "Experimental (Recomendado)" confirmou o experimental (AD-063) | y - AD-063 |
| Estados de status do calendário | `Agendada` aparece só na aula própria com reserva ativa; aula não própria agendada não leva chip; `Bloqueada` segue em turma não própria bloqueada; aula própria passada sem aviso segue `Presença`; aula própria com aviso registrado fica sem chip (só o rótulo do tipo, com `Aviso registrado` + mensagem no painel); aulas de sessão `Cancelada` são filtradas de todas as vistas e do painel do aluno e continuam visíveis no admin | Pedido do usuário com as confirmações "Manter Presença (Recomendado)" e "Manter Bloqueada (Recomendado)" (AD-063) | y - AD-063 |
| Cards brancos | Todos os cards de aula do calendário (próprias ou não) usam o mesmo fundo neutro claro, sem o preenchimento laranja das aulas próprias; a identificação visual passa a ser o rótulo do tipo; os indicadores `1 agendada`/`N agendadas` do seletor de Semana e as marcações de dia com aula própria em Mês continuam, usando o mesmo chip `Agendada` da visão Dia | Pedido do usuário ("parar de pintar o background... podendo manter todos os dias branco mesmo"); pílulas e marcações de dia são navegação, não pintura de card | y - AD-063, AD-064 |
| Botão de cancelamento | `Cancelar aula extra` vira `Cancelar reposição` no painel, acompanhando o rótulo; a regra continua a mesma (só MAKEUP própria futura `Agendada`) | Escolha "Cancelar reposição (Recomendado)" (AD-063) | y - AD-063 |
| Destaque da aula selecionada | Com cards brancos, a ocorrência selecionada no painel ganha estado próprio de seleção (borda realçada com fundo levemente destacado, no padrão do admin), distinto do antigo estado de aula própria | Seleção precisa de affordance visível para o painel fazer sentido; formato exato fica no Design | n |
| Parâmetro de seleção | A ocorrência selecionada viaja na URL como `ocorrencia=<chave>`, o mesmo nome interno usado pela grade do admin | Mesmo contrato de URL do padrão que serve de referência | n |
| Painel aberto após ação | Depois de um sucesso (aviso, cancelamento ou agendamento), a URL e a ocorrência selecionada se mantêm e painel + calendário refrescam mostrando o estado novo | Preserva o comportamento já verificado de permanecer na mesma data com o estado atualizado | n |
| Fechamento do painel no desktop | Como no admin, o link `Voltar` aparece abaixo de 1024px; no desktop o painel fecha trocando de aula, de data ou de view na própria agenda | Paridade literal com `ResponsiveWorkflow` do admin | n |
| Falha da leitura de créditos | Se o resumo de créditos falhar, o calendário continua funcional e a seção mostra uma nota compacta de falha, sem parecer erro de página | O resumo não pode derrubar a página única | n |

**Open questions:** none - all resolved or logged above (AD-059, AD-060, AD-061, AD-062, AD-063).

### Implicit-requirement dimensions

- **Input validation and bounds:** `view` e `data` mantêm os fallbacks existentes; o novo `ocorrencia` é validado contra a janela escolhida já filtrada de canceladas e o parâmetro inválido vira painel "Aula não encontrada" sem quebrar a agenda; os redirects preservam somente `view`, `data` e `ocorrencia`.
- **Failure and partial failure:** falha do calendário mantém o resumo de créditos e o estado de erro com `Tentar de novo` preservando data/view; falha do resumo de créditos não derruba o calendário; falha de ação mantém URL, painel e agenda com o feedback existente e retry.
- **Idempotency, retry and duplicates:** nenhuma mutação nova; seleção e navegação são GET na URL; os redirects são idempotentes e preservam a query permitida; o filtro de canceladas é aplicado na leitura sem duplicar ou ocultar ocorrências ativas.
- **Auth boundaries and rate limits:** as guardas existentes continuam valendo em todas as rotas do aluno, inclusive as que agora só redirecionam; nenhuma superfície nova de escrita; ocupação segue agregada, sem expor dados de outros alunos.
- **Concurrency and ordering:** nenhuma transição de estado muda; a leitura continua ordenada por data, hora e chave; a seleção vive na URL e se reconcilia por fallback; cancelar a própria reserva e re-agendar seguem as regras existentes de elegibilidade.
- **Data lifecycle and expiry:** N/A porque nenhum dado, schema, retenção ou expiração muda; créditos, reservas e avisos continuam calculados na leitura como hoje.
- **Observability:** N/A porque não há integração, métrica ou log novo; falhas aparecem como estados de erro já existentes.
- **External-dependency failure:** N/A porque a feature não chama serviço externo nem adiciona dependência de runtime.
- **State-transition integrity:** as transições de aviso, reserva e crédito permanecem as server actions existentes; a única transição nova é de UI (seleção de ocorrência na URL), reversível por `Voltar`/navegação; o aviso registrado muda o estado visível da aula própria para sem chip, sem alterar a transição de domínio.

---

## User Stories

### P1: Página única com créditos e calendário em `/aluno` ⭐ MVP

**User Story**: Como aluno, quero abrir a plataforma e já ver meus créditos e meu calendário completo na mesma página, para resolver meu dia sem passar por telas intermediárias.

**Why P1**: É o coração do pedido: matar a Home e Meus créditos e transformar `/aluno` na página única (AD-059, AD-061).

**Acceptance Criteria** (each line is one EARS pattern):

1. WHEN the student opens `/aluno` THEN the system SHALL show the single student page with the compact credits summary section above the full calendar and SHALL NOT render any former Home content (greeting, next fixed classes, `Aulas extras agendadas` section or `Agendar` shortcut). <!-- ALUC-01 -->
2. WHEN the student signs in or follows the login redirect THEN the system SHALL land directly on `/aluno` showing the calendar page. <!-- ALUC-02 -->
3. WHEN any student route renders THEN the system SHALL keep the student shell with exactly two navigation destinations, `Meu calendário` pointing to `/aluno` and `Meu perfil` pointing to `/aluno/perfil`, in the sidebar at 1024px or wider and in the bottom navigation below 1024px, with the avatar menu keeping the student's name and `Sair`. <!-- ALUC-03 -->
4. WHEN the student opens `/aluno` THEN the system SHALL show the credits summary with the number of available credits, the label `crédito disponível` or `créditos disponíveis` and the existing expiry hint wording, reading the same credit data the former credits page used. <!-- ALUC-04 -->
5. WHEN the student has no available credits THEN the summary section SHALL show `0` with the guidance `Faltas avisadas com 24 horas ou mais geram crédito de reposição.` and SHALL NOT look like an error state. <!-- ALUC-05 -->
6. WHEN the student visits `/aluno/calendario` THEN the system SHALL redirect to `/aluno` preserving the `view`, `data` and `ocorrencia` query parameters. <!-- ALUC-06 -->
7. WHEN the student visits `/aluno/creditos` THEN the system SHALL redirect to `/aluno`. <!-- ALUC-07 -->
8. WHEN the student visits `/aluno/repor` THEN the system SHALL redirect to `/aluno`. <!-- ALUC-08 -->
9. The system SHALL NOT expose the former per-credit history (source, generation and expiry dates, used occurrence, transaction list) anywhere in the student area, keeping the compact summary as the only credits surface. <!-- ALUC-09 -->
10. IF the calendar reading fails THEN the system SHALL keep the credits summary visible and show the existing error state with `Tentar de novo`, preserving the chosen view and date. <!-- ALUC-10 -->
11. IF the credits summary reading fails THEN the system SHALL keep the calendar fully functional and show a compact non-error note in the summary slot. <!-- ALUC-11 -->
12. WHEN any student route is opened, including the redirecting legacy routes THEN the system SHALL run the existing session guards first: anonymous to `/login`, `ADMIN` to `/grade`, pending password to `/nova-senha`, and an `ALUNO` session without a linked student to the access-denied state. <!-- ALUC-12 -->

**Independent Test**: Open `/aluno` signed in and check summary + calendar in one page; sign in and confirm landing; count the nav destinations at 390 and 1280px; open `/aluno/calendario?view=dia&data=X`, `/aluno/creditos` and `/aluno/repor` and confirm each redirects to `/aluno` (with query preserved on the first); check the zero-credits and both failure states; repeat the routes anonymous, as ADMIN and with pending password.

---

### P1: Painel de detalhe da aula no padrão do admin ⭐ MVP

**User Story**: Como aluno, quero clicar numa aula do calendário e abrir o mesmo menu de detalhe do admin, para entender a aula e agir nela a partir de qualquer vista.

**Why P1**: É a interação que o usuário sentiu faltar na Semana; o painel é onde todas as ações do aluno passam a viver (AD-062).

**Acceptance Criteria** (each line is one EARS pattern):

13. WHEN the student activates a class card in `Dia` or in the `Semana` week grid THEN the system SHALL select that occurrence in the URL via `ocorrencia` and open the occurrence detail panel. <!-- ALUC-13 -->
14. WHILE an occurrence is selected below 1024px THEN the system SHALL hide the calendar overview and show the detail panel as the page content, with a `Voltar` link that returns to the same view and date without the selection. <!-- ALUC-14 -->
15. WHILE an occurrence is selected at 1024px or wider THEN the system SHALL keep the calendar overview visible and show the detail panel as a right-side column, as the admin grade does. <!-- ALUC-15 -->
16. WHEN the detail panel renders THEN the system SHALL show the class modality, the weekday and time title, the long date, the applicable status per the label rules of this feature, and the aggregate occupancy rendered with the admin-style vacancy ducks and an accessible `N vagas livres de M` label, and SHALL NOT show participant names or any other student's personal data. <!-- ALUC-16 -->
17. WHEN an occurrence is selected THEN the system SHALL highlight its card in the overview with the selected visual state and mark it `aria-current="true"`. <!-- ALUC-17 -->
18. The `Semana` week-grid cards SHALL render as links that open the detail panel, replacing the former static read-only cards. <!-- ALUC-18 -->
19. WHEN the student activates a weekday header in the `Semana` grid, a day row in the mobile week chooser or a day cell in `Mês` THEN the system SHALL open `Dia` for that date without selecting an occurrence. <!-- ALUC-19 -->
20. IF `ocorrencia` is present but does not match any occurrence in the selected window (unknown class or session cancelled and filtered) THEN the system SHALL show the calendar overview with a clear `Aula não encontrada` empty panel, without a detail panel, a crash or internal error detail. <!-- ALUC-20 -->
21. WHEN the student opens a calendar URL that already contains a valid `ocorrencia` (deep link, reload, back or forward) THEN the system SHALL render the same selected panel state. <!-- ALUC-21 -->
22. WHEN the page renders in any panel state at 320, 360, 390, 768, 1024, 1280 or 1440px THEN the system SHALL keep `document.documentElement.scrollWidth` less than or equal to `document.documentElement.clientWidth`, and WHILE the bottom navigation is visible SHALL keep the last interactive control fully visible above it and the safe area. <!-- ALUC-22 -->

**Independent Test**: Click cards in Dia and Semana at 390 and 1280px; verify URL selection, mobile full-page panel with `Voltar`, desktop right column, informative content without participant names, selected highlight, week cards as links, day headers/month cells opening Dia, an invalid `ocorrencia` showing the empty panel, and a deep link rendering the same panel.

---

### P1: Estados e rótulos do calendário do aluno ⭐ MVP

**User Story**: Como aluno, quero que o calendário mostre com rótulos claros só o que diz respeito a mim, para entender num relance onde estou agendado e que tipo de aula é, sem laranja e sem chips que não dizem nada.

**Why P1**: É o ajuste visual pedido no review: chip `Agendada` só nas aulas próprias ativas, cards brancos, canceladas fora e rótulo por tipo de reserva (AD-063).

**Acceptance Criteria** (each line is one EARS pattern):

23. WHEN any overview card renders in `Dia`, `Semana` or `Mês` THEN the system SHALL use the same neutral white card background for own and non-own classes, with no orange own-class fill, identifying own classes by their type label only. <!-- ALUC-23 -->
24. WHEN an occurrence is not the student's own and its session is scheduled THEN the card and the panel SHALL NOT show the `Agendada` status chip. <!-- ALUC-24 -->
25. WHEN an occurrence's session is `Cancelada` THEN the student calendar SHALL filter it out of every view and from panel selection, while the admin keeps showing cancelled sessions unchanged. <!-- ALUC-25 -->
26. WHEN the student's own class has a registered absence notice THEN the card and the panel SHALL show no status chip, keeping the type label, and the panel SHALL keep the disabled `Aviso registrado` control with the stored message. <!-- ALUC-26 -->
27. WHEN the student's own class has an active booking (current or future) THEN the card and the panel SHALL show the `Agendada` chip together with the type label. <!-- ALUC-27 -->
28. WHEN the student's own class is past without an absence notice THEN the card and the panel SHALL show the `Presença` chip. <!-- ALUC-28 -->
29. WHEN an occurrence that is not the student's own belongs to a session blocked by the studio THEN the card and the panel SHALL show the `Bloqueada` chip. <!-- ALUC-29 -->
30. WHEN an occurrence is shown THEN the system SHALL display the type label from its reservation: `Fixa` for a fixed enrollment or `FIXED` booking, `Reposição` for `MAKEUP`, `Experimental` for `EXPERIMENTAL`, `Avulsa` for `SINGLE` with the studio channel, `Wellhub` for `SINGLE` with the Wellhub channel and `TotalPass` for `SINGLE` with the TotalPass channel, and the generic `Aula extra` label SHALL leave the student area. <!-- ALUC-30 -->
31. WHEN the student cancels their own extra booking THEN the class SHALL remain in the calendar as a non-own studio class with no own type label and no status chip, and any rebooking SHALL follow the existing eligibility rules. <!-- ALUC-31 -->
32. The `Semana` chooser and the `Mês` view SHALL keep the own-class indicators (`1 agendada` / `N agendadas`, in the same chip style as the Dia `Agendada` chip, and the month own-day marks) while the class cards themselves stay white. <!-- ALUC-32 -->

**Independent Test**: Seed own fixed, makeup, experimental, single (studio/Wellhub/TotalPass), blocked and cancelled sessions; check every view renders white cards with the exact type labels, `Agendada` only on own active bookings, no chip on non-own scheduled classes and on own noticed classes, `Presença` on own past, `Bloqueada` on non-own blocked, cancelled absent from the student calendar while visible in the admin, and own indicators intact in Semana/Mês.

---

### P1: Ações do aluno dentro do painel ⭐ MVP

**User Story**: Como aluno, quero avisar ausência, cancelar minha reposição e agendar uma aula com crédito dentro do menu da aula, para resolver tudo em poucos toques sem sair do calendário.

**Why P1**: As ações migradas dos cards para o painel é o que aproxima o aluno do admin e elimina `/aluno/repor` (AD-060, AD-062).

**Acceptance Criteria** (each line is one EARS pattern):

33. WHEN the panel shows the student's own fixed class eligible for an absence notice THEN it SHALL show `Avisar que não vou` opening the existing confirmation dialog, and confirming SHALL keep the same URL, refresh the panel and the overview card to the chip-less state with the disabled `Aviso registrado` control and the stored message. <!-- ALUC-33 -->
34. WHEN the absence notice is already registered THEN the panel SHALL show the disabled `Aviso registrado` control with the exact stored message for its time band (`Aviso registrado. Você ganhou 1 crédito de reposição, válido até <data>.` or `Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.`) and SHALL NOT offer a second notice control. <!-- ALUC-34 -->
35. WHEN the panel shows a future own MAKEUP booking with status `Agendada` THEN it SHALL show `Cancelar reposição` with the existing confirmation dialog, and confirming SHALL keep the same URL, refresh the panel and overview and show the existing feedback with the `créditos de reposição` wording. <!-- ALUC-35 -->
36. WHEN the panel shows a non-owned occurrence that is bookable (scheduled, future, with free spots and an available credit) THEN it SHALL show `Agendar` with the existing confirmation copy `Você usará 1 crédito para agendar esta aula. Deseja confirmar?` and buttons `Confirmar agendamento` / `Voltar`, and success SHALL stay on the same URL, refresh and show the occurrence as the student's own with its reservation type label (`Reposição`, `Experimental`, `Avulsa`, `Wellhub` or `TotalPass`) and the `Agendada` chip. <!-- ALUC-36 -->
37. WHEN the occurrence is blocked for action (no available credit, no free spot, past date, session `Bloqueada` or `Cancelada`) THEN the panel SHALL show only the informative content with no action control. <!-- ALUC-37 -->
38. WHEN the panel shows the student's own booked `EXPERIMENTAL` or `SINGLE` extra THEN it SHALL NOT show `Cancelar reposição`, keeping only the informative content. <!-- ALUC-38 -->
39. IF a panel action fails THEN the system SHALL keep the URL, the detail panel and the calendar overview visible with the existing error feedback, allowing retry without losing the selected state. <!-- ALUC-39 -->
40. The calendar cards in `Dia` and `Semana` SHALL NOT contain action controls; every eligible action lives in the detail panel. <!-- ALUC-40 -->
41. The panel SHALL reuse the existing server actions, confirmation dialogs, eligibility rules and credit rules without new schema, migrations or auth. <!-- ALUC-41 -->
42. WHEN a panel action succeeds or fails THEN the system SHALL reuse the existing per-page action feedback rendering and keep the panel open on the same occurrence. <!-- ALUC-42 -->

**Independent Test**: With seeded fixtures, exercise notice (both time bands), MAKEUP cancellation, booking with credit and each blocking reason from the panel at 390 and 1280px; confirm same URL, refreshed panel/overview, exact dialogs and feedback; force action failures and confirm state preservation; confirm day/week cards carry no inline action controls.

---

### P2: Terminologia, guardas e integridade

**User Story**: Como mantenedora da plataforma, quero que a página única preserve a marca, os nomes internos e nenhuma mudança vaze para o admin ou site público, para evoluir a experiência do aluno sem risco.

**Why P2**: A reorganização não pode quebrar contratos verificados nem a identidade visual.

**Acceptance Criteria** (each line is one EARS pattern):

43. The system SHALL keep the visible terminology `Fixa`, `Reposição`, `Experimental`, `Avulsa`, `Wellhub`, `TotalPass`, own statuses `Agendada` and `Presença`, the non-own status `Bloqueada`, the panel action `Cancelar reposição`, the booking confirmation copy and the credit wording `crédito(s) de reposição`; the generic `Aula extra` label and the `Falta` and `Cancelada` chips SHALL leave the student calendar. <!-- ALUC-43 -->
44. The system SHALL NOT change any admin route, admin visual, public site route or public visual. <!-- ALUC-44 -->
45. The system SHALL keep the internal names of preserved modules (server actions, domain helpers, `/aluno/perfil`) while removing the killed pages and their exclusive views. <!-- ALUC-45 -->
46. WHEN any student page renders THEN the system SHALL keep the brand tokens, Outfit typography, pills, vacancy ducks and product voice. <!-- ALUC-46 -->

**Independent Test**: Run the brand/copy guard test suite and grep the student tree for the killed pages and the removed labels; open an admin route and a public route and compare against the previous captures; check internal action names remain.

---

## Edge Cases

- IF `ocorrencia` aponta para aula que não existe na janela escolhida ou cuja sessão foi cancelada e filtrada THEN o sistema SHALL mostrar `Aula não encontrada` sem painel e sem erro interno (ALUC-20).
- WHEN o dia não tem aulas ativas THEN nada é selecionável e a agenda mostra o estado vazio existente (ALUC-20).
- IF o resumo de créditos falhar THEN o calendário segue funcional com nota compacta na seção (ALUC-11); IF o calendário falhar THEN o resumo permanece com o estado de erro e retry (ALUC-10).
- IF uma ação falhar no painel THEN URL, painel e agenda permanecem com feedback de erro e retry (ALUC-39).
- WHEN deep link, reload ou voltar/avançar traz `ocorrencia` válida THEN o painel renderiza o mesmo estado (ALUC-21).
- WHEN o aluno não tem créditos THEN a seção mostra `0` com a orientação de faltas avisadas, sem cara de erro (ALUC-05).
- WHEN as rotas antigas são abertas sem sessão válida THEN as guardas rodam antes de qualquer redirect de conveniência (ALUC-12).
- WHEN o aluno cancela a própria reserva de aula extra THEN a aula segue no calendário como aula de estúdio sem rótulo próprio e sem chip, e o re-agendamento segue as regras existentes (ALUC-31).

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| ALUC-01 | P1: Página única | Design | Pending |
| ALUC-02 | P1: Página única | Design | Pending |
| ALUC-03 | P1: Página única | Design | Pending |
| ALUC-04 | P1: Página única | Design | Pending |
| ALUC-05 | P1: Página única | Design | Pending |
| ALUC-06 | P1: Página única | Design | Pending |
| ALUC-07 | P1: Página única | Design | Pending |
| ALUC-08 | P1: Página única | Design | Pending |
| ALUC-09 | P1: Página única | Design | Pending |
| ALUC-10 | P1: Página única | Design | Pending |
| ALUC-11 | P1: Página única | Design | Pending |
| ALUC-12 | P1: Página única | Design | Pending |
| ALUC-13 | P1: Painel de detalhe | Design | Pending |
| ALUC-14 | P1: Painel de detalhe | Design | Pending |
| ALUC-15 | P1: Painel de detalhe | Design | Pending |
| ALUC-16 | P1: Painel de detalhe | Design | Pending |
| ALUC-17 | P1: Painel de detalhe | Design | Pending |
| ALUC-18 | P1: Painel de detalhe | Design | Pending |
| ALUC-19 | P1: Painel de detalhe | Design | Pending |
| ALUC-20 | P1: Painel de detalhe | Design | Pending |
| ALUC-21 | P1: Painel de detalhe | Design | Pending |
| ALUC-22 | P1: Painel de detalhe | Design | Pending |
| ALUC-23 | P1: Estados e rótulos | Design | Pending |
| ALUC-24 | P1: Estados e rótulos | Design | Pending |
| ALUC-25 | P1: Estados e rótulos | Design | Pending |
| ALUC-26 | P1: Estados e rótulos | Design | Pending |
| ALUC-27 | P1: Estados e rótulos | Design | Pending |
| ALUC-28 | P1: Estados e rótulos | Design | Pending |
| ALUC-29 | P1: Estados e rótulos | Design | Pending |
| ALUC-30 | P1: Estados e rótulos | Design | Pending |
| ALUC-31 | P1: Estados e rótulos | Design | Pending |
| ALUC-32 | P1: Estados e rótulos | Design | Pending |
| ALUC-33 | P1: Ações no painel | Design | Pending |
| ALUC-34 | P1: Ações no painel | Design | Pending |
| ALUC-35 | P1: Ações no painel | Design | Pending |
| ALUC-36 | P1: Ações no painel | Design | Pending |
| ALUC-37 | P1: Ações no painel | Design | Pending |
| ALUC-38 | P1: Ações no painel | Design | Pending |
| ALUC-39 | P1: Ações no painel | Design | Pending |
| ALUC-40 | P1: Ações no painel | Design | Pending |
| ALUC-41 | P1: Ações no painel | Design | Pending |
| ALUC-42 | P1: Ações no painel | Design | Pending |
| ALUC-43 | P2: Integridade | - | Pending |
| ALUC-44 | P2: Integridade | - | Pending |
| ALUC-45 | P2: Integridade | - | Pending |
| ALUC-46 | P2: Integridade | - | Pending |

**Coverage:** 46 total, 0 mapped to tasks, 46 unmapped ⚠️ (mapping happens in Tasks)

---

## Differences from the source

The binding source is the student area delivered by `area-aluno-repaginacao` (this repo) and the admin grade interaction pattern. Every departure below was approved by the user during this Specify.

| Source shows | Product shows | Confirmed |
| --- | --- | --- |
| Nav with four destinations: `Home`, `Meu calendário`, `Meus créditos`, `Meu perfil` | Exactly two destinations: `Meu calendário` → `/aluno` and `Meu perfil` → `/aluno/perfil`; avatar keeps name + `Sair` | y - AD-059 |
| Home at `/aluno` with greeting, credits card, next fixed classes, conditional `Aulas extras agendadas` and `Agendar` shortcut | `/aluno` is the calendar page with the compact credits summary above the calendar; every Home section is removed | y - AD-059 |
| `Meus créditos` page with summary card plus per-credit cards, usage and transaction history | Compact summary (count + expiry hint) as a section above the calendar; per-credit history leaves the interface | y - AD-061 |
| `/aluno/repor` page titled `Agendar aula` listing eligible classes, plus the Home `Agendar` shortcut | Route removed with a redirect to `/aluno`; booking happens in the occurrence detail panel | y - AD-060 |
| Inline action controls inside the Dia cards (`Avisar que não vou`, `Aviso registrado`, `Cancelar aula extra`, `Agendar`) | Cards carry no action controls; clicking a class card in Dia or Semana opens the admin-style detail panel where the actions live | y - AD-062 |
| Semana cards static and read-only | Semana week-grid cards become links that open the detail panel; day headers and month cells keep opening Dia | y - AD-062 |
| Own classes highlighted with the orange `--pessego` fill and black border | All cards share the neutral white background; own classes are identified by their type label only | y - AD-063 |
| `Agendada` chip on every non-cancelled occurrence, own or not | `Agendada` chip only on the student's own active bookings; non-own scheduled classes show no status chip | y - AD-063 |
| `Aula extra` generic label for MAKEUP, EXPERIMENTAL and SINGLE | Type labels `Reposição`, `Experimental`, `Avulsa`, `Wellhub` and `TotalPass`; `Fixa` unchanged | y - AD-063 |
| Studio-cancelled classes shown as `Cancelada` in the student calendar | Cancelled sessions are filtered out of every student view and panel; the admin keeps showing them | y - AD-063 |
| `Falta` chip after an absence notice | No status chip after the notice; the panel keeps `Aviso registrado` with the stored message | y - AD-063 |
| Button `Cancelar aula extra` | `Cancelar reposição` | y - AD-063 |

## Sources

- User feedback (2026-12-25, quoted) - binding direction: "nao gostei. na visao de semana do calendario ao clicar no dia nao abre o menu da mesma forma que acontece no admin, eu acredito que poderiamos trazer a parte de creditos como uma sessão antes do calendario, no mesmo modelo que ta la, um tooltipzinho informativo, ai logo abaixo teria o calendario parecido com o que tem hoje, mas ao clicar em um dia apareceria ao menu da mesma forma que aparece com o admin, onde poderiamos ter algumas ações (caso o aluno esteja na aula, poderia informar ausencia, caso ele não esteja e tenha crédito, poderia agendar aquela aula, caso nao tenha credito nem esteja agendado, pode aparecer so um informativo com a modalidade, horario e etc, com isso poderiamos matar a tela de creditos e a tela de home, facilitando baastante o uso da plataforma do aluno..."
- User adjustment (2026-12-25, quoted) - binding for states and labels: "a o inves de toda aula ter a label agendada em todas as aulas nao canceladas. só manter a label agendada nas aulas que o aluno está agendado. Além disso... vamos parar de pintar o background dessas aulas de laranja, podendo manter todos os dias branco mesmo. As aulas canceladas, podem ser filtradas e não aparecerem no calendario para o aluno (precisa continuar aparecendo para o admin). Caso o aluno informe a ausencia em uma aula que estava agendada, essa aula deve ficar sem a label apenas. Hoje temos o label Fixa e aula extra no calendario, vamos alterar. Mantendo Fixa como está, mas a aula extra, ao invés de ser genérico, vamos alterar para o tipo de reserva. Caso for reposição, podemos deixar a label Reposição. Caso seja avulsa do estudio, pode ficar Avulsa, caso seja Wellhub fica Wellhub e TotalPass fica TotalPass."
- Admin grade interaction pattern (`src/app/(admin)/grade/` with `ResponsiveWorkflow` + `OccurrenceDetail`) - internal parity reference for selection, panel layout and actions.
- `mockup.html` (approved 2026-12-26) - binding interactive prototype of the approved composition: single page with credits summary above the calendar, white cards with per-type labels, admin-style panel (mobile full page with `Voltar`; desktop right column), panel actions and the removed states (no orange fill, no `Agendada` on non-own, no cancelled classes, no generic `Aula extra`).
- `.specs/features/area-aluno-repaginacao/spec.md` - prior binding delivery being deliberately superseded on Home, credits, `/aluno/repor`, inline day actions and labels/states (AD-059 a AD-063); all domain rules, guardas e a agenda completa do estúdio permanecem vinculantes.

---

## Success Criteria

- [ ] O aluno resolve avisar ausência, cancelar reposição ou agendar em no máximo dois passos a partir do calendário (abrir o painel + confirmar a ação).
- [ ] A área do aluno fica com duas telas de conteúdo: o calendário único em `/aluno` e `Meu perfil`; nenhuma rota morta (os três redirects funcionam com query preservada).
- [ ] O calendário comunica por rótulo: `Agendada` só nas aulas próprias ativas, cards brancos, tipos por reserva, canceladas filtradas — e nenhum nome de participante ou dado pessoal de outro aluno em qualquer estado.
- [ ] Build, lint, testes e walk de browser fecham verdes, com as telas novas cobertas por capturas.
