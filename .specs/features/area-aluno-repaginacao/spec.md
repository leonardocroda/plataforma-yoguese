# Repaginação da Área do Aluno Specification

**Approved**: 2026-12-24 - user: "ficou bom, vamos seguir para os proximos passos"

## Problem Statement

A primeira entrega da área do aluno funcionou, mas ficou visualmente distante do admin: no desktop a casca voltou a usar top bar em vez da sidebar, Meu calendário é uma lista simples em vez de uma agenda navegável por Dia, Semana e Mês, e telas como Home, Meus créditos, Meu perfil e Agendar aula usam espaçamentos e hierarquia diferentes entre si. A plataforma precisa parecer uma só experiência, então a área do aluno adota a mesma linguagem visual e a mesma casca responsiva do admin, preservando os tokens da marca e todas as regras já verificadas.

Esta feature revisa a forma dos requisitos ALU-30 (casca), ALU-33 (composição da Home no guia), ALU-81, ALU-85 e ALU-86 (Meu calendário em listas e corte de 20). Os demais critérios de dados, regras e ações da área do aluno continuam válidos (ver AD-055). Na revisão do protótipo, o usuário apontou que a Home só mostra a próxima ocorrência de cada aula fixa, então avisos de falta e cancelamentos de aula extra de datas distantes precisam estar disponíveis na visão Dia do calendário (AD-056). Na mesma revisão, pediu que agendar também pudesse ser feito pelo calendário, com a mesma lógica das demais ações (AD-057). Na revisão seguinte, pediu que o calendário mostrasse a agenda completa do estúdio em Dia, Semana e Mês como a Agenda do admin, com as aulas do aluno destacadas e as demais em branco com ocupação resumida por patinhos de vagas sem nomes, e que `Agendar` ficasse no card da aula elegível na visão Dia; também unificou o termo visível para toda aula não fixa como `Aula extra`, com `Aulas extras agendadas` na Home só quando houver alguma (AD-058).

## Goals

- [ ] A área do aluno usa a mesma casca do admin: sidebar no desktop (>=1024px) e header compacto + bottom bar no mobile/tablet estreito, com `Sair` no rodapé da sidebar e no menu do avatar no mobile.
- [ ] Meu calendário oferece as vistas Dia, Semana e Mês com abas, setas, seletor de data e `Hoje`, abrindo em Semana e navegando livremente pelo passado e pelo futuro sem o corte de 20.
- [ ] Meu calendário mostra a agenda completa do estúdio em Dia, Semana e Mês: as aulas do aluno aparecem destacadas com `Fixa` ou `Aula extra`, as demais ficam brancas com ocupação resumida por patinhos de vagas e sem nomes, e Semana/Mês ficam somente leitura.
- [ ] Na visão Dia, o aluno avisa falta em qualquer aula fixa futura elegível, cancela uma `Aula extra` futura do tipo MAKEUP e agenda diretamente no card da aula elegível da data, com as confirmações e regras existentes; Semana e Mês indicam apenas os dias com vaga.
- [ ] A Home mantém créditos e aulas fixas com patinhos/aviso, mostra `Aulas extras agendadas` somente quando há ao menos uma aula extra futura e usa `Agendar` como atalho.
- [ ] A tela `/aluno/repor`, agora titulada `Agendar aula`, e o atalho `Agendar` da Home continuam como a lista completa de aulas extras disponíveis e o motivo do vazio; Home, Meu calendário, Meus créditos, Meu perfil e Agendar aula adotam o padrão de página, painéis leves e espaçamento do admin, preservando a marca e o conteúdo funcional.
- [ ] Nenhuma regra de negócio, guarda de sessão, server action, rota ou tela do admin muda.
- [ ] Build, lint, testes e walk de browser fecham verdes.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Novas regras de crédito, reserva, aviso, cancelamento ou plano | A feature é de experiência; o domínio já está verificado e não muda |
| Novas server actions, migrations, mudanças de schema ou autenticação | A leitura do calendário passa a ler a agenda do estúdio e as opções elegíveis na janela escolhida; nenhuma escrita ou tabela nova |
| Alterações visuais no admin, no site público, no login ou na tela de nova senha | O pedido é da área do aluno; o admin é a referência e permanece igual |
| Alterar horário fixo pelo aluno (PRD 5.2), Pato Yoga Club, Avisos do estúdio na Home, edição de perfil ou retirada de aviso pelo aluno | Continuam fora por AD-054; esta feature não reabre esses recortes |
| Nomes, participantes, dados pessoais de outros alunos ou detalhe de aula no calendário do aluno | O aluno nunca vê dados de outros alunos; a agenda completa mostra só ocupação agregada por patinhos de vagas, e cards/opções elegíveis expõem no máximo horário, modalidade, status aplicável e contagem de vagas |
| Novas capacidades de calendário além de Dia/Semana/Mês | Sem arrastar, criar evento, sincronizar agenda ou exportar |
| Novo framework visual, paleta, tipografia ou modo escuro | A marca continua vinculante para tokens, Outfit, pílulas, patinhos e voz |
| Paginação, rolagem infinita ou virtualização | Listas e calendários seguem a rolagem do documento |
| PWA ou aplicativo nativo | O produto continua sendo uma aplicação web responsiva |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Casca responsiva | Mesmo breakpoint único de 1024px e as dimensões do admin: sidebar de 232px no desktop, header compacto de 60px e bottom bar de 72px abaixo de 1024px | Consistência literal com o admin; escolha "Sidebar + bottom; Sair no avatar" | y - AD-055 |
| Menu do avatar no mobile | Bottom sheet no padrão do menu `Mais` do admin, com nome do aluno e `Sair`, foco contido, `Escape` fecha e foco volta ao gatilho | AD-055 escolheu `Sair` no avatar em vez do topo ou do perfil | y - AD-055 |
| Ícones dos destinos | Reusar os ícones existentes onde couber (`agenda`, `creditos`, `alunos`) e criar ícones de traço local no mesmo estilo para Home e Meu perfil, se não houver equivalente | O kit atual não tem Home nem Perfil; os ícones seguem traço local de 20px | n |
| Meu calendário | Vistas Dia/Semana/Mês na rota `/aluno/calendario` com `view=dia\|semana\|mes` e `data=AAAA-MM-DD`; padrão Semana de hoje | Escolhas "Substituir; navegação livre" e "Semana (Recomendado)" | y - AD-055 |
| Vistas adaptadas por viewport | Semana e Mês no desktop em grade seg–dom; abaixo de 1024px Semana vira escolha de dias que abre Dia e Mês vira lista de dias com aula ou vaga que abre Dia; Dia é lista vertical em qualquer largura; todos os dias mostram a agenda completa do estúdio de forma compacta | Mesmo comportamento responsivo já aprovado para a Agenda do admin (AD-049) e escolha de agenda completa do estúdio; dias com vaga precisam ser alcançáveis também no mobile (AD-057, AD-058) | y - AD-055, AD-057, AD-058 |
| Histórico livre | O calendário gera as ocorrências da agenda do estúdio e as próprias ocorrências do aluno para a janela escolhida, no passado e no futuro, sem limite de 20; sessões futuras continuam materializadas sob demanda | A escolha foi navegação livre; o corte de 20 era da lista antiga (ALU-85) | y - AD-055 |
| Status e rótulos das aulas | A aula do aluno usa tipo `Fixa` (vínculo fixo) ou `Aula extra` (qualquer reserva não fixa: MAKEUP, EXPERIMENTAL ou SINGLE) e status `Agendada`, `Presença`, `Cancelada` ou `Falta`; a aula de outro aluno/estúdio usa status de sessão do admin `Agendada`, `Bloqueada` ou `Cancelada`, sem tipo pessoal | As regras de status do calendário continuam iguais; o usuário unificou os tipos não fixos visíveis em `Aula extra` (AD-058) | y - AD-058 |
| Conteúdo do calendário do aluno | Agenda completa do estúdio no período, com todas as ocorrências de aulas ativas, não apenas as do aluno; as próprias aulas ficam destacadas em `--pessego` com borda preta e as demais em `--pena` com borda `--linha`; cada card em Dia/Semana mostra horário, modalidade, status aplicável e `VacancyDucks` com resumo acessível `N vagas livres de M`, sem nomes/participantes; cards elegíveis em Dia incorporam `Agendar`; Semana/Mês mostram apenas indicadores de vaga | O usuário pediu a agenda completa do estúdio como no admin, com destaque das próprias aulas, ocupação resumida por patinhos de vagas e sem nomes (AD-058) | y - AD-058 |
| O que a repaginação mexe na Home | Mantém créditos, aulas fixas com patinhos e aviso; a lista `Aulas extras agendadas` aparece somente quando há ao menos uma aula extra futura com status `Agendada`, incluindo MAKEUP, EXPERIMENTAL e SINGLE, com `Cancelar aula extra` apenas em MAKEUP futuro `Agendada`; sem seção vazia ou mascote para extras; atalho `Agendar` e textos de crédito de reposição preservados; abandona a composição das capturas do guia | Escolha "Toda a área; repaginar a Home também" e decisão de terminologia/seção condicional (AD-055, AD-058) | y - AD-055, AD-058 |
| Materiais padrão de tela | Reusar `PageHeader`, `StatePanel`, `ConfirmDialog`, `ActionFeedback`, `VacancyDucks`, `Icon`, `Chip` e botões do kit; sem framework visual novo | Coerência com o admin e marca (AD-041, AD-049) | y - AD-055 |
| Espaçamento e container | Todas as telas do aluno usam o mesmo container de página, o mesmo padrão de cabeçalho com um único `h1` e o mesmo ritmo de seções; valores exatos ficam no Design | Resolve o espaçamento irregular apontado pelo usuário sem inventar telas novas | y - AD-055 |
| Viewports de aceite | 320, 360, 390, 768, 1024, 1280 e 1440px, os mesmos do admin mobile-first | Mesmo padrão de aceite responsivo da plataforma | y |
| Ações de aula no calendário | Na visão Dia, cada aula fixa futura elegível do aluno mostra `Avisar que não vou` com a confirmação existente, e cada `Aula extra` futura do tipo MAKEUP com status `Agendada` mostra `Cancelar aula extra` com a confirmação existente; Semana e Mês ficam sem ações e abrem Dia; aulas de estúdio sem vínculo/reserva do aluno não têm ações de aviso/cancelamento | O aluno precisa agir sobre suas aulas de qualquer data, não só na próxima ocorrência de cada fixo mostrada na Home; respostas "Só na visão Dia (Recomendado)" e "Sim, também no Dia (Recomendado)", com o termo `Aula extra` (AD-056, AD-058) | y - AD-056, AD-058 |
| Agendamento de aula extra no calendário | Na visão Dia, o card da ocorrência do estúdio que tem opção elegível naquela data mostra `Agendar` dentro do próprio card, usando as mesmas regras, escolha de crédito e vagas de `/aluno/repor`, sem seção separada; a confirmação usa `Agendar aula` e os textos de AD-058; Semana e Mês mostram apenas `1 turma com vaga` / `N turmas com vaga`, sem controles; `/aluno/repor` tem título `Agendar aula` e o atalho da Home é `Agendar` | O usuário pediu `Agendar` diretamente no card elegível na visão Dia e o fluxo `Agendar aula`, mantendo a lógica existente (AD-058; forma anterior da AD-057 substituída) | y - AD-058 |
| Terminologia visível | `Aula extra` designa toda aula não fixa agendada (reposição, experimental ou avulsa) e seus cards; `Aulas extras agendadas` é o título da seção condicional da Home; `Agendar` é botão/atalho; `Agendar aula` é título de tela/confirmação; `Cancelar aula extra` é a ação de cancelamento; créditos continuam `crédito(s) de reposição`; rota `/aluno/repor`, tipos internos e actions não mudam | Decisão de terminologia do usuário para distinguir a aula extra da aula fixa sem alterar domínio, crédito, rota ou contratos internos (AD-058) | y - AD-058 |
| Nada novo de backend | Sem novas actions, migrations, schema ou regras; a leitura do calendário passa a ler a agenda completa do estúdio na janela escolhida e as opções elegíveis, derivando ocupação agregada sem consultar ou expor dados pessoais de outros alunos; as ações do calendário reutilizam as server actions e regras já verificadas | A feature é de experiência; as ações do calendário reutilizam as server actions e regras já verificadas (AD-056, AD-057, AD-058) | y - AD-056, AD-057, AD-058 |

**Open questions:** none - all resolved or logged above (AD-055, AD-056, AD-057, AD-058).

### Implicit-requirement dimensions

- **Input validation and bounds:** `view` e `data` são validados na URL com fallback para Semana de hoje (ALUV-16); a mudança de mês limita o dia ao último dia do mês de destino (ALUV-14). Actions existentes mantêm seus validadores de servidor (ALUV-52, ALUV-59 a ALUV-65, ALUV-68 a ALUV-72); a leitura da agenda do estúdio respeita a janela selecionada (ALUV-17, ALUV-22).
- **Failure and partial failure:** falha de leitura em cada tela vira estado de erro com `Tentar de novo`, nunca vazio nem erro cru (ALUV-28, ALUV-35, ALUV-37, ALUV-40, ALUV-42); falha de uma ação no Dia mantém o dia selecionado com feedback de erro (ALUV-65) e falha de agendamento mantém o dia, a agenda do estúdio e o card elegível com `Agendar` para retry, sem virar estado vazio (ALUV-72); as mutações existentes continuam nas transações atuais (ALUV-52).
- **Idempotency, retry and duplicates:** nenhuma mutação nova; a agenda do estúdio e as próprias ocorrências são mescladas sem duplicar slots, datas ou reservas (ALUV-17, ALUV-71); navegação e retry são GET (ALUV-12 a ALUV-15, ALUV-28).
- **Auth boundaries and rate limits:** as guardas de sessão continuam iguais (ALUV-06, ALUV-07); a agenda completa expõe somente ocupação agregada e vagas, nunca participantes ou dados de outros alunos (ALUV-18, ALUV-75); nenhum endpoint novo de mutation é criado e as actions continuam exigindo sessão `ALUNO` (ALUV-52); rate limit fica N/A porque não nasce superfície nova de autenticação ou escrita.
- **Concurrency and ordering:** a leitura ordena por data, hora e chave (ALUV-17); a composição agregada de ocupação vem da mesma leitura consistente da agenda (ALUV-18, ALUV-75); nenhuma transição de estado muda, então as garantias de concorrência existentes permanecem (ALUV-52).
- **Data lifecycle and expiry:** N/A porque nenhum dado, schema, retenção ou expiração muda; o calendário reflete créditos, reservas, status, ocupação e opções elegíveis calculados na leitura como hoje (ALUV-18 a ALUV-21, ALUV-68 a ALUV-76).
- **Observability:** N/A porque não há integração, métrica ou log novo; erros aparecem só como estado de erro sem mensagem interna do banco.
- **External-dependency failure:** N/A porque a feature não chama serviço externo nem adiciona dependência de runtime.
- **State-transition integrity:** nenhuma transição de aviso, reserva ou crédito é alterada (ALUV-52); o agendamento pelo Dia usa a mesma transição de `bookMakeupAction` (ALUV-68 a ALUV-72) e o estado de visualização vive na URL e se reconcilia por fallback (ALUV-12 a ALUV-16).

---

## User Stories

### P1: Casca responsiva da área do aluno ⭐ MVP

**User Story**: Como aluno, quero navegar pela minha área com a mesma casca do admin, para usar a plataforma com a mesma previsibilidade em qualquer aparelho.

**Why P1**: Todas as telas do aluno vivem dentro da casca; a sidebar no desktop e o menu do avatar no mobile são a base da consistência pedida.

**Acceptance Criteria** (each line is one EARS pattern):
1. WHEN any student route renders at 1024px or wider THEN the system SHALL show a sidebar with the Yogue-se wordmark, the destinations `Home`, `Meu calendário`, `Meus créditos` and `Meu perfil` with icons, and a footer with the student's initials, name and `Sair`, and SHALL NOT show a bottom navigation or the former desktop top navigation. <!-- ALUV-01 -->
2. WHEN any student route renders below 1024px THEN the system SHALL show a compact top header with the Yogue-se wordmark and the student's initials avatar button, and a bottom navigation with the four destinations and icons, and SHALL NOT show the sidebar or a top list of destinations. <!-- ALUV-02 -->
3. WHEN the student activates the avatar button in the compact header THEN the system SHALL open a dialog menu showing the student's name and `Sair`; WHILE it is open the system SHALL contain focus; WHEN the student presses `Escape`, activates the close control or taps the backdrop THEN the dialog SHALL close and return focus to the avatar button. <!-- ALUV-03 -->
4. WHEN the student is on a student route THEN the system SHALL mark the matching destination with `aria-current="page"` and the active visual state in the navigation visible at that viewport, including nested routes below `/aluno/calendario`, `/aluno/creditos` and `/aluno/perfil`. <!-- ALUV-04 -->
5. WHEN the student activates `Sair` in the sidebar footer or in the avatar menu THEN the system SHALL submit the existing logout action, clear the session and redirect to `/login`. <!-- ALUV-05 -->
6. IF a student route is opened without an `ALUNO` session THEN the system SHALL redirect to `/login`; IF it is opened with an `ADMIN` session THEN the system SHALL redirect to `/grade`; WHILE a password change is pending THEN the system SHALL redirect to `/nova-senha`. <!-- ALUV-06 -->
7. IF an `ALUNO` session has no linked student THEN the system SHALL show the access-denied state with `Sair` and SHALL NOT render the student navigation or any student data. <!-- ALUV-07 -->
8. WHEN any student route or shell state renders at 320, 360, 390, 768, 1024, 1280 or 1440px THEN the system SHALL keep `document.documentElement.scrollWidth` less than or equal to `document.documentElement.clientWidth`, and WHILE the bottom navigation is visible SHALL keep the last interactive control fully visible above it and the safe area. <!-- ALUV-08 -->
9. WHILE a student route is loading THEN the system SHALL announce `Respirando fundo…` in an element with `role="status"` inside the shell, without horizontal overflow. <!-- ALUV-09 -->
10. The system SHALL use the same 1024px single breakpoint and the admin shell dimensions: a 232px sidebar at 1024px or wider, and a 60px compact header with a 72px bottom bar below 1024px. <!-- ALUV-10 -->

**Independent Test**: At 390, 1024 and 1280px, open each student route, check sidebar/header/bottom bar visibility and dimensions, active destination and `aria-current`, open the avatar menu by keyboard and close with `Escape`, click `Sair`, and verify every guard state (anonymous, admin, pending password, unlinked student).

---

### P1: Meu calendário navegável Dia/Semana/Mês com agenda do estúdio, destaque e ações no Dia ⭐ MVP

**User Story**: Como aluno, quero consultar a agenda completa do estúdio em Dia, Semana e Mês como a Agenda do admin e agir sobre minhas aulas de qualquer data, para entender a rotina do estúdio, ver minhas aulas destacadas, avisar faltas, cancelar aulas extras e agendar uma aula sem depender só dos atalhos da Home.

**Why P1**: É a mudança funcional mais visível do pedido: substitui as listas atuais por uma agenda navegável com a agenda completa do estúdio, destacando as aulas do aluno e resumindo a ocupação das demais por patinhos de vagas sem nomes; a visão Dia também resolve avisos, cancelamentos e agendamentos em datas que a Home não alcança (AD-056, AD-057, AD-058).

**Acceptance Criteria** (each line is one EARS pattern):
1. WHEN the student opens `/aluno/calendario` without `view` and `data` THEN the system SHALL show the `Semana` view for the Monday-to-Sunday week that contains `todayInStudio()`. <!-- ALUV-11 -->
2. WHEN the calendar renders THEN the system SHALL show the view tabs `Dia`, `Semana` and `Mês`, previous and next period controls, a date picker and `Hoje`, with the active view marked in the tabs. <!-- ALUV-12 -->
3. WHEN the student selects `Dia`, `Semana` or `Mês` THEN the system SHALL switch to that view, keep the selected date and update `view` and `data` in the URL. <!-- ALUV-13 -->
4. WHEN the student uses the previous or next control THEN the system SHALL move the period by one day in `Dia`, by one Monday-to-Sunday week in `Semana` and by one month in `Mês`, clamping the day to the last day of the target month. <!-- ALUV-14 -->
5. WHEN the student picks a date in the date picker or activates `Hoje` THEN the system SHALL select that date, or today in studio time respectively, in the current view and update `view` and `data` in the URL. <!-- ALUV-15 -->
6. IF `view` is not one of `dia`, `semana` or `mes`, or `data` is missing or not a valid `YYYY-MM-DD` date THEN the system SHALL fall back to the `Semana` view for today in studio time without mutating data or exposing another student's classes. <!-- ALUV-16 -->
7. The system SHALL show every studio class occurrence in the selected window, from all active studio class slots in that window, and SHALL mark as the student's own each occurrence linked to an active fixed enrollment or any booking of type `FIXED`, `MAKEUP`, `EXPERIMENTAL` or `SINGLE` without duplicating, ordered by date, start time and key. <!-- ALUV-17 -->
8. WHEN an occurrence appears in `Dia` or `Semana` THEN the system SHALL show its date context, start time, modality, applicable status and an occupancy summary rendered with the admin-style vacancy ducks and an accessible `N vagas livres de M` label, without any participant name or identity; occurrences owned by the student SHALL show type label `Fixa` or `Aula extra` and own status `Agendada`, `Presença`, `Cancelada` or `Falta`, and non-owned studio occurrences SHALL show their studio session status `Agendada`, `Bloqueada` or `Cancelada`. <!-- ALUV-18 -->
9. WHEN an occurrence owned by the student is cancelled or blocked by the studio, a holiday or a closure THEN `Dia` and `Semana` SHALL show the student's class as `Cancelada` and `Mês` SHALL keep the day's own-class indicator; non-owned studio occurrences blocked or cancelled SHALL show `Bloqueada` or `Cancelada` respectively in `Dia` and `Semana`. <!-- ALUV-19 -->
10. WHEN a class owned by the student is past and has no absence notice or cancellation record THEN `Dia` and `Semana` SHALL show it as `Presença`. <!-- ALUV-20 -->
11. WHEN the student registers an absence notice, books a makeup or cancels a makeup THEN the calendar SHALL show the updated own occurrence, status, eligible-option card state, occupancy summary and availability indicators on the next render of any view. <!-- ALUV-21 -->
12. The calendar SHALL allow reaching any valid past or future date through its controls and SHALL NOT apply the former 20-class history limit, showing the studio agenda and the student's own occurrences in the window of the selected period. <!-- ALUV-22 -->
13. WHEN `Dia` is displayed THEN the system SHALL show that day's complete studio agenda as a vertical list ordered by start time with each occurrence card showing the applicable fields from ALUV-18, or a clear empty state when the day has no studio classes. <!-- ALUV-23 -->
14. WHILE `Semana` is displayed at 1024px or wider THEN the system SHALL show a seven-column Monday-to-Sunday grid with weekday and date headers that open `Dia` for that date, each day's complete studio agenda as compact cards with time, modality, applicable status, own type label when applicable and occupancy summary, and the availability indicator required by ALUV-73. <!-- ALUV-24 -->
15. WHILE `Semana` is displayed below 1024px THEN the system SHALL present the seven days of the week as a chooser showing weekday, date, total studio class count, an own-class highlight (`1 sua aula` / `N suas aulas`) when the day has student-owned occurrences and the availability indicator required by ALUV-73 when the day has eligible options, and activating a day SHALL open `Dia` for that date. <!-- ALUV-25 -->
16. WHILE `Mês` is displayed at 1024px or wider THEN the system SHALL show the month grid starting on Monday with weekday labels `Seg` to `Dom`, each in-month day showing its day number, total studio class count (`N aulas`), an own-class highlight (`1 sua aula` / `N suas aulas`) when the day has student-owned occurrences and the availability indicator required by ALUV-73 when the day has eligible options, opening `Dia` for that date, and days outside the month muted and not navigable. <!-- ALUV-26 -->
17. WHILE `Mês` is displayed below 1024px THEN the system SHALL list only the days that have studio classes or eligible makeup options, each showing the day summary with date, total studio class count, own-class highlight when applicable and availability indicator when applicable, opening `Dia` for that date, or a clear empty state when the month has neither. <!-- ALUV-27 -->
18. IF reading the calendar, the studio agenda or the eligible makeup options fails THEN the system SHALL show an error state with `Tentar de novo` preserving the current `view` and `data` in the retry URL, without presenting the failure as an empty period or exposing the internal error. <!-- ALUV-28 -->
19. WHEN `Dia` shows a future fixed class eligible to receive an absence notice THEN the system SHALL show `Avisar que não vou` and SHALL require the existing confirmation dialog before calling the existing notice action, without mutating before confirmation. <!-- ALUV-59 -->
20. WHEN the student confirms a notice in `Dia` and the action succeeds THEN the system SHALL keep `view=dia` and the selected `data`, refresh the day with the resulting `Cancelada` or `Falta` status in the agenda and show the existing success feedback and the corresponding at-least-24h credit or under-24h no-credit message. <!-- ALUV-60 -->
21. WHEN a future fixed class in `Dia` already has an absence notice THEN the system SHALL show the disabled `Aviso registrado` state with the existing at-least-24h or under-24h message, without offering a second notice. <!-- ALUV-61 -->
22. WHEN a class in `Dia` is past, cancelled without a student notice, blocked, studio-cancelled, or is not an eligible future fixed occurrence of the student (including `Aula extra` bookings and other studio classes) THEN the system SHALL NOT show `Avisar que não vou`. <!-- ALUV-62 -->
23. WHEN `Dia` shows a future `Aula extra` booking of type MAKEUP with status `Agendada` THEN the system SHALL show `Cancelar aula extra` and SHALL require the existing confirmation dialog before calling the existing makeup cancellation action; `Aula extra` bookings of type EXPERIMENTAL or SINGLE SHALL NOT show cancellation. <!-- ALUV-63 -->
24. WHEN the student confirms cancellation of an `Aula extra` booking in `Dia` and the action succeeds THEN the system SHALL keep `view=dia` and the selected `data`, refresh the day with the resulting status and credit outcome under the existing at-least-24h or under-24h rule, and show the existing success feedback with `Aula extra cancelada`. <!-- ALUV-64 -->
25. IF an action triggered from `Dia` fails THEN the system SHALL keep the selected day visible and show the existing error feedback in `role="alert"` without exposing internal details. <!-- ALUV-65 -->
26. The `Semana` and `Mês` views SHALL NOT render `Avisar que não vou`, `Cancelar aula extra` or `Agendar` controls, and activating a day in them SHALL keep opening `Dia` for that date. <!-- ALUV-66 -->
27. WHEN a calendar day action, including a makeup booking, shows feedback below 1024px and the bottom navigation is visible THEN the feedback SHALL NOT be obscured by the bottom navigation or the safe area. <!-- ALUV-67 -->
28. WHEN `Dia` displays a studio occurrence for which the date has an eligible makeup option THEN that occurrence's card SHALL include an `Agendar` action ordered with the day's agenda, using the same eligibility, credit selection and available/total spots as `/aluno/repor`, and the view SHALL NOT render a separate booking section or list outside the card. <!-- ALUV-68 -->
29. WHEN the selected date in `Dia` has no eligible makeup option, including when the student lacks a valid available credit, reached the weekly makeup limit, already has an active class that day, or no future scheduled class has an open spot THEN the system SHALL NOT show any `Agendar` action or other booking control on that day, while still showing the day's complete studio agenda. <!-- ALUV-69 -->
30. WHEN the student activates `Agendar` on an eligible studio occurrence card in `Dia` THEN the system SHALL require the existing confirmation dialog with title `Agendar aula`, body `Você usará 1 crédito para agendar esta aula. Deseja confirmar?`, `Confirmar agendamento` and `Voltar` before calling the existing makeup booking action, without mutating before confirmation. <!-- ALUV-70 -->
31. WHEN the student confirms a makeup booking from an eligible card in `Dia` and the action succeeds THEN the system SHALL keep `view=dia` and the selected `data`, refresh the day with that occurrence now highlighted as an own `Aula extra` in `Agendada` status showing `Cancelar aula extra`, remove `Agendar` from that card, keep the rest of the studio agenda, show the success feedback `Aula extra agendada para ...`, and reflect the new booking, credit and availability on the next render of Home, Meus créditos and every calendar view. <!-- ALUV-71 -->
32. IF a makeup booking triggered from `Dia` fails THEN the system SHALL keep the selected date and full studio agenda visible, keep the eligible card with `Agendar` available for retry and show the existing error feedback in `role="alert"` without exposing internal details, and SHALL NOT turn the day into an empty state or lose the `view` and `data` URL. <!-- ALUV-72 -->
33. WHEN `Semana` or `Mês` renders and a day has at least one eligible makeup option THEN the day SHALL show the discreet indicator `1 turma com vaga` or `N turmas com vaga` without any booking control; activating that day SHALL open `Dia` for that date, and the indicator SHALL update after a booking, cancellation or notice on the next render. <!-- ALUV-73 -->
34. The system SHALL visually distinguish the student's own occurrences from other studio occurrences in every calendar view using an accent background (`--pessego`) with black border for own cards in `Dia`/`Semana` and neutral white (`--pena`) with `--linha` border for all non-own studio cards, and in `Mês` SHALL show an accent own-class indicator (`1 sua aula` / `N suas aulas`) on each day containing own occurrences. <!-- ALUV-74 -->
35. The system SHALL derive occupancy summaries from aggregate studio composition only, displaying admin-style `VacancyDucks` and an accessible `N vagas livres de M` label for own and non-own occurrences, and SHALL NOT render any other participant's name, avatar, identity, notice, credit or personal data in any calendar view or eligible option card. <!-- ALUV-75 -->
36. All student-facing copy for booking and non-fixed classes SHALL use `Aula extra` for own non-fixed occurrence cards and for the Home section `Aulas extras agendadas`, `Agendar` for card/Home/list booking buttons and the Home shortcut, `Agendar aula` for the `/aluno/repor` title and booking confirmation title, `Você usará 1 crédito para agendar esta aula. Deseja confirmar?` with `Confirmar agendamento` / `Voltar`, success `Aula extra agendada para ...`, and `Cancelar aula extra` for cancellation; credit names (`crédito(s) de reposição`), `/aluno/repor` and internal action/type names SHALL remain unchanged. <!-- ALUV-76 -->

**Independent Test**: Open `/aluno/calendario` with fixed classes, makeup/experimental/single bookings, notices, studio-cancelled classes, past classes, other studio classes and eligible makeup options; verify the default Semana, switch views, navigate with arrows, date picker and `Hoje`, deep-link past and future months beyond 20 classes, test invalid `view`/`data`, all three views at 320/390/768/1024/1280px, empty studio days/months and a forced read failure of the calendar, agenda or options. Verify the complete studio agenda appears in all views, own classes use `Fixa`/`Aula extra` and accent highlight while other studio classes stay white with `VacancyDucks` summaries and no participant names; verify `Mês` day counts, own highlights and availability indicators. In `Dia`, register an absence notice from Home and from the calendar on a far-future fixed class in both notice time bands, check the disabled registered state and ineligible classes, cancel a future MAKEUP `Aula extra` from `Dia`, book an eligible option directly from its card in `Dia` (checking `Agendar aula` confirmation, the new own `Aula extra`/`Agendada` with `Cancelar aula extra`, the rest of the studio agenda, feedback and Home/credit refresh), verify days with no eligible option show no `Agendar`, force both action failures and check feedback above the bottom bar. Confirm `Semana` and `Mês` show only the discreet `N turmas com vaga` indicators, keep booking/notice/cancel controls absent, open `Dia` when a day is activated and update indicators after booking/canceling. Confirm `/aluno/repor` (`Agendar aula`) and the Home `Agendar` shortcut still list the same eligible options and the conditional `Aulas extras agendadas` section.

---

### P1: Home repaginada no padrão do admin ⭐ MVP

**User Story**: Como aluno, quero que minha Home use a mesma clareza visual das telas do admin, para encontrar créditos, aulas fixas e aulas extras sem estranhar a plataforma.

**Why P1**: A Home é a primeira tela após o login e hoje segue uma composição própria do guia; a escolha do usuário foi repaginar a Home também.

**Acceptance Criteria** (each line is one EARS pattern):
1. WHEN the student opens `/aluno` THEN the system SHALL present the Home in the admin visual language, with one page header whose title includes the student's name, light `--pena` panels and list rows separated by `--linha`, and consistent section spacing, keeping brand tokens, pill buttons, chips and vacancy ducks, and SHALL NOT use the former guide composition of the oversized greeting with full-width 2px black section rules. <!-- ALUV-29 -->
2. WHEN the Home shows credits THEN the system SHALL keep the credits summary with the available count, the expiry hint rules and the `Agendar` button only while the student can book; IF the student has no available unexpired credit THEN the Home SHALL show zero credits, omit the expiry hint and hide `Agendar`. <!-- ALUV-30 -->
3. WHEN the Home lists fixed classes THEN `Suas aulas fixas` SHALL show the upcoming classes in chronological order with day and time, modality, relative time, the 8 vacancy ducks with the student's own duck highlighted, and `Avisar que não vou` only when the class accepts a notice, showing the disabled `Aviso registrado` state and the at-least-24h or under-24h message once a notice exists. <!-- ALUV-31 -->
4. WHEN the student has at least one future non-fixed booking with status `Agendada` THEN the Home SHALL show the section `Aulas extras agendadas` with those bookings in chronological order, each with date, time, modality and `Aula extra`, showing `Cancelar aula extra` only for future bookings of type MAKEUP with status `Agendada`; WHEN there is none THEN the Home SHALL omit the `Aulas extras agendadas` section entirely and SHALL NOT show an empty state or mascot for it. <!-- ALUV-32 -->
5. IF the student has no upcoming fixed class THEN `Suas aulas fixas` SHALL show its empty state and SHALL NOT offer any notice button. <!-- ALUV-33 -->
6. WHEN the student confirms a notice or cancels an `Aula extra` from the Home and the action succeeds THEN the system SHALL show the existing success feedback and refresh the Home with the updated fixed classes, credits and `Aulas extras agendadas` section; IF the action fails THEN the system SHALL show the error message without losing the screen, and WHILE the bottom navigation is visible the feedback SHALL NOT be obscured by it. <!-- ALUV-34 -->
7. IF reading the Home data fails THEN the system SHALL show the error state with `Tentar de novo` pointing to `/aluno`, without exposing the internal error. <!-- ALUV-35 -->

**Independent Test**: Render the Home at 390 and 1280px with fixed classes, notices in both time bands, credits near and far from expiry, no credits, future MAKEUP/EXPERIMENTAL/SINGLE extras, and no extras; confirm the new composition, the conditional `Aulas extras agendadas` section and every existing message/state, verify only future MAKEUP extras expose `Cancelar aula extra`, and verify the refresh after notice/cancel; force a read error and check the retry.

---

### P1: Créditos, Perfil e Agendar aula repaginados ⭐ MVP

**User Story**: Como aluno, quero que todas as telas da minha área sigam o mesmo padrão de página e espaçamento do admin, para que nenhuma pareça ter sido feita em outro produto.

**Why P1**: A consistência visual da área inteira foi pedida explicitamente e três telas ainda misturam títulos, réguas pesadas e espaçamentos diferentes.

**Acceptance Criteria** (each line is one EARS pattern):
1. WHEN `/aluno/creditos` renders THEN the system SHALL use the admin page header, light `--pena` panels with `--linha` borders and consistent spacing while keeping the effective status labels, the available-credit count and expiry hint, each credit's source, generation date, expiry date, used occurrence and transaction history. <!-- ALUV-36 -->
2. IF the student has no credits THEN `/aluno/creditos` SHALL show its existing empty state; IF reading the credits fails THEN the system SHALL show the error state with `Tentar de novo` pointing to `/aluno/creditos`, without exposing the internal error. <!-- ALUV-37 -->
3. WHEN `/aluno/perfil` renders THEN the system SHALL use the admin page header, light panels and consistent spacing for `Seus dados` and `Aulas fixas ativas`, keeping every field, the `não informado` fallbacks and the active-fixed-classes empty state. <!-- ALUV-38 -->
4. The `/aluno/perfil` screen SHALL NOT render any `input`, `select`, `textarea` or editing action, nor another student's data. <!-- ALUV-39 -->
5. IF reading the profile fails THEN `/aluno/perfil` SHALL show the error state with `Tentar de novo` pointing to `/aluno/perfil`, without exposing the internal error. <!-- ALUV-40 -->
6. WHEN `/aluno/repor` renders THEN the system SHALL use the admin page header with title `Agendar aula` and description `Escolha uma aula com vaga livre para usar um crédito.`, light rows for eligible classes grouped by date with time, modality, free/total spots and an `Agendar` button, the confirmation dialog before booking, the `Voltar para a Home` link and consistent spacing. <!-- ALUV-41 -->
7. IF there is no eligible class THEN `/aluno/repor` SHALL show the empty state titled `Nenhuma aula disponível para agendar` with the reason and no confirmation control; IF reading the options fails THEN the system SHALL show the error state with `Tentar de novo` pointing to `/aluno/repor`, without exposing the internal error. <!-- ALUV-42 -->
8. WHEN the student confirms a makeup booking on `/aluno/repor` THEN the system SHALL show the feedback defined by ALUV-76 or the existing error feedback through `role="status"` or `role="alert"` and refresh the screen with the result; WHILE the bottom navigation is visible the feedback SHALL NOT be obscured by it. <!-- ALUV-43 -->
9. The system SHALL use one page container width and horizontal padding across Home, Meu calendário, Meus créditos, Meu perfil and Agendar aula, with one `h1` page title per screen, the same page-header pattern and a consistent vertical rhythm between sections. <!-- ALUV-44 -->
10. WHEN any student screen has a legitimate empty state versus a read failure THEN the system SHALL keep the two states visually distinct, using the shared state treatment and offering `Tentar de novo` only for errors. <!-- ALUV-45 -->

**Independent Test**: Open `/aluno/creditos`, `/aluno/perfil` and `/aluno/repor` at 390 and 1280px with complete, empty and failing data; compare page header, panel style and spacing with the admin and with the Home; check the `Agendar aula` title, `Agendar` buttons and dialog copy, read-only profile has no form control and booking feedback stays above the bottom bar.

---

### P1: Interação, acessibilidade e regras preservadas ⭐ MVP

**User Story**: Como aluno, quero usar a área por toque e teclado com foco previsível e confirmações seguras, sem que a repaginação altere nenhuma regra conquistada.

**Why P1**: Os novos controles de calendário e o menu do avatar precisam do mesmo padrão de interação do admin e não podem regredir o domínio.

**Acceptance Criteria** (each line is one EARS pattern):
1. The system SHALL provide a touch target of at least 44 by 44 CSS px for every interactive control in the student area, including navigation items, the avatar button, calendar tabs, period arrows, date picker, day links and class actions. <!-- ALUV-46 -->
2. WHEN the user navigates by keyboard through any student screen THEN every link, tab, calendar control, menu trigger and action SHALL be reachable in visual order and SHALL show the brand focus ring when focused. <!-- ALUV-47 -->
3. WHEN a menu or confirmation dialog opens THEN the system SHALL contain focus while it is open, SHALL close non-destructive menus with `Escape`, and SHALL return focus to the control that opened it when it closes. <!-- ALUV-48 -->
4. WHILE the user prefers reduced motion THEN student panels, menus, dialogs and feedback SHALL have no motion transition. <!-- ALUV-49 -->
5. The system SHALL keep document scrolling for student lists and calendar views and SHALL NOT introduce a nested vertical scroll container. <!-- ALUV-50 -->
6. WHILE a student mutation, including a `Dia` action or card booking in Meu calendário, is pending THEN its submit control SHALL be disabled against duplicate submission; WHEN two student mutations succeed consecutively on the same screen THEN the server-rendered data SHALL refresh after both. <!-- ALUV-51 -->
7. The feature SHALL NOT change any existing student or admin server action contract, credit rule, booking rule, notice rule, cancellation rule, auth guard or URL of an existing screen, and the calendar day actions and card booking SHALL reuse the existing notice, makeup cancellation and makeup booking actions and their guards; `/aluno/repor` and the Home `Agendar` shortcut SHALL remain available with their current behavior, subject only to the presentation and copy revisions in AD-058. <!-- ALUV-52 -->

**Independent Test**: At 390 and 1280px, traverse every student screen by keyboard and touch, measure interactive targets, open and close the avatar menu and confirmations, enable reduced motion, submit two mutations in a row (including a calendar Day card booking followed by a cancellation), verify no participant names appear in the studio agenda, and run the existing domain/action suites unchanged.

---

### P2: Marca e qualidade de entrega

**User Story**: Como equipe do Yogue-se, quero que a repaginação preserve a marca e feche com build, testes e walk verdes, para entregar uma área do aluno coerente sem regressão.

**Why P2**: É o fechamento transversal depois que as telas já estão implementadas.

**Acceptance Criteria** (each line is one EARS pattern):
1. The system SHALL preserve the exact existing Yogue-se color tokens, Outfit font, pill buttons, chips, vacancy ducks, mascot placement and voice, without introducing another palette, typeface or visual framework. <!-- ALUV-53 -->
2. All new or changed student copy SHALL use `aluno` as the neutral term and SHALL NOT use the feminine form to refer to the student (AD-053). <!-- ALUV-54 -->
3. The admin and public site screens SHALL remain unchanged, and any shared UI addition SHALL be additive without changing existing admin output; the admin Agenda is only a visual and compositional reference for the student calendar. <!-- ALUV-55 -->
4. WHEN the feature is complete THEN `npm run build`, `npm run lint` and `npm test` SHALL pass. <!-- ALUV-56 -->
5. WHEN the browser walk runs at 390 and 1280px THEN every student route, calendar view, shell control and mutation covered by ALUV-01 to ALUV-76 SHALL execute with no uncaught page error, no horizontal overflow and no obscured primary control, and SHALL capture every screen state for the screens judge. <!-- ALUV-57 -->
6. WHEN the feature is complete THEN every criterion ALUV-01 to ALUV-76 SHALL have an automated check and proof recorded in `tasks.md` and `proofs.md`. <!-- ALUV-58 -->

**Independent Test**: Run the project gates and the browser walk, inspect the captured screens and brand assertions, and confirm the admin and public snapshots/tests still pass.

---

## Edge Cases

- IF a week crosses a month or year boundary THEN `Semana` SHALL show all seven days of the week (Monday to Sunday) in order. <!-- ALUV-11, ALUV-24 -->
- WHEN the selected date is the 31st and the next month has fewer days THEN the previous/next control SHALL clamp the date to the last day of the target month. <!-- ALUV-14 -->
- WHEN a month has classes only in days outside its bounds THEN the month grid SHALL keep those outside days muted and non-navigable and the in-month view SHALL reflect only in-month studio classes and options. <!-- ALUV-26 -->
- WHEN a student has only bookings and no active fixed enrollment THEN the calendar SHALL still show the complete studio agenda with the student's bookings highlighted as `Aula extra`, and the Home SHALL keep the fixed-classes empty state while showing `Aulas extras agendadas` only if such bookings exist. <!-- ALUV-17, ALUV-32, ALUV-74 -->
- WHEN a fixed enrollment and a booking exist for the same slot and date THEN the calendar SHALL show the studio occurrence once, owned by the student. <!-- ALUV-17 -->
- WHEN a fixed enrollment ended in the past THEN the studio agenda SHALL continue in calendar windows, while the student's own fixed occurrences SHALL NOT appear after the end. <!-- ALUV-17, ALUV-22 -->
- WHEN a student opens a far past or far future month THEN the calendar SHALL show that window's studio agenda and own occurrences or a clear empty state, never a read error or the former 20-class cutoff. <!-- ALUV-22, ALUV-27, ALUV-28 -->
- WHEN a day has no studio classes THEN `Dia` SHALL show its empty state without hiding the controls and without any `Agendar` action; WHEN a month has neither studio classes nor eligible makeup options THEN `Mês` SHALL show its empty state without hiding the navigation controls. <!-- ALUV-23, ALUV-27, ALUV-69 -->
- WHEN a fixed enrollment is cancelled, blocked, noticed or cancelled by the student THEN the calendar SHALL reflect the resulting own highlight, status and occupancy on the next render; WHEN a non-owned studio session is blocked or cancelled THEN `Dia`/`Semana` SHALL show the studio status without any own label or action. <!-- ALUV-18, ALUV-19, ALUV-20, ALUV-21, ALUV-74 -->
- WHEN a class months ahead is reached through arrows, date picker or month day activation THEN `Dia` SHALL offer `Avisar que não vou` for an eligible future fixed class of the student, `Cancelar aula extra` for a future MAKEUP `Agendada` booking of the student, and `Agendar` on an eligible studio option card, so the Home horizon never blocks an action. <!-- ALUV-22, ALUV-59, ALUV-63, ALUV-68 -->
- WHEN a calendar action succeeds THEN `Dia` SHALL re-render on the same `view` and `data` with the updated own occurrence and status, keeping the full studio agenda; booking turns the chosen option card into an own accent-highlighted `Aula extra` and cancellation removes only the student's own highlight/booking while other studio cards remain; an empty state appears only when the day truly has no studio classes. <!-- ALUV-60, ALUV-64, ALUV-71, ALUV-74 -->
- WHEN a future fixed class is cancelled or blocked by the studio or already has a student notice THEN `Dia` SHALL NOT offer a second notice, showing the disabled `Aviso registrado` state only when the student's notice exists; past classes and non-owned studio classes SHALL NOT show notice controls. <!-- ALUV-61, ALUV-62 -->
- IF an action from `Dia` fails THEN the selected day SHALL remain visible with the existing `role="alert"` error feedback and SHALL NOT turn into an empty state. <!-- ALUV-65 -->
- WHEN `Semana` or `Mês` renders at any viewport THEN class notice, cancellation and booking controls SHALL be absent and each day activation SHALL open `Dia` for that date. <!-- ALUV-66 -->
- WHEN a calendar day action shows feedback below 1024px THEN the bottom navigation SHALL NOT obscure the feedback or the selected day's last action. <!-- ALUV-67 -->
- WHEN `Dia` has eligible makeup options on a date where the student has no own class THEN the full studio agenda SHALL show the eligible studio occurrence card with its own occupancy ducks and an `Agendar` action inside the card, without a separate booking section; a second eligible class on the same day SHALL likewise carry its own in-card `Agendar` until it becomes ineligible. <!-- ALUV-68, ALUV-70, ALUV-74, ALUV-75 -->
- WHEN the selected day has no eligible makeup option due to missing valid credit, weekly limit, an already active class on that date, no open spot or an unavailable class THEN `Dia` SHALL omit `Agendar` actions and booking controls while keeping the studio agenda, and `Semana`/`Mês` SHALL omit the spot indicator for that day. <!-- ALUV-69, ALUV-73 -->
- WHEN a student books a makeup from an eligible card in `Dia` for a date with several studio classes THEN the chosen card SHALL keep its place in the agenda as an own `Aula extra`/`Agendada` with `Cancelar aula extra`, other studio cards SHALL remain unchanged, any other option that became ineligible on that day or week SHALL lose `Agendar`, and indicators SHALL update on the next render. <!-- ALUV-21, ALUV-71, ALUV-73, ALUV-74 -->
- IF a makeup booking from `Dia` fails THEN the selected date, URL and full studio agenda SHALL remain, the eligible card SHALL keep `Agendar` available to retry until the next successful read, the existing `role="alert"` error SHALL be shown and no internal detail SHALL leak. <!-- ALUV-72 -->
- WHEN booking a makeup from `Dia` consumes the student's last available credit THEN `Dia` SHALL show the new own highlighted `Aula extra` card without remaining `Agendar` actions, `Semana`/`Mês` SHALL drop availability indicators on the next render, and the Home SHALL hide `Agendar`; the Home SHALL still show `Aulas extras agendadas` because the new extra exists. <!-- ALUV-30, ALUV-32, ALUV-71, ALUV-73, ALUV-76 -->
- WHEN `Semana` or `Mês` is displayed below 1024px THEN days with studio classes or eligible makeup options SHALL be reachable in the chooser/month list with their class/own count and `N turmas com vaga` indicator when applicable, and SHALL open `Dia` when activated. <!-- ALUV-25, ALUV-27, ALUV-73 -->
- WHEN the Home has no future non-fixed booking with status `Agendada` THEN `Aulas extras agendadas` SHALL be omitted entirely, without any empty-state title or mascot; future EXPERIMENTAL and SINGLE extras SHALL be listed as `Aula extra` without cancellation, while future MAKEUP extras SHALL offer `Cancelar aula extra`. <!-- ALUV-32, ALUV-34, ALUV-76 -->
- WHEN other students occupy a studio class THEN the calendar card SHALL show only aggregate `VacancyDucks` occupancy and its accessible vacancy summary, never participant names or other personal data; the student's own duck may be highlighted in the aggregate composition. <!-- ALUV-18, ALUV-75 -->
- IF a student with a long name opens the avatar menu or the sidebar footer at a narrow width THEN the name SHALL truncate without horizontal overflow. <!-- ALUV-03, ALUV-08 -->
- WHEN the bottom bar is visible and the student scrolls to the end of any student page THEN the last action SHALL remain fully visible above the bar and safe area. <!-- ALUV-08 -->
- IF the calendar URL carries an invalid view or malformed date THEN the page SHALL fall back to Semana of today without leaking another student's data. <!-- ALUV-16 -->
- IF a student read fails THEN the page SHALL show the retry state and never an empty state or raw database message. <!-- ALUV-28, ALUV-35, ALUV-37, ALUV-40, ALUV-42 -->

---

## Requirement Traceability

Each requirement gets a unique ID for tracking across design, tasks, and validation.

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| ALUV-01 | P1: Casca responsiva | Design | Pending |
| ALUV-02 | P1: Casca responsiva | Design | Pending |
| ALUV-03 | P1: Casca responsiva | Design | Pending |
| ALUV-04 | P1: Casca responsiva | Design | Pending |
| ALUV-05 | P1: Casca responsiva | Design | Pending |
| ALUV-06 | P1: Casca responsiva | Design | Pending |
| ALUV-07 | P1: Casca responsiva | Design | Pending |
| ALUV-08 | P1: Casca responsiva | Design | Pending |
| ALUV-09 | P1: Casca responsiva | Design | Pending |
| ALUV-10 | P1: Casca responsiva | Design | Pending |
| ALUV-11 | P1: Meu calendário | Design | Pending |
| ALUV-12 | P1: Meu calendário | Design | Pending |
| ALUV-13 | P1: Meu calendário | Design | Pending |
| ALUV-14 | P1: Meu calendário | Design | Pending |
| ALUV-15 | P1: Meu calendário | Design | Pending |
| ALUV-16 | P1: Meu calendário | Design | Pending |
| ALUV-17 | P1: Meu calendário | Design | Pending |
| ALUV-18 | P1: Meu calendário | Design | Pending |
| ALUV-19 | P1: Meu calendário | Design | Pending |
| ALUV-20 | P1: Meu calendário | Design | Pending |
| ALUV-21 | P1: Meu calendário | Design | Pending |
| ALUV-22 | P1: Meu calendário | Design | Pending |
| ALUV-23 | P1: Meu calendário | Design | Pending |
| ALUV-24 | P1: Meu calendário | Design | Pending |
| ALUV-25 | P1: Meu calendário | Design | Pending |
| ALUV-26 | P1: Meu calendário | Design | Pending |
| ALUV-27 | P1: Meu calendário | Design | Pending |
| ALUV-28 | P1: Meu calendário | Design | Pending |
| ALUV-29 | P1: Home repaginada | Design | Pending |
| ALUV-30 | P1: Home repaginada | Design | Pending |
| ALUV-31 | P1: Home repaginada | Design | Pending |
| ALUV-32 | P1: Home repaginada | Design | Pending |
| ALUV-33 | P1: Home repaginada | Design | Pending |
| ALUV-34 | P1: Home repaginada | Design | Pending |
| ALUV-35 | P1: Home repaginada | Design | Pending |
| ALUV-36 | P1: Créditos, Perfil e Agendar aula | Design | Pending |
| ALUV-37 | P1: Créditos, Perfil e Agendar aula | Design | Pending |
| ALUV-38 | P1: Créditos, Perfil e Agendar aula | Design | Pending |
| ALUV-39 | P1: Créditos, Perfil e Agendar aula | Design | Pending |
| ALUV-40 | P1: Créditos, Perfil e Agendar aula | Design | Pending |
| ALUV-41 | P1: Créditos, Perfil e Agendar aula | Design | Pending |
| ALUV-42 | P1: Créditos, Perfil e Agendar aula | Design | Pending |
| ALUV-43 | P1: Créditos, Perfil e Agendar aula | Design | Pending |
| ALUV-44 | P1: Créditos, Perfil e Agendar aula | Design | Pending |
| ALUV-45 | P1: Créditos, Perfil e Agendar aula | Design | Pending |
| ALUV-46 | P1: Interação e regras | Design | Pending |
| ALUV-47 | P1: Interação e regras | Design | Pending |
| ALUV-48 | P1: Interação e regras | Design | Pending |
| ALUV-49 | P1: Interação e regras | Design | Pending |
| ALUV-50 | P1: Interação e regras | Design | Pending |
| ALUV-51 | P1: Interação e regras | Design | Pending |
| ALUV-52 | P1: Interação e regras | Design | Pending |
| ALUV-53 | P2: Marca e qualidade | Design | Pending |
| ALUV-54 | P2: Marca e qualidade | Design | Pending |
| ALUV-55 | P2: Marca e qualidade | Design | Pending |
| ALUV-56 | P2: Marca e qualidade | Design | Pending |
| ALUV-57 | P2: Marca e qualidade | Design | Pending |
| ALUV-58 | P2: Marca e qualidade | Design | Pending |
| ALUV-59 | P1: Meu calendário | Design | Pending |
| ALUV-60 | P1: Meu calendário | Design | Pending |
| ALUV-61 | P1: Meu calendário | Design | Pending |
| ALUV-62 | P1: Meu calendário | Design | Pending |
| ALUV-63 | P1: Meu calendário | Design | Pending |
| ALUV-64 | P1: Meu calendário | Design | Pending |
| ALUV-65 | P1: Meu calendário | Design | Pending |
| ALUV-66 | P1: Meu calendário | Design | Pending |
| ALUV-67 | P1: Meu calendário | Design | Pending |
| ALUV-68 | P1: Meu calendário | Design | Pending |
| ALUV-69 | P1: Meu calendário | Design | Pending |
| ALUV-70 | P1: Meu calendário | Design | Pending |
| ALUV-71 | P1: Meu calendário | Design | Pending |
| ALUV-72 | P1: Meu calendário | Design | Pending |
| ALUV-73 | P1: Meu calendário | Design | Pending |
| ALUV-74 | P1: Meu calendário | Design | Pending |
| ALUV-75 | P1: Meu calendário | Design | Pending |
| ALUV-76 | P1: Meu calendário, Home e Agendar aula | Design | Pending |

**ID format:** `ALUV-[NUMBER]` (área do aluno, repaginação visual).

**Status values:** Pending → In Design → In Tasks → Implementing → Verified

**Coverage:** 76 total, 0 mapped to tasks, 76 unmapped (tasks not written yet)

---

## Differences from the source

| Source shows | Product shows | Confirmed |
| --- | --- | --- |
| `guide-home-aluno.png`: giant "Oi, <nome>" greeting, full-width 2px black rules under section headings and duck rows aligned to the right | Repaginated Home with a page header greeting, light `--pena` panels/list rows and `--linha` separators in the admin pattern, keeping name, credits, fixed classes with ducks and `Aulas extras agendadas` only when extras exist; the former empty extra section and mascot are removed | y - AD-055, AD-058 |
| `guide-home-aviso.png`: notice states drawn in the guide Home composition | The same notice states, messages and disabled `Aviso registrado` behavior remain, now inside the new Home composition | y - AD-055 |
| Guide captures draw a single Home with no navigation; the previous student area used a desktop top bar and a mobile bottom bar (AD-054) | Student area uses the admin shell: sidebar at >=1024px, compact header + bottom bar below 1024px, and the avatar menu with `Sair` on mobile | y - AD-055 |
| Previous `Meu calendário` was a list of the student's upcoming classes plus a 20-class history, with only own classes and no studio occupancy | `Meu calendário` is a Day/Week/Month calendar of the complete studio agenda with free navigation and no 20-class cutoff, own classes highlighted as `Fixa`/`Aula extra`, other studio classes white with aggregate `VacancyDucks` occupancy summaries and no participant names, Day actions and in-card `Agendar`, and discreet spot indicators in Week and Month | y - AD-055, AD-056, AD-058 |
| `/aluno/repor` was the only place to see eligible makeup classes and the Home shortcut was `Repor` | `/aluno/repor` is headed `Agendar aula` and the Home shortcut is `Agendar`, same rules; the eligible class card in `Dia` also offers `Agendar` directly while `Semana` and `Mês` only indicate days with spots; non-fixed classes and cancellation use `Aula extra` terminology while credits and route stay unchanged | y - AD-058 |

## Sources

- User request 2026-12-23: "acabamos de finalizar a feature da area do aluno, no entanto nao gostei do resultado visual final. está bem diferente da experiência da plataforma do admin, por exemplo: no desktop voltou a top bar, que ja foi transformada na side bar no admin (antes era top bar tambem, foi transformada justamente para ficar mais bonita). alem disso, no admin tem toda uma agenda em formato de calendario que muda quando selecionamos semana, dia ou mes (que está mt mais bonito que aquela lista da area do aluno na pagina meu calendario), fora que tem alguns elementos que estao sem espaçamento adequado, precisamos dar uma repaginada geral nessa experiencia para a plataforma ficar mais concisa e coerente. vamos iniciar uma spec para isso."
- Respostas às perguntas de esclarecimento de 2026-12-23, registradas em AD-055: "Sidebar + bottom; Sair no avatar", "Substituir; navegação livre (Recomendado)", "Semana (Recomendado)", "Toda a área; repaginar a Home também".
- Pergunta do usuário durante a revisão do mockup em 2026-12-23: "se o aluno quiser avisar que nao vai em uma aula daqui alguns meses, ele nao conseguiria pel calendario? ia ficar bem mais pratico fazer por la nao?"; respostas registradas em AD-056: "Só na visão Dia (Recommended)" e "Sim, também no Dia (Recommended)".
- Pedido do usuário durante a revisão do mockup em 2026-12-24: "a mesma logica deveria seguir para agendar reposicao, deveria ter como fazer isso pelo calendario"; respostas registradas em AD-057: "Lista na visão Dia (Recommended)" e "Sim, indicador discreto (Recommended)".
- Revisão do mockup em 2026-12-24: o usuário pediu a agenda completa do estúdio em Dia, Semana e Mês como no admin, com as próprias aulas destacadas e as demais brancas com ocupação resumida por patinhos de vagas sem nomes; respostas registradas em AD-058: "Com ocupação resumida, sem nomes", "Patinhos de vagas como no admin (Recommended)" e "Botão Agendar no card elegível da visão Dia (Recommended)".
- Revisão de terminologia em 2026-12-24, registrada em AD-058: o usuário escolheu `Aula extra` para toda aula não fixa, com a Home mostrando `Aulas extras agendadas` somente quando houver ao menos uma aula extra agendada, botão/atalho `Agendar` e fluxo `Agendar aula`; card labels `Fixa` ou `Aula extra`.
- `.specs/STATE.md` AD-041, AD-042, AD-049, AD-053, AD-054, AD-055, AD-056, AD-057 e AD-058 - tokens e marca vinculantes, casca mobile-first do admin, termo neutro "aluno", recorte anterior da área do aluno, as decisões desta repaginação, ações de aula no calendário, agendamento pelo calendário e a revisão da agenda completa do estúdio/terminologia `Aula extra`.
- `.specs/features/area-aluno/captures/guide-home-aluno.png` e `guide-home-aviso.png` - binding da entrega anterior para a composição da Home; esta feature substitui essa composição na Home por decisão do usuário (AD-055), listada em `Differences from the source`.
- `.specs/features/admin-mobile-first/captures/agenda-desktop.png`, `agenda-mobile.png`, `students-mobile.png`, `more-mobile.png` e `credits-desktop.png` - non-binding; referência de composição do shell e das telas do admin que o usuário citou como padrão.
- `.specs/features/admin-mobile-first/spec.md` e `design.md` - padrão já aprovado de casca responsiva (breakpoint 1024px, sidebar 232px, header 60px, bottom bar 72px), vistas adaptadas de Dia/Semana/Mês e primitivas de página.
- `src/app/(admin)/grade/agenda-overview.tsx` e `src/modules/ui/components/vacancy-ducks.tsx` - referência visual da agenda do admin: cards por ocorrência, status de sessão, `VacancyDucks` e resumo de ocupação por tipo; o aluno reutiliza apenas a composição agregada e nunca nomes/participantes.
- `PRD.md.txt` §9 (área do aluno), §14 e §16 - requisitos funcionais e de responsividade; a paleta provisória segue substituída por AD-041.
- Código atual de `src/app/(aluno)/aluno/`, `src/modules/student-area/`, `src/modules/bookings/domain/calendar.ts`, `src/app/(admin)/layout.tsx`, `src/app/(admin)/grade/`, `src/modules/bookings/services/composition.ts` e `src/modules/ui/` - inventário do que muda e do que é reusado.
- `L-002`, `L-009` e `L-015` (lições confirmadas): prova nomeia o teste que cobre toda a claim, cada regra tem check próprio e cada regra de dois ramos é provada nos dois ramos.

---

## Success Criteria

- [ ] Um aluno percorre Home, Meu calendário, Meus créditos, Meu perfil e Agendar aula em 390 e 1280px encontrando a mesma casca e o mesmo padrão visual do admin, sem rolagem horizontal.
- [ ] Meu calendário abre em Semana, alterna Dia/Semana/Mês, navega por setas, data e `Hoje`, mostra a agenda completa do estúdio em qualquer data com as aulas do aluno destacadas (`Fixa`/`Aula extra`) e as demais brancas com patinhos de vagas sem nomes, e reflete avisos, reservas e cancelamentos.
- [ ] Na visão Dia, o aluno avisa falta em uma aula fixa futura elegível, cancela uma `Aula extra` futura MAKEUP e agenda diretamente no card da aula elegível da data com `Agendar aula`, mesmo em datas distantes, com as confirmações e feedbacks existentes; Semana e Mês ficam sem ações e indicam apenas os dias com vaga.
- [ ] A Home mantém créditos, aulas fixas com patinhos/aviso, mostra `Aulas extras agendadas` somente quando há extras e usa `Agendar`; `/aluno/repor` (`Agendar aula`) preserva as regras e a lista de opções.
- [ ] Nenhuma regra de crédito, reserva, aviso, cancelamento, agendamento, sessão ou action muda, e o admin e o site público continuam iguais.
- [ ] Todos os requisitos ALUV-01 a ALUV-76 têm check e prova automatizados antes do fechamento.
