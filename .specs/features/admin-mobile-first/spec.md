# Admin Mobile-first Specification

**Approved**: 2026-12-01 - user: "segue"

## Problem Statement

O admin atual expõe sete rotas no mesmo nível, mantém formulários de criação e edição abertos e adapta a grade desktop por compressão. A identidade Yogue-se está correta, mas a hierarquia dificulta localizar informações e operar as tarefas diárias, especialmente no celular. A solução é reorganizar toda a experiência administrativa em torno da operação, sem trocar as regras de negócio nem transformar o produto em um admin genérico.

## Goals

- [ ] Todas as rotas administrativas funcionam sem overflow horizontal do documento em 320, 360, 390, 768, 1024, 1280 e 1440 px.
- [ ] A administração consegue consultar a Agenda, localizar uma aluna, triar uma experimental e abrir uma configuração usando a navegação responsiva definida nesta spec.
- [ ] Nenhuma listagem administrativa abre com formulário de criação ou edição visível sem uma ação da administradora.
- [ ] Dia, Semana e Mês permanecem disponíveis, com apresentação adaptada ao viewport e sem grade mensal comprimida no celular.
- [ ] Todas as ações administrativas existentes continuam acessíveis e protegidas pelas regras atuais.
- [ ] Build, lint, testes e walks de browser fecham verdes.

## Out of Scope

| Feature | Reason |
| ------- | ------ |
| Site institucional e formulário público de experimental | O problema e as decisões desta feature são do admin |
| Redesign visual do login | O login já atende à marca; somente seu destino atual `/grade` é aproveitado |
| Área da aluna e Pato Yoga Club | Não pertencem ao shell administrativo |
| Dashboard de indicadores do PRD 4.1 | A entrada escolhida é a Agenda de hoje, não uma home gerencial |
| Novas regras de negócio, mudanças de schema ou autenticação | A feature reorganiza a experiência sobre os contratos existentes |
| Busca global, command palette, notificações e ações em massa | Capacidades novas, não necessárias para a reestruturação |
| Paginação e virtualização | As listas atuais continuam completas e usam rolagem do documento |
| PWA ou aplicativo nativo | O produto continua sendo uma aplicação web responsiva |
| Bootstrap, Polaris ou outro framework visual | As referências são de comportamento; a identidade é Yogue-se |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Recorte | Admin completo | Resposta "Admin completo" | y |
| Entrada operacional | `/grade` sem parâmetros abre Dia na data atual do estúdio | Resposta "Operação por contexto" e aprovação da direção com "Bora seguir"; substitui o default semanal da AD-044 | y - AD-049 |
| Navegação | Sidebar no desktop e bottom bar com quatro destinos no mobile/tablet estreito | Resposta "Sidebar + bottom bar" | y - AD-049 |
| Marca | Tokens, Outfit, patinhos, pílulas e voz permanecem; painéis e contornos podem ser suavizados | Resposta "Preservar marca, suavizar UI" | y - AD-049 |
| Referências externas | Não vinculantes e limitadas a comportamento | Usuário pediu "outras ferramentas de admin como referencia", não uma cópia visual | y |
| URLs existentes | Rotas e parâmetros atuais continuam resolvendo; novos filtros também usam URL | Preserva deep links e voltar/avançar, conforme direção aprovada | y |
| Formulários | Sob demanda, em painel no desktop e tela cheia no mobile | Resposta "Operação por contexto" | y |
| Listas longas | Mantêm rolagem no documento e carregamento completo | Comportamento atual preservado; paginação ficou explicitamente fora | y |
| Detalhes visuais | Breakpoints intermediários, dimensões e wireframes serão fechados no Design antes de Tasks | São decisões de design, não regras de produto; os viewports de aceite já estão definidos | y - direção aprovada com "Bora seguir" |
| Correções de consistência | Somente nas telas tocadas | Resposta "Corrigir o que for tocado" | y |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Shell administrativo responsivo ⭐ MVP

**User Story**: Como administradora, quero navegar pelos contextos do estúdio em qualquer aparelho para encontrar a tarefa certa sem atravessar um menu extenso.

**Why P1**: Todas as demais mudanças dependem de um shell utilizável e de destinos previsíveis.

**Acceptance Criteria**:

1. WHEN any existing admin route is rendered at 320, 360, 390, 768, 1024, 1280 or 1440 px THEN the system SHALL keep `document.documentElement.scrollWidth` less than or equal to `document.documentElement.clientWidth`.
2. WHILE the viewport is 390 or 768 px wide THEN the system SHALL show a compact header and a bottom navigation with exactly the destinations `Agenda`, `Alunas`, `Experimentais` and `Mais`.
3. WHILE the viewport is 1024 px or wider THEN the system SHALL show a sidebar containing `Agenda`, the group `Pessoas` with `Alunas`, `Experimentais` and `Créditos`, and the group `Estúdio` with `Turmas e modalidades`, `Planos` and `Feriados e recessos`.
4. WHEN the admin opens `Mais` in the bottom navigation THEN the system SHALL expose `Créditos`, `Turmas e modalidades`, `Planos`, `Feriados e recessos`, the admin identity and `Sair`, as designed in `captures/more-mobile.png`.
5. WHILE an admin route is active THEN the system SHALL identify its current section visually and with `aria-current="page"` in the corresponding primary navigation.
6. WHILE the bottom navigation is visible and the admin scrolls to the end of a page THEN the system SHALL keep the last interactive control fully visible above the navigation and the device safe area.
7. The system SHALL continue resolving `/grade`, `/turmas`, `/alunos`, `/alunos/[id]`, `/experimentais`, `/experimentais/[id]`, `/planos`, `/creditos` and `/feriados`, including the existing parameters `view`, `data`, `ocorrencia`, `editar`, `telefone` and `aluno`.
8. IF an unauthenticated or non-admin user requests an admin route or server action THEN the system SHALL preserve the existing authentication and authorization response.

**Independent Test**: Walk every admin route at 390 and 1280 px, use each primary destination, open Mais and verify that current URLs, admin guard and logout still work.

---

### P1: Agenda orientada ao dia ⭐ MVP

**User Story**: Como administradora, quero começar pelas aulas de hoje e abrir uma turma no contexto adequado ao aparelho para operar a agenda sem procurar o painel depois de uma grade extensa.

**Why P1**: A Agenda é a tarefa operacional central e atualmente apresenta os maiores problemas de seleção, densidade e responsividade.

**Acceptance Criteria**:

1. WHEN the admin opens `/grade` without `view` and `data` THEN the system SHALL display `Dia` for `todayInStudio()`.
2. WHILE `Dia` is displayed at 390 px THEN the system SHALL present occurrences as a vertical list with time, modality, status and the existing vacancy ducks, as designed in `captures/agenda-mobile.png`.
3. WHEN the admin selects a day in `Semana` at 390 px THEN the system SHALL show only that day's occurrences in a vertical list, with controls to reach the other days of the same Monday-to-Sunday week.
4. WHEN the admin uses `Mês` at 390 px THEN the system SHALL provide a month summary that opens a selected day's vertical occurrence list instead of compressing occurrences into a seven-column grid.
5. WHILE `Semana` or `Mês` is displayed at 1024 px or wider THEN the system SHALL provide the complete calendar grid, with Monday-to-Sunday weeks and correctly aligned month weekdays.
6. WHEN the admin selects an occurrence at 1024 px or wider THEN the system SHALL open its detail in a side panel adjacent to the calendar, as designed in `captures/agenda-desktop.png`.
7. WHEN the admin selects an occurrence at 390 px THEN the system SHALL open its detail as a full-screen flow whose back action restores the originating `view`, `data` and `ocorrencia` state, as designed in `captures/occurrence-mobile.png`.
8. IF `ocorrencia` does not identify an occurrence in the requested period THEN the system SHALL show an explicit no-selection state and SHALL NOT display another occurrence as fallback.
9. WHEN the admin changes the calendar view or period using previous, next, date picker or `Hoje` THEN the system SHALL remove the previous `ocorrencia` selection until a new occurrence is chosen.
10. WHEN an occurrence detail opens THEN the system SHALL present its summary, vacancies and participants before its management actions.
11. WHEN the admin chooses `Adicionar agendamento` in an occurrence THEN the system SHALL open the booking flow with that occurrence preselected and, after success, return to the updated occurrence with the existing booking result.
12. WHEN the admin chooses `Vincular horário fixo` in an occurrence THEN the system SHALL open the fixed-enrollment flow with that occurrence preselected and preserve the existing plan and vacancy validation.
13. WHEN the admin chooses `Avisar que não vou` for a fixed participant THEN the system SHALL preselect that participant and occurrence and present the existing result for the 24-hour rule.
14. WHEN the admin withdraws an attendance notice before the occurrence starts THEN the system SHALL preserve the existing withdrawal rules and return the updated participant state to the same occurrence.
15. The system SHALL place `Bloquear ou desbloquear aula` and `Cancelar aula` in an `Ações da aula` area separated from participant service actions and SHALL require a branded confirmation that states the consequence before either mutation.
16. WHEN the admin opens a participant's profile from an occurrence THEN the system SHALL navigate to that participant's existing `/alunos/[id]` route.
17. WHILE an occurrence date is before `todayInStudio()` THEN the system SHALL keep its detail read-only, with no mutation controls offered.

**Independent Test**: At 390 and 1280 px, open Hoje, change the three views, select valid and invalid occurrences, exercise each occurrence action and verify browser back, deep links and read-only history.

---

### P1: Alunas com lista e perfil acionáveis ⭐ MVP

**User Story**: Como administradora, quero localizar uma aluna antes de decidir cadastrar ou editar para concluir a tarefa sem atravessar um formulário desnecessário.

**Why P1**: A listagem atual coloca o cadastro antes da consulta e não oferece busca ou filtros.

**Acceptance Criteria**:

1. WHEN the admin opens `/alunos` without `editar` THEN the system SHALL show the student list and a `Nova aluna` action without rendering the create form, as designed in `captures/students-mobile.png`.
2. WHEN the admin searches students by a case-insensitive name fragment or normalized phone THEN the system SHALL show only matching records and keep the query in the URL.
3. The system SHALL provide status and plan filters for students, combine active filters with AND and, while no filter is applied, list `ATIVO` students before the other statuses.
4. WHEN the admin chooses `Nova aluna` or `Editar` THEN the system SHALL open the corresponding on-demand form, respectively empty or prefilled, refresh the list after success and, at 1024 px or wider, present it beside the list as designed in `captures/students-desktop.png`.
5. WHEN a student profile opens THEN the system SHALL retain the existing sections for cadastro, active fixed schedules, available credits and booking history.
6. WHEN the admin uses the profile actions `Editar cadastro` or `Ver créditos` THEN the system SHALL open respectively the prefilled student form or `/creditos?aluno=<id>` for the same student.
7. WHEN the admin selects a booking in the student's history THEN the system SHALL open `/grade` with the corresponding date and occurrence selected.
8. WHEN the admin changes a student's status THEN the system SHALL offer only transitions allowed by the existing server rules and show persistent success or error feedback associated with that student.

**Independent Test**: Search and filter students, create and edit a record, open every profile action, follow a historical booking to the Agenda and test allowed and refused status changes.

---

### P1: Experimentais organizadas por atenção ⭐ MVP

**User Story**: Como administradora, quero ver primeiro as solicitações que exigem uma decisão e as próximas aulas para agir sem percorrer todo o histórico.

**Why P1**: A lista atual mistura pendências, próximas aulas e registros encerrados.

**Acceptance Criteria**:

1. WHEN the admin opens `/experimentais` without filters THEN the system SHALL show `Pendentes de aprovação` containing every `PENDENTE` request and `Próximas confirmadas` containing every `APROVADA` request whose occurrence starts today or later in `America/Sao_Paulo`, as designed in `captures/experimentals-mobile.png`.
2. WHEN the admin selects `Histórico` or `Todas` THEN the system SHALL show respectively requests outside the two initial operational groups or the complete existing list, and a phone search SHALL continue returning every attempt for that normalized phone regardless of the selected group.
3. WHEN an experimental detail opens THEN the system SHALL present person, occurrence, request status and payment status before timestamps and historical records.
4. WHEN the admin invokes an available approval, refusal, occurrence change, reschedule, cancellation, no-show, payment, WhatsApp or conversion control THEN the system SHALL open the corresponding contextual flow under the existing status conditions and refresh the same detail with the existing result.
5. WHEN the conversion form presents fixed-schedule choices THEN the system SHALL label each choice with weekday, time and modality and require at least one choice before submitting, while preserving server validation.
6. WHILE an experimental is `DUPLICADA` THEN the system SHALL keep the record read-only and provide a route to the canonical request.

**Independent Test**: Seed requests in every operational group, exercise both initial sections, search a duplicated phone and complete each currently available action from its detail.

---

### P1: Créditos legíveis no contexto da pessoa ⭐ MVP

**User Story**: Como administradora, quero entender os créditos de uma aluna antes de alterar qualquer registro para agir com segurança e sem interpretar códigos técnicos.

**Why P1**: A tela atual mistura concessão, ledger e ações para todos os estados.

**Acceptance Criteria**:

1. WHEN a student is selected in `/creditos` THEN the system SHALL show the credit summary before transactions and SHALL hide the grant form until `Conceder crédito` is chosen, as designed in `captures/credits-desktop.png`.
2. The system SHALL present credit origin, status and transaction transitions in Portuguese labels and SHALL NOT display raw enum values such as `DISPONIVEL`, `RESERVADO` or `CONCESSAO_MANUAL`.
3. WHEN the admin grants, returns or cancels a credit THEN the system SHALL offer the action only in states accepted by the existing server rules, require the existing reason and require a branded consequence confirmation for definitive cancellation.
4. WHEN `/creditos?aluno=<id>` opens from a student profile THEN the system SHALL select that student without another manual selection.
5. WHEN the admin expands `Histórico de transações` for a credit THEN the system SHALL show its existing audit transactions without expanding transaction histories of other credits.

**Independent Test**: Open credits through a profile, inspect every status, attempt valid and invalid actions and verify that only the selected transaction history expands.

---

### P1: Configuração do estúdio sob demanda ⭐ MVP

**User Story**: Como administradora, quero consultar a configuração atual antes de criar ou alterar registros para entender o impacto sem enfrentar todos os formulários ao mesmo tempo.

**Why P1**: Turmas, Modalidades, Planos, Feriados e Recessos atualmente expõem criação e edição junto das listas.

**Acceptance Criteria**:

1. WHEN `/turmas` opens THEN the system SHALL provide distinct `Turmas` and `Modalidades` views, list active records before inactive ones and group turmas by weekday and start time.
2. WHEN the admin creates or edits a turma THEN the system SHALL open the form on demand and, before saving a weekday or time change, show that future occurrences of the old schedule can be cancelled and generate credits under the existing rules.
3. WHEN `/planos` opens THEN the system SHALL show plans and a `Novo plano` action without rendering create or edit forms.
4. WHEN a plan price is displayed or entered THEN the system SHALL display stored values in `pt-BR` BRL format and explain the accepted input format beside the field without changing server validation.
5. WHEN `/feriados` opens THEN the system SHALL show current and future holidays/closures first and place past records under `Histórico`.
6. WHEN the admin creates, edits or removes a holiday or closure THEN the system SHALL open the corresponding on-demand flow and require a branded confirmation stating the block or unblock consequence before removal.

**Independent Test**: Use both Turmas views, inspect active/inactive ordering, test the schedule-change warning, create and edit a plan and walk current/future/historical block operations.

---

### P1: Interação, feedback e acessibilidade consistentes ⭐ MVP

**User Story**: Como administradora, quero que painéis, erros e confirmações se comportem da mesma forma em todas as telas para não perder dados nem contexto durante uma operação.

**Why P1**: A reestruturação introduz novos padrões de interação e corrige inconsistências já encontradas nas telas atuais.

**Acceptance Criteria**:

1. WHEN an on-demand create or edit flow opens THEN the system SHALL present it as a side panel at 1024 px or wider and as a full-screen flow at 390 px, with an explicit close or back control that restores the originating URL state.
2. IF a server action returns a field error on a touched screen THEN the system SHALL associate the message with that control using `aria-describedby`, set `aria-invalid="true"` and move focus to the first invalid control.
3. WHILE any touched admin mutation is pending THEN the system SHALL disable its submit control to prevent a duplicate submission and expose its pending state to assistive technology.
4. WHEN two mutations succeed consecutively on the same touched screen THEN the system SHALL refresh the affected server-rendered data after both operations, without depending only on an unchanged `state.ok` boolean.
5. WHEN a touched admin action returns success or error THEN the system SHALL announce success through `role="status"` and error through `role="alert"`, and its feedback SHALL NOT be obscured by the bottom navigation.
6. IF occurrence loading fails THEN the system SHALL show an error state with `Tentar novamente` and SHALL NOT present that failure as an empty calendar.
7. The system SHALL provide distinct loading, empty, error and unauthorised states for every admin route covered by this feature.
8. WHEN a modal panel or confirmation opens or closes by keyboard THEN the system SHALL contain focus while open, support `Escape` to close non-destructive flows and return focus to the invoking control.
9. The system SHALL provide a touch target of at least 44 by 44 CSS px for every new or changed interactive control.
10. WHILE the user prefers reduced motion THEN the system SHALL remove non-essential panel, menu and feedback transitions.
11. WHILE any admin list exceeds the viewport THEN the system SHALL keep navigation through document scrolling and SHALL NOT add a nested list scroll container.
12. IF a search, filter, status or grouping parameter is invalid THEN the system SHALL fall back to the documented default view without mutating data or exposing another student's protected data.

**Independent Test**: Use keyboard and touch through panels and confirmations, trigger field/server/read failures, perform two consecutive mutations and repeat long-list and invalid-URL cases at mobile and desktop sizes.

---

### P2: Marca e qualidade de entrega

**User Story**: Como equipe do Yogue-se, quero que a nova experiência preserve a marca e os contratos existentes para modernizar o admin sem regressões.

**Why P2**: É o fechamento transversal depois que os fluxos funcionais estão implementados.

**Acceptance Criteria**:

1. The system SHALL preserve the exact existing Yogue-se color tokens and Outfit font loading, without introducing another product palette or typeface.
2. The system SHALL preserve the existing vacancy ducks, Yogue-se vocabulary and absence of mascot in the admin while allowing lighter admin panels and selective borders under AD-049.
3. WHEN the feature completes THEN `npm run build`, `npm run lint` and `npm test` SHALL pass.
4. WHEN the browser walk completes at 390 and 1280 px THEN every gesture covered by AMF-01 through AMF-62 SHALL have executed with no uncaught page error and no obscured primary control.

**Independent Test**: Run the project gates and the responsive browser walk, then inspect the captured screens and brand assertions.

---

## Edge Cases

- Seleção de ocorrência inexistente ou fora do período: AMF-16.
- Ocorrência passada: AMF-25. Ocorrência bloqueada ou cancelada: AMF-23 e as regras existentes de ações permitidas.
- Lista vazia legítima versus falha de leitura: AMF-56 e AMF-57.
- Busca sem resultado e filtros inválidos: AMF-57 e AMF-62.
- Capacidade diferente de oito: o componente de patinhos existente continua usando a capacidade real; AMF-64.
- Duplo clique ou repetição de mutation: AMF-53 e as proteções transacionais existentes.
- Voltar/avançar depois de fechar um painel ou trocar de dia: AMF-15, AMF-17 e AMF-51.
- Menu inferior em aparelho com safe area: AMF-06.

---

## Implicit Requirements

| Dimension | Resolution |
| --------- | ---------- |
| Input validation and bounds | AMF-52, AMF-62 e todos os validators/server actions existentes |
| Failure and partial failure | AMF-56 e AMF-57; mutations continuam usando as transações existentes |
| Idempotency, retry and duplicates | AMF-53; as regras existentes de reserva, crédito e experimental não mudam |
| Auth boundaries and rate limits | AMF-08; nenhum endpoint novo de mutation é criado sem o mesmo guard |
| Concurrency and ordering | AMF-54 para refresh; concorrência de reserva/crédito permanece coberta pelas suites existentes |
| Data lifecycle and expiry | N/A porque esta feature não altera schema, retenção, expiração ou remoção de dados |
| Observability | N/A porque não há nova integração ou telemetria neste escopo; erros continuam visíveis ao usuário e aos testes |
| External dependency failure | N/A porque nenhuma dependência externa de runtime é adicionada; referências web são somente documentação |
| State-transition integrity | AMF-21, AMF-22, AMF-33, AMF-37, AMF-42 e as regras de domínio existentes |

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| AMF-01 | P1: Shell | Tasks | In Tasks |
| AMF-02 | P1: Shell | Tasks | In Tasks |
| AMF-03 | P1: Shell | Tasks | In Tasks |
| AMF-04 | P1: Shell | Tasks | In Tasks |
| AMF-05 | P1: Shell | Tasks | In Tasks |
| AMF-06 | P1: Shell | Tasks | In Tasks |
| AMF-07 | P1: Shell | Tasks | In Tasks |
| AMF-08 | P1: Shell | Tasks | In Tasks |
| AMF-09 | P1: Agenda | Tasks | In Tasks |
| AMF-10 | P1: Agenda | Tasks | In Tasks |
| AMF-11 | P1: Agenda | Tasks | In Tasks |
| AMF-12 | P1: Agenda | Tasks | In Tasks |
| AMF-13 | P1: Agenda | Tasks | In Tasks |
| AMF-14 | P1: Agenda | Tasks | In Tasks |
| AMF-15 | P1: Agenda | Tasks | In Tasks |
| AMF-16 | P1: Agenda | Tasks | In Tasks |
| AMF-17 | P1: Agenda | Tasks | In Tasks |
| AMF-18 | P1: Agenda | Tasks | In Tasks |
| AMF-19 | P1: Agenda | Tasks | In Tasks |
| AMF-20 | P1: Agenda | Tasks | In Tasks |
| AMF-21 | P1: Agenda | Tasks | In Tasks |
| AMF-22 | P1: Agenda | Tasks | In Tasks |
| AMF-23 | P1: Agenda | Tasks | In Tasks |
| AMF-24 | P1: Agenda | Tasks | In Tasks |
| AMF-25 | P1: Agenda | Tasks | In Tasks |
| AMF-26 | P1: Alunas | Tasks | In Tasks |
| AMF-27 | P1: Alunas | Tasks | In Tasks |
| AMF-28 | P1: Alunas | Tasks | In Tasks |
| AMF-29 | P1: Alunas | Tasks | In Tasks |
| AMF-30 | P1: Alunas | Tasks | In Tasks |
| AMF-31 | P1: Alunas | Tasks | In Tasks |
| AMF-32 | P1: Alunas | Tasks | In Tasks |
| AMF-33 | P1: Alunas | Tasks | In Tasks |
| AMF-34 | P1: Experimentais | Tasks | In Tasks |
| AMF-35 | P1: Experimentais | Tasks | In Tasks |
| AMF-36 | P1: Experimentais | Tasks | In Tasks |
| AMF-37 | P1: Experimentais | Tasks | In Tasks |
| AMF-38 | P1: Experimentais | Tasks | In Tasks |
| AMF-39 | P1: Experimentais | Tasks | In Tasks |
| AMF-40 | P1: Créditos | Tasks | In Tasks |
| AMF-41 | P1: Créditos | Tasks | In Tasks |
| AMF-42 | P1: Créditos | Tasks | In Tasks |
| AMF-43 | P1: Créditos | Tasks | In Tasks |
| AMF-44 | P1: Créditos | Tasks | In Tasks |
| AMF-45 | P1: Estúdio | Tasks | In Tasks |
| AMF-46 | P1: Estúdio | Tasks | In Tasks |
| AMF-47 | P1: Estúdio | Tasks | In Tasks |
| AMF-48 | P1: Estúdio | Tasks | In Tasks |
| AMF-49 | P1: Estúdio | Tasks | In Tasks |
| AMF-50 | P1: Estúdio | Tasks | In Tasks |
| AMF-51 | P1: Interação | Tasks | In Tasks |
| AMF-52 | P1: Interação | Tasks | In Tasks |
| AMF-53 | P1: Interação | Tasks | In Tasks |
| AMF-54 | P1: Interação | Tasks | In Tasks |
| AMF-55 | P1: Interação | Tasks | In Tasks |
| AMF-56 | P1: Interação | Tasks | In Tasks |
| AMF-57 | P1: Interação | Tasks | In Tasks |
| AMF-58 | P1: Interação | Tasks | In Tasks |
| AMF-59 | P1: Interação | Tasks | In Tasks |
| AMF-60 | P1: Interação | Tasks | In Tasks |
| AMF-61 | P1: Interação | Tasks | In Tasks |
| AMF-62 | P1: Interação | Tasks | In Tasks |
| AMF-63 | P2: Qualidade | Tasks | In Tasks |
| AMF-64 | P2: Qualidade | Tasks | In Tasks |
| AMF-65 | P2: Qualidade | Tasks | In Tasks |
| AMF-66 | P2: Qualidade | Tasks | In Tasks |

**ID format:** `AMF-[NUMBER]` (admin mobile-first).

**Status values:** Pending → In Design → In Tasks → Implementing → Verified

**Coverage:** 66 total, 66 mapped to tasks, 0 unmapped - Tasks approval pending.

---

## Differences from the source

| Source shows | Product shows | Confirmed |
| ------------ | ------------- | --------- |
| Guia `redesign-marca`: admin desktop-first | Admin completo mobile-first, com shell adaptado ao viewport | y - AD-049 |
| Guia `redesign-marca`: composição rígida de grade semanal e painel, com bordas pesadas | Entrada Dia/Hoje, vistas mobile adaptadas, detalhe contextual e painéis/bordas mais contidos | y - AD-049 |
| AD-044: Semana como default do calendário | `/grade` sem parâmetros abre Dia na data atual do estúdio | y - AD-049 |
| `students-mobile.png` e `students-desktop.png`: filtros em chips de status/plano | Card com busca, selects de Status/Plano, `Aplicar filtros` e `Limpar filtros` | y - 2026-12-04 - usuário: "coisas que ficaram melhor: componente de filtro da tela students" |

## Sources

- Pedido do usuário em 2026-12-01: "a plataforma foi feita no modelo desktop first... definitivamente não está facil de usar... deveria ser mobile first... use outras ferramentas de admin como referencia".
- ![Agenda mobile](captures/agenda-mobile.png) - alvo de Design/Dia em 390 px: lista vertical, patinhos e bottom bar; binding desde a aprovação do Design em 2026-12-01.
- ![Detalhe da aula mobile](captures/occurrence-mobile.png) - alvo de Design do detalhe em 390 px, com resumo, participantes e ações antes da zona de perigo; binding desde a aprovação do Design em 2026-12-01.
- ![Alunas mobile](captures/students-mobile.png) - alvo de Design da lista e filtros em 390 px, sem formulário aberto; binding desde a aprovação do Design em 2026-12-01.
- ![Experimentais mobile](captures/experimentals-mobile.png) - alvo de Design da triagem operacional em 390 px; binding desde a aprovação do Design em 2026-12-01.
- ![Menu Mais mobile](captures/more-mobile.png) - alvo de Design do bottom sheet de destinos secundários em 390 px; binding desde a aprovação do Design em 2026-12-01.
- ![Agenda desktop](captures/agenda-desktop.png) - alvo de Design da Agenda com sidebar e painel lateral em 1280 px; binding desde a aprovação do Design em 2026-12-01.
- ![Alunas desktop](captures/students-desktop.png) - alvo de Design da lista com edição contextual em 1280 px; binding desde a aprovação do Design em 2026-12-01.
- ![Créditos desktop](captures/credits-desktop.png) - alvo de Design do resumo e ledger de créditos em 1280 px; binding desde a aprovação do Design em 2026-12-01.
- Respostas de esclarecimento e "Bora seguir", registradas em `context.md` e AD-049.
- `.specs/features/redesign-marca/captures/yogue-se-brand.html` - binding somente para tokens, Outfit, patinhos, voz e componentes mantidos; diferenças admin aprovadas acima.
- `PRD.md.txt` seções 4, 13 e 14 - funcionalidades administrativas, segurança e responsividade; a paleta provisória continua substituída pela AD-041.
- `.specs/STATE.md` AD-035, AD-041, AD-044 e AD-049 - autenticação, marca, comportamento anterior do calendário e nova direção.
- Código atual de `src/app/(admin)` e `src/modules/ui` - inventário das telas, ações e contratos preservados.
- Stripe, Attio, Shopify, Linear e Material 3 - non-binding, conforme URLs em `context.md`.

---

## Success Criteria

- [ ] Uma administradora consegue abrir a aula de hoje, consultar participantes e adicionar um agendamento em 390 px sem rolagem horizontal nem painel fora da viewport.
- [ ] Uma administradora consegue localizar uma aluna por nome ou telefone, abrir seus créditos e voltar ao mesmo contexto em 390 e 1280 px.
- [ ] Experimentais pendentes e próximas aparecem antes do histórico, sem perder a busca completa por telefone.
- [ ] Nenhuma listagem abre com formulários de criação/edição visíveis e todas as ações antigas continuam acessíveis.
- [ ] A interface mantém os tokens, Outfit, patinhos e voz Yogue-se sem reproduzir a aparência de Bootstrap ou WordPress.
- [ ] Todos os requisitos AMF-01 a AMF-66 possuem check e prova antes do fechamento.
