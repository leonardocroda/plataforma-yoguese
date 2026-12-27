# Calendário Único da Área do Aluno Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/area-aluno-calendario-unico/design.md`
**Status**: Approved
**Design Approved**: 2026-12-26 - user: "agora sim!!!! ficou topzera! pode seguir com os proximos passos"
**Approved**: 2026-12-26 - user: "pode começar a execucao das tasks"
**Build**: `npm run build; npm run lint; npm test`
**Run domain**: `npx vitest run src/modules/student-area/domain --reporter=verbose`
**Run services**: `npx vitest run src/modules/student-area/services --reporter=verbose`
**Run ui**: `npx vitest run src/app/__tests__ --reporter=verbose`
**Run walk**: `node .specs/features/area-aluno-calendario-unico/walk.mjs`

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: none explicit - strong defaults applied, calibrated on the existing suites (`vitest` unit + DB integration, guard markup tests em `src/app/__tests__`, walk de browser com `playwright-core` da entrega anterior).

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| --- | --- | --- | --- | --- |
| Domínio do aluno (`src/modules/student-area/domain`) | unit | Todos os ramos de rótulo/status/URL; 1:1 com ALUC-03, ALUC-17, ALUC-20, ALUC-24, ALUC-27 a ALUC-30 | `src/modules/student-area/domain/__tests__/*.test.ts` | `npx vitest run src/modules/student-area/domain --reporter=verbose` |
| Serviços do aluno (`src/modules/student-area/services`) | integration | Caminhos-chave de leitura + filtro de canceladas + rótulos por tipo/canal; 1:1 com ALUC-25, ALUC-31 | `src/modules/student-area/services/__tests__/*.int.test.ts` | `npx vitest run src/modules/student-area/services --reporter=verbose` |
| UI do aluno (casca, página, painel, cards) | unit (markup) | Composição 1:1 com os critérios de tela; guarda de copy/tokens/rotas; 1:1 com ALUC-01, ALUC-03 a ALUC-05, ALUC-09, ALUC-11, ALUC-13, ALUC-16 a ALUC-18, ALUC-23, ALUC-26, ALUC-32, ALUC-38, ALUC-40, ALUC-43 a ALUC-46 | `src/app/__tests__/*.test.ts` | `npx vitest run src/app/__tests__ --reporter=verbose` |
| Rotas/fluxos no browser (página única, painel, redirects, guardas, falhas, overflow) | e2e (walk) | Todas as rotas e vistas Dia/Semana/Mês nas duas larguras, cada ação do painel, cada estado de falha, redirects e 13 capturas | `.specs/features/area-aluno-calendario-unico/walk.mjs` | `node .specs/features/area-aluno-calendario-unico/walk.mjs` |

**Coverage Expectation values** - strong defaults (no guideline): domínio 1:1 com ACs e todos os casos-limite; serviços com fixtures de banco cobrindo cada estado de rótulo; UI com testes de markup por composição de tela; walk cobre happy + edge + failure paths.

## Gate Check Commands

> Generated from codebase - confirm before Execute.

| Gate Level | When to Use | Command |
| --- | --- | --- |
| Quick | Após tasks só de domínio/markup | `npx vitest run src/modules/student-area/domain src/app/__tests__ --reporter=verbose` |
| Full | Após tasks de serviços/integração | `npm test` |
| Build | Após cada fase, tasks de remoção e fechamento | `npm run build; npm run lint; npm test` |

---

## Execution Plan

Phases are ordered and run sequentially - each phase completes before the next begins, and tasks within a phase execute in order.

### Phase 1: Domínio e leitura

Regras puras de rótulo, status e URL, depois o filtro e os rótulos na leitura.

```
Order: T1, T2, T3, T4, T5 (dependencies: T2←T1, T3←T1, T4←T2, T5←T1+T2+T4)
```

### Phase 2: Página única e casca

`/aluno` vira o calendário, redirects, casca com dois destinos e remoção da Home.

```
Order: T6, T7, T8, T9 (dependencies: T6←T3+T5, T7←T6, T8←T6, T9←T6+T8)
```

### Phase 3: Painel e estados

Resumo de créditos, painel estilo admin, ações e estados dos cards.

```
Order: T10, T11, T12, T13, T14, T15 (dependencies: T10←T6, T11←T6, T12←T3+T11, T13←T12, T14←T13, T15←T12)
```

### Phase 4: Remoções, guarda e walk

Telas mortas, guarda de copy/brand, walk com capturas e fechamento.

```
Order: T16, T17, T18, T19, T20, T21 (dependencies: T16←T10, T17←T14, T18←T15+T16+T17, T19←T18, T20←T19, T21←T20)
```

---

## Task Breakdown

### T1: Rótulos por tipo de reserva no domínio

**What**: Trocar `studentOwnTypeLabel` para derivar o rótulo do tipo/canal (`Fixa`, `Reposição`, `Experimental`, `Avulsa`, `Wellhub`, `TotalPass`), alargar `StudentCalendarOccurrence.ownTypeLabel` e atualizar as expectativas de copy do teste-guarda existente (arquivo `src/app/__tests__/student-area-repagination.test.ts`), que passa a se chamar `uses per-type labels while preserving credit wording and internal routes`.
**Where**: `src/modules/student-area/domain/calendar.ts` (modify)
**Depends on**: None
**Reuses**: `ACCESS_CHANNEL_LABELS` (`src/modules/bookings/domain/access-channel.ts`)
**Requirement**: ALUC-30, ALUC-43
**Tests in**: `src/modules/student-area/domain/__tests__/calendar.test.ts` + `src/app/__tests__/student-area-repagination.test.ts`

**Done when**:

- [x] `studentOwnTypeLabel(bookingType, accessChannel)` retorna os seis rótulos exatos
- [x] Tipo `ownTypeLabel` atualizado e sem referência a `Aula extra` no domínio
- [x] Testes novos de domínio cobrem os seis rótulos; gate quick passa

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student): rotula aulas por tipo de reserva no calendario do aluno`

---

### T2: Regra de status do calendário do aluno (chip opcional)

**What**: Criar `studentOccurrenceStatusLabel({ own, bookingStatus, sessionStatus, date, endTime, now })` retornando `"Agendada" | "Presença" | "Bloqueada" | null` - `Agendada` só na aula própria ativa, `null` para aula de outra pessoa agendada e para aula própria com aviso/reserva cancelada, `Presença` na própria passada, `Bloqueada` em sessão bloqueada.
**Where**: `src/modules/student-area/domain/calendar.ts` (modify)
**Depends on**: T1
**Reuses**: `resolveCalendarStatus` (mantida para quem já usa), `studioDateTimeToInstant`
**Requirement**: ALUC-24, ALUC-26, ALUC-27, ALUC-28, ALUC-29
**Tests in**: `src/modules/student-area/domain/__tests__/calendar.test.ts`

**Done when**:

- [x] Cada ramo (própria ativa, própria passada, próprio aviso, terceiros, bloqueada) tem teste próprio
- [x] `Cancelada` nunca é retornado como chip do aluno
- [x] Gate quick passa

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student): limita chip de status as aulas proprias no calendario`

---

### T3: URL `/aluno` com seleção de ocorrência

**What**: Atualizar `buildStudentCalendarHref` para a base `/aluno` com `ocorrencia` opcional e criar `resolveStudentCalendarSelection({ occurrences, ocorrencia })` (seleção válida, inválida, ausente).
**Where**: `src/modules/student-area/domain/calendar.ts` (modify)
**Depends on**: T1
**Reuses**: `resolveCalendarWindow`
**Requirement**: ALUC-13, ALUC-20, ALUC-21
**Tests in**: `src/modules/student-area/domain/__tests__/calendar.test.ts`

**Done when**:

- [x] Hrefs gerados como `/aluno?view=...&data=...` com e sem `ocorrencia`
- [x] Seleção inválida marcada sem lançar erro
- [x] Testes de domínio cobrem os três casos

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student): move URL do calendario para /aluno com selecao de aula`

---

### T4: Filtro de sessões canceladas na leitura

**What**: Filtrar ocorrências de sessão `CANCELADA` da agenda do aluno em qualquer janela, recalculando `ownCount` e `eligibleCount` após o filtro.
**Where**: `src/modules/student-area/services/calendar.ts` (modify)
**Depends on**: T2
**Reuses**: `getStudentCalendarAgenda`
**Requirement**: ALUC-25
**Tests in**: `src/modules/student-area/services/__tests__/calendar.int.test.ts`

**Done when**:

- [x] Fixture com sessão cancelada não aparece em Dia/Semana/Mês nem nos indicadores
- [x] Sessão bloqueada continua presente
- [x] Gate full passa

**Tests**: integration
**Gate**: full
**Commit**: `feat(student): filtra aulas canceladas do calendario do aluno`

---

### T5: Rótulos e canal na leitura da agenda

**What**: Preencher `statusLabel` (string ou null) e `ownTypeLabel` na leitura usando as regras novas, expor o canal da reserva própria (`accessChannel`) e tratar reserva própria cancelada como aula de estúdio sem rótulo.
**Where**: `src/modules/student-area/services/calendar.ts` (modify)
**Depends on**: T1, T2, T4
**Reuses**: regras de T1/T2
**Requirement**: ALUC-24, ALUC-30, ALUC-31
**Tests in**: `src/modules/student-area/services/__tests__/calendar.int.test.ts`

**Done when**:

- [x] Fixtures cobrem MAKEUP, EXPERIMENTAL, SINGLE estúdio/Wellhub, fixa, fixa com aviso, bloqueada e reserva cancelada pelo aluno
- [x] Nenhuma ocorrência de terceiros recebe chip `Agendada`
- [x] Gate full passa

**Tests**: integration
**Gate**: full
**Commit**: `feat(student): aplica rotulos por tipo na leitura da agenda do aluno`

---

### T6: Página única em `/aluno` e redirect do calendário

**What**: Mover a página do calendário para `src/app/(aluno)/aluno/page.tsx` (substituindo a Home), trocar todos os hrefs internos para o builder `/aluno` e criar `src/app/(aluno)/aluno/calendario/page.tsx` como redirect preservando `view`, `data` e `ocorrencia`; criar o arquivo de testes da feature com os testes de redirect (digest) e da composição da página.
**Where**: `src/app/(aluno)/aluno/page.tsx` (rewrite)
**Depends on**: T3, T5
**Reuses**: `calendario/page.tsx` atual (conteúdo movido), `resolveStudentCalendarParams`
**Requirement**: ALUC-01, ALUC-02, ALUC-06
**Tests in**: `src/app/__tests__/student-calendar-unico.test.ts` (create) + `src/app/__tests__/student-area-repagination.test.ts` (rotas)

**Done when**:

- [ ] `/aluno` renderiza créditos + calendário com o shell do aluno
- [x] Redirect preserva a query permitida (teste do digest de redirect)
- [x] Teste-guarda existente atualizado para as rotas novas; gate build passa

**Tests**: unit
**Gate**: build
**Commit**: `feat(student): serve o calendario unico em /aluno com redirect`

---

### T7: Redirects de créditos e repor

**What**: Criar redirects finos `/aluno/creditos` → `/aluno` e `/aluno/repor` → `/aluno`, guardados pelo layout existente; a página de créditos fica em `src/app/(aluno)/aluno/creditos/page.tsx` e a de repor em `src/app/(aluno)/aluno/repor/page.tsx`, ambas cobertas pelos testes de digest.
**Where**: `src/app/(aluno)/aluno/creditos/page.tsx` (rewrite)
**Depends on**: T6
**Reuses**: padrão de redirect de T6
**Requirement**: ALUC-07, ALUC-08, ALUC-12
**Tests in**: `src/app/__tests__/student-calendar-unico.test.ts`

**Done when**:

- [x] Testes capturam os dois redirects
- [ ] Guardas continuam rodando antes (anônimo → `/login` etc. no walk)
- [x] Gate build passa

**Tests**: unit
**Gate**: build
**Commit**: `feat(student): redireciona creditos e repor para a pagina unica`

---

### T8: Casca com dois destinos

**What**: Reduzir a navegação do aluno para `Meu calendário` → `/aluno` e `Meu perfil` → `/aluno/perfil` (sidebar, bottom bar com 2 colunas e matching ativo incluindo a raiz `/aluno`), atualizando os dois arquivos de teste (novo e guarda).
**Where**: `src/app/(aluno)/aluno/student-shell.tsx` (modify)
**Depends on**: T6
**Reuses**: `student-shell.tsx` atual
**Requirement**: ALUC-03
**Tests in**: `src/app/__tests__/student-calendar-unico.test.ts` + `src/app/__tests__/student-area-repagination.test.ts`

**Done when**:

- [ ] Exatamente dois destinos nas duas larguras; avatar mantém nome + `Sair`
- [ ] `/aluno` marca `Meu calendário` com `aria-current`
- [x] Gate quick passa

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student): reduz navegacao do aluno a calendario e perfil`

---

### T9: Remoção da Home

**What**: Remover a Home do aluno: `src/app/(aluno)/aluno/student-home-view.tsx`, `src/modules/student-area/services/home.ts` e `src/modules/student-area/services/__tests__/home.int.test.ts`, limpar as asserções de Home do teste-guarda e garantir que nenhum import sobrou.
**Where**: `src/app/(aluno)/aluno/student-home-view.tsx` (delete)
**Depends on**: T6, T8
**Reuses**: nenhum (remoção atômica)
**Requirement**: ALUC-01, ALUC-09
**Tests in**: `src/app/__tests__/student-area-repagination.test.ts` (asserções de Home removidas)

**Done when**:

- [ ] `grep` não encontra referências à Home
- [x] Gate build passa sem testes órfãos

**Tests**: unit
**Gate**: build
**Commit**: `refactor(student): remove a tela de home do aluno`

---

### T10: Resumo de créditos na página única

**What**: Criar `StudentCreditsSummary` (contagem + `crédito(s) disponível(eis)` + dica de vencimento; zero → orientação; falha → nota compacta) e carregar créditos + calendário em paralelo com falhas independentes em `src/app/(aluno)/aluno/page.tsx`.
**Where**: `src/app/(aluno)/aluno/student-credits-summary.tsx` (create)
**Depends on**: T6
**Reuses**: `getStudentCreditsView` (`services/credits.ts`), padrão visual do resumo da tela antiga
**Requirement**: ALUC-04, ALUC-05, ALUC-10, ALUC-11
**Tests in**: `src/app/__tests__/student-calendar-unico.test.ts`

**Done when**:

- [x] Resumo renderiza os três estados (com crédito, zero, falha)
- [x] Falha de calendário mantém o resumo; falha de resumo mantém o calendário
- [x] Gate quick passa

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student): adiciona resumo de creditos a pagina unica`

---

### T11: `ResponsiveWorkflow` com rótulo de fecho configurável

**What**: Adicionar prop opcional `closeLabel` (default `Agenda`) ao `ResponsiveWorkflow` compartilhado, sem mudar o admin.
**Where**: `src/modules/ui/components/responsive-workflow.tsx` (modify)
**Depends on**: T6
**Reuses**: componente existente
**Requirement**: ALUC-14
**Tests in**: `src/app/__tests__/student-calendar-unico.test.ts`

**Done when**:

- [x] Default `Agenda` preservado (teste do admin segue verde)
- [x] Painel do aluno usa `Voltar`
- [x] Gate quick passa

**Tests**: unit
**Gate**: quick
**Commit**: `feat(ui): permite rotulo de fecho no responsive workflow`

---

### T12: Seleção de ocorrência e estado inválido na página

**What**: Ler `ocorrencia` em `src/app/(aluno)/aluno/page.tsx`, abrir o `ResponsiveWorkflow` com a ocorrência selecionada, destacar o card selecionado (`is-selected` + `aria-current="true"`) e mostrar `Aula não encontrada` quando a seleção é inválida, mantendo o overview.
**Where**: `src/app/(aluno)/aluno/page.tsx` (modify)
**Depends on**: T3, T11
**Reuses**: `resolveStudentCalendarSelection` (T3), `StatePanel`
**Requirement**: ALUC-13, ALUC-17, ALUC-20, ALUC-21
**Tests in**: `src/app/__tests__/student-calendar-unico.test.ts`

**Done when**:

- [x] Card selecionado com destaque e `aria-current`
- [x] `ocorrencia` inválida → painel fechado + painel vazio `Aula não encontrada`
- [x] Gate quick passa

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student): seleciona aula na url e destaca o card`

---

### T13: Painel de detalhe do aluno

**What**: Criar `src/app/(aluno)/aluno/calendario/student-occurrence-detail.tsx` (título dia+hora, modalidade, data longa, chip conforme regras, patinhos `md` com rótulo acessível, seção "Sua reserva" quando própria, nota de leitura para bloqueada/passada) sem participantes.
**Where**: `src/app/(aluno)/aluno/calendario/student-occurrence-detail.tsx` (create)
**Depends on**: T12
**Reuses**: estrutura do `OccurrenceDetail` do admin, `VacancyDucks`, `Chip`
**Requirement**: ALUC-16, ALUC-37
**Tests in**: `src/app/__tests__/student-calendar-unico.test.ts`

**Done when**:

- [x] Painel sem nomes de participantes e sem dados de outros alunos
- [x] Bloqueada/passada sem ação, com nota
- [x] Gate quick passa

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student): cria painel de detalhe da aula do aluno`

---

### T14: Ações dentro do painel

**What**: Mover `src/app/(aluno)/aluno/repor/makeup-booking-action.tsx` para `src/app/(aluno)/aluno/makeup-booking-action.tsx`, renomear o botão de cancelamento em `src/app/(aluno)/aluno/cancel-makeup-action.tsx` para `Cancelar reposição` e renderizar as ações existentes (`NoticeAction`, `CancelMakeupAction`, `MakeupBookingAction`) no painel conforme elegibilidade.
**Where**: `src/app/(aluno)/aluno/calendario/student-occurrence-detail.tsx` (modify)
**Depends on**: T13
**Reuses**: `NoticeAction`, `CancelMakeupAction`, `MakeupBookingAction`, `useStudentActionFeedback`
**Requirement**: ALUC-33, ALUC-34, ALUC-35, ALUC-36, ALUC-38, ALUC-41, ALUC-42
**Tests in**: `src/app/__tests__/student-calendar-unico.test.ts` + `src/modules/student-area/services/__tests__/makeups.int.test.ts` (intactos)

**Done when**:

- [x] Painel mostra `Avisar que não vou` / `Aviso registrado`+mensagem / `Cancelar reposição` / `Agendar` conforme a ocorrência
- [x] Experimental e avulsa próprias sem cancelamento
- [x] Testes das actions existentes seguem verdes; gate full passa

**Tests**: integration
**Gate**: full
**Commit**: `feat(student): move as acoes do aluno para o painel de detalhe`

---

### T15: Cards como links, brancos e com indicadores

**What**: Transformar cards de Dia e Semana em links de seleção sem controles de ação, fundo branco para todas as aulas (estado de seleção em vez de laranja) e manter indicadores `N sua(s) aula(s)` e `N turma(s) com vaga` nas views `student-calendar-week.tsx` e `student-calendar-month.tsx`.
**Where**: `src/app/(aluno)/aluno/calendario/student-calendar-card.tsx` (modify)
**Depends on**: T12
**Reuses**: views existentes
**Requirement**: ALUC-13, ALUC-18, ALUC-23, ALUC-32, ALUC-40
**Tests in**: `src/app/__tests__/student-calendar-unico.test.ts`

**Done when**:

- [x] Nenhum card renderiza botão de ação
- [x] Cards próprios sem fundo `--pessego`; seleção com estado próprio
- [x] Gate quick passa

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student): torna os cards links brancos com indicadores`

---

### T16: Remoção da tela de créditos

**What**: Remover `src/app/(aluno)/aluno/creditos/page.tsx` e `src/app/(aluno)/aluno/creditos/student-credits-view.tsx` (o serviço de créditos permanece para o resumo) e atualizar as asserções de créditos do teste-guarda para o resumo da página única.
**Where**: `src/app/(aluno)/aluno/creditos/page.tsx` (delete)
**Depends on**: T10
**Reuses**: `services/credits.ts` (mantido)
**Requirement**: ALUC-07, ALUC-09
**Tests in**: `src/app/__tests__/student-area-repagination.test.ts`

**Done when**:

- [x] Rota responde com redirect (T7) e nenhum arquivo de tela sobra
- [x] Gate build passa

**Tests**: unit
**Gate**: build
**Commit**: `refactor(student): remove a tela de creditos do aluno`

---

### T17: Remoção da tela de repor

**What**: Remover `src/app/(aluno)/aluno/repor/page.tsx` e `src/app/(aluno)/aluno/repor/makeup-booking.tsx` (action já movida em T14) e atualizar as asserções de repor do teste-guarda.
**Where**: `src/app/(aluno)/aluno/repor/page.tsx` (delete)
**Depends on**: T14
**Reuses**: nada (remoção atômica)
**Requirement**: ALUC-08
**Tests in**: `src/app/__tests__/student-area-repagination.test.ts`

**Done when**:

- [x] Rota responde com redirect e nenhum arquivo de tela sobra
- [x] Gate build passa

**Tests**: unit
**Gate**: build
**Commit**: `refactor(student): remove a tela de agendar aula do aluno`

---

### T18: Guarda final de copy, brand e integridade

**What**: Fechar o teste-guarda existente: copy por tipo (`Reposição`/`Wellhub`/etc.), sem `Aula extra`, `Cancelar reposição`, crédito `créditos de reposição`, rotas internas preservadas, admin/site público inalterados e mapeamento ALUV intacto.
**Where**: `src/app/__tests__/student-area-repagination.test.ts` (modify)
**Depends on**: T15, T16, T17
**Reuses**: seções de brand existentes
**Requirement**: ALUC-43, ALUC-44, ALUC-45, ALUC-46
**Tests in**: `src/app/__tests__/student-area-repagination.test.ts`

**Done when**:

- [x] `npm test` completo verde, sem asserção morta
- [x] Testes de brand/admin do guarda seguem passando
- [x] Gate build passa

**Tests**: unit
**Gate**: build
**Commit**: `test(student): guarda copy por tipo e integridade da pagina unica`

---

### T19: Walk do calendário único

**What**: Escrever `.specs/features/area-aluno-calendario-unico/walk.mjs` sobre `playwright-core` + servidor local (reaproveitando o preflight da entrega anterior): todas as rotas/redirects, vistas Dia/Semana/Mês nas duas larguras, painel com cada ação (aviso nas duas faixas, cancelar reposição, agendar, bloqueada/passada), `Aula não encontrada`, falhas de leitura e de ação, guardas, overflow e as 13 capturas listadas nos checks; linha final exata `walk: every student route, view, panel action and 13 captures passed`.
**Where**: `.specs/features/area-aluno-calendario-unico/walk.mjs` (create)
**Depends on**: T18
**Reuses**: `walk.mjs` de `area-aluno-repaginacao` (preflight de servidor, seeds `finally`, capturas)
**Requirement**: ALUC-01, ALUC-02, ALUC-06 a ALUC-08, ALUC-12, ALUC-19, ALUC-21, ALUC-22, ALUC-33 a ALUC-36, ALUC-39, ALUC-42

**Done when**:

- [x] `node --check` e eslint do walk passam
- [x] Walk imprime a linha final `walk: every student route, view, panel action and 13 captures passed`
- [x] Fixtures temporárias restauradas no `finally`

**Tests**: e2e
**Gate**: full
**Commit**: `test(student): adiciona walk do calendario unico do aluno`

---

### T20: Execução do walk e capturas finais

**What**: Rodar o walk até verde, gerar em `.specs/features/area-aluno-calendario-unico/captures/` as 13 capturas `*.running.png` em 390x844/1280x900, inspecioná-las e registrar o resultado no Handoff (`Walked:`).
**Where**: `.specs/features/area-aluno-calendario-unico/captures/*.running.png` (create)
**Depends on**: T19
**Reuses**: T19
**Requirement**: ALUC-01, ALUC-14, ALUC-15, ALUC-20, ALUC-34, ALUC-36, ALUC-37

**Done when**:

- [x] Walk verde com exit 0, sem pageerror nem HTTP >=400
- [x] 13 capturas em disco e inspecionadas
- [x] Gate build passa

**Tests**: e2e
**Gate**: build
**Commit**: `test(student): registra capturas do calendario unico`

---

### T21: Fechamento com provas e estado

**What**: Rodar `check_proofs.py` até 100% verde no HEAD final e escrever `.specs/features/area-aluno-calendario-unico/verification.md` (C1-C46); `screens.md` com as 13 capturas julgadas e o snapshot final ficam em `.specs/features/area-aluno-calendario-unico/screens.md` e `.specs/STATE.md`.
**Where**: `.specs/features/area-aluno-calendario-unico/verification.md` (create)
**Depends on**: T20
**Reuses**: fluxo de fechamento da entrega anterior
**Requirement**: todos

**Done when**:

- [x] `check_proofs.py` sem falhas no HEAD final
- [x] `screens.md` com as 13 capturas julgadas
- [x] `STATE.md` com snapshot final

**Tests**: e2e
**Gate**: build
**Commit**: `docs(student): fecha verificacao do calendario unico`

---

## Checks

**Run domain**: `npx vitest run src/modules/student-area/domain --reporter=verbose`
**Run services**: `npx vitest run src/modules/student-area/services --reporter=verbose`
**Run ui**: `npx vitest run src/app/__tests__ --reporter=verbose`
**Run walk**: `node .specs/features/area-aluno-calendario-unico/walk.mjs`

**C1** - `/aluno` mostra o resumo de créditos acima do calendário completo, sem qualquer conteúdo da antiga Home (ALUC-01, AC 1)
Proof: browser captures/pagina-unica-desktop.running.png

**C2** - Login do aluno cai direto em `/aluno` com créditos + calendário (ALUC-02, AC 2)
Proof: run walk | walk: every student route, view, panel action and 13 captures passed

**C3** - A casca tem exatamente dois destinos (`Meu calendário`, `Meu perfil`) e o avatar mantém nome + `Sair` (ALUC-03, AC 3)
Proof: run ui | ✓ calendario unico do aluno > exibe dois destinos na casca do aluno

**C4** - O resumo mostra contagem, rótulo `crédito(s) disponível(eis)` e a dica de vencimento existente (ALUC-04, AC 4)
Proof: run ui | ✓ calendario unico do aluno > mostra resumo compacto de creditos

**C5** - Com zero créditos, o resumo mostra `0` e a orientação `Faltas avisadas com 24 horas ou mais geram crédito de reposição.` sem cara de erro (ALUC-05, AC 5)
Proof: run ui | ✓ calendario unico do aluno > orienta quando nao ha creditos disponiveis

**C6** - `/aluno/calendario?view=dia&data=X` redireciona para `/aluno?view=dia&data=X` preservando a query (ALUC-06, AC 6)
Proof: run walk | walk: every student route, view, panel action and 13 captures passed

**C7** - `/aluno/creditos` redireciona para `/aluno` (ALUC-07, AC 7)
Proof: run ui | ✓ calendario unico do aluno > redireciona /aluno/creditos para /aluno

**C8** - `/aluno/repor` redireciona para `/aluno` (ALUC-08, AC 8)
Proof: run ui | ✓ calendario unico do aluno > redireciona /aluno/repor para /aluno

**C9** - Nenhum histórico por crédito (origem, datas, uso, transações) renderiza na área do aluno (ALUC-09, AC 9)
Proof: run ui | ✓ calendario unico do aluno > nao renderiza historico de creditos

**C10** - Falha do calendário mantém o resumo de créditos e mostra o estado de erro com `Tentar de novo` (ALUC-10, AC 10)
Proof: browser captures/calendario-erro-mobile.running.png

**C11** - Falha do resumo de créditos mantém o calendário funcional com nota compacta (ALUC-11, AC 11)
Proof: run ui | ✓ calendario unico do aluno > mantem calendario quando resumo de creditos falha

**C12** - Guardas existentes rodam em todas as rotas, inclusive as que redirecionam (anônimo → `/login`, admin → `/grade`, senha pendente → `/nova-senha`) (ALUC-12, AC 12)
Proof: run walk | walk: every student route, view, panel action and 13 captures passed

**C13** - Ativar um card em Dia seleciona a ocorrência na URL e abre o painel (ALUC-13, AC 13)
Proof: run ui | ✓ calendario unico do aluno > cards do dia abrem o painel pela ocorrencia

**C14** - Abaixo de 1024px o painel ocupa a página com `Voltar` para a mesma view/data (ALUC-14, AC 14)
Proof: browser captures/painel-aula-propria-mobile.running.png

**C15** - A partir de 1024px o calendário fica à esquerda e o painel na coluna da direita (ALUC-15, AC 15)
Proof: browser captures/painel-agendar-desktop.running.png

**C16** - O painel mostra modalidade, dia+hora, data longa, status aplicável e patinhos com rótulo acessível, sem participantes (ALUC-16, AC 16)
Proof: run ui | ✓ calendario unico do aluno > painel mostra informativo sem participantes

**C17** - O card selecionado ganha destaque e `aria-current="true"` (ALUC-17, AC 17)
Proof: run ui | ✓ calendario unico do aluno > card selecionado ganha destaque e aria-current

**C18** - Cards da grade Semana viram links que abrem o painel (ALUC-18, AC 18)
Proof: run ui | ✓ calendario unico do aluno > cards da semana viram links do painel

**C19** - Cabeçalhos de dia, linhas do seletor mobile e células do mês abrem Dia sem seleção (ALUC-19, AC 19)
Proof: run walk | walk: every student route, view, panel action and 13 captures passed

**C20** - `ocorrencia` inválida mostra `Aula não encontrada` com o overview intacto (ALUC-20, AC 20)
Proof: browser captures/aula-nao-encontrada-mobile.running.png

**C21** - Deep link/reload com `ocorrencia` válida renderiza o mesmo painel (ALUC-21, AC 21)
Proof: run walk | walk: every student route, view, panel action and 13 captures passed

**C22** - Nenhum estado estoura largura em 320-1440px e o último controle fica acima da bottom bar (ALUC-22, AC 22)
Proof: run walk | walk: every student route, view, panel action and 13 captures passed

**C23** - Todos os cards ficam brancos, sem fundo laranja de aula própria (ALUC-23, AC 23)
Proof: run ui | ✓ calendario unico do aluno > cards ficam brancos sem fundo laranja

**C24** - Aula de outra pessoa agendada não leva chip (ALUC-24, AC 24)
Proof: run domain | ✓ estados de status do aluno > deixa aula de outra pessoa sem chip

**C25** - Sessões canceladas não aparecem em nenhuma vista do calendário do aluno (ALUC-25, AC 25)
Proof: run services | ✓ agenda unica do aluno > filtra sessoes canceladas de todas as vistas

**C26** - Aula própria com aviso registrado fica sem chip e o painel mantém `Aviso registrado` + mensagem (ALUC-26, AC 26)
Proof: run ui | ✓ calendario unico do aluno > aula propria com aviso fica sem chip e painel mostra Aviso registrado

**C27** - `Agendada` aparece somente na aula própria com reserva ativa (ALUC-27, AC 27)
Proof: run domain | ✓ estados de status do aluno > marca Agendada somente na aula propria ativa

**C28** - Aula própria passada sem aviso mostra `Presença` (ALUC-28, AC 28)
Proof: run domain | ✓ estados de status do aluno > marca Presenca na propria passada sem aviso

**C29** - Sessão bloqueada mostra `Bloqueada` (ALUC-29, AC 29)
Proof: run domain | ✓ estados de status do aluno > marca Bloqueada em sessao bloqueada

**C30** - Rótulos por reserva: `Fixa`, `Reposição`, `Experimental`, `Avulsa`, `Wellhub`, `TotalPass` (ALUC-30, AC 30)
Proof: run domain | ✓ rotulos por tipo de reserva > rotula fixa reposicao experimental avulsa wellhub e totalpass

**C31** - Reserva própria cancelada pelo aluno vira aula de estúdio sem rótulo e sem chip (ALUC-31, AC 31)
Proof: run services | ✓ agenda unica do aluno > reserva propria cancelada vira aula de estudio sem rotulo

**C32** - Indicadores `N sua(s) aula(s)` e `N turma(s) com vaga` permanecem em Semana/Mês (ALUC-32, AC 32)
Proof: run ui | ✓ calendario unico do aluno > mantem indicadores de aula propria em semana e mes

**C33** - Aviso registrado nas duas faixas com diálogo exato e card refrescado sem chip (ALUC-33, AC 33)
Proof: run walk | walk: every student route, view, panel action and 13 captures passed

**C34** - `Aviso registrado` desabilitado com a mensagem exata da faixa no painel (ALUC-34, AC 34)
Proof: browser captures/painel-aviso-registrado-desktop.running.png

**C35** - `Cancelar reposição` com diálogo existente, mesma URL e feedback de crédito (ALUC-35, AC 35)
Proof: run walk | walk: every student route, view, panel action and 13 captures passed

**C36** - `Agendar` com a confirmação exata `Você usará 1 crédito para agendar esta aula. Deseja confirmar?` e botões `Confirmar agendamento` / `Voltar` (ALUC-36, AC 36)
Proof: browser captures/dialogo-agendar-mobile.running.png

**C37** - Bloqueadas/passadas/sem crédito mostram só o informativo, sem ação (ALUC-37, AC 37)
Proof: browser captures/painel-bloqueada-desktop.running.png

**C38** - Experimental e avulsa próprias não oferecem cancelamento (ALUC-38, AC 38)
Proof: run ui | ✓ calendario unico do aluno > experimental e avulsa proprias nao oferecem cancelamento

**C39** - Falha de ação mantém URL, painel e agenda com feedback de erro e retry (ALUC-39, AC 39)
Proof: run walk | walk: every student route, view, panel action and 13 captures passed

**C40** - Cards de Dia e Semana não contêm controles de ação (ALUC-40, AC 40)
Proof: run ui | ✓ calendario unico do aluno > cards nao tem controles de acao

**C41** - As server actions existentes seguem inalteradas e verdes (reserva, cancelamento, aviso) (ALUC-41, AC 41)
Proof: run services | ✓ student makeup > creates a MAKEUP booking and occupies the spot

**C42** - Feedback de ação renderiza e o painel permanece na mesma ocorrência após sucesso/falha (ALUC-42, AC 42)
Proof: run walk | walk: every student route, view, panel action and 13 captures passed

**C43** - Terminologia por tipo (`Fixa`, `Reposição`, `Experimental`, `Avulsa`, `Wellhub`, `TotalPass`), crédito `créditos de reposição` e rotas internas preservados; sem `Aula extra` na área do aluno (ALUC-43, AC 43)
Proof: run ui | ✓ student area copy > uses per-type labels while preserving credit wording and internal routes

**C44** - Admin e site público permanecem inalterados (ALUC-44, AC 44)
Proof: run ui | ✓ student area brand > keeps shared additions additive and the admin public surface unchanged

**C45** - Nomes internos (actions, helpers, `/aluno/perfil`) preservados; telas mortas removidas (ALUC-45, AC 45)
Proof: run ui | ✓ calendario unico do aluno > mantem nomes internos e rotas preservadas

**C46** - Tokens da marca, Outfit, pílulas, chips e patinhos preservados (ALUC-46, AC 46)
Proof: run ui | ✓ student area brand > keeps exact Yogue-se tokens Outfit pills chips and ducks

---

## Handoff

The feature's live state, written as it happens - a compaction gives no warning.

**Settled mid-build:** none
**Dispatched:** 2026-12-27 - independent Verifier/screens dispatch attempted; the sub-agent hit the gateway free-usage limit observed in this session, so the author recorded the degraded self-review in `screens.md` and `verification.md`
**Walked:** 2026-12-27 - `node .specs/features/area-aluno-calendario-unico/walk.mjs` against the local production server on `http://localhost:3001` with seeded temporary fixtures: every check PASS and exact final line `walk: every student route, view, panel action and 13 captures passed`; the 13 required `captures/*.running.png` were regenerated and inspected at their widths (390px mobile / 1280px desktop, full-page), with no console/page errors or HTTP >=400 and all temporary fixture rows and table renames restored in `finally`.

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3 → Phase 4

Phase 1:
  T1 → T2
  T1 → T3
  T2 → T4
  T1 → T5
  T2 → T5
  T4 → T5
Phase 2:
  T3 → T6
  T5 → T6
  T6 → T7
  T6 → T8
  T6 → T9
  T8 → T9
Phase 3:
  T6 → T10
  T6 → T11
  T3 → T12
  T11 → T12
  T12 → T13
  T13 → T14
  T12 → T15
Phase 4:
  T10 → T16
  T14 → T17
  T15 → T18
  T16 → T18
  T17 → T18
  T18 → T19
  T19 → T20
  T20 → T21
```

Execution is strictly sequential - there is no intra-phase parallelism.

---

## Task Granularity Check

| Task | Scope | Status |
| --- | --- | --- |
| T1-T3 | 1 função/contrato de domínio por task | ✅ Granular |
| T4-T5 | 1 leitura de serviço por task | ✅ Granular |
| T6-T8 | 1 rota/casca por task | ✅ Granular |
| T9, T16, T17 | 1 tela removida por task | ✅ Granular |
| T10-T15 | 1 componente/fluxo por task | ✅ Granular |
| T18 | 1 arquivo de guarda | ✅ Granular |
| T19-T21 | 1 artefato por task | ✅ Granular |

---

## Diagram-Definition Cross-Check

| Task | Depends On (task body) | Diagram Shows | Status |
| --- | --- | --- | --- |
| T1 | None | - | ✅ Match |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | T1 | T1 → T3 | ✅ Match |
| T4 | T2 | T2 → T4 | ✅ Match |
| T5 | T1, T2, T4 | T1→T5, T2→T5, T4→T5 | ✅ Match |
| T6 | T3, T5 | T3→T6, T5→T6 | ✅ Match |
| T7 | T6 | T6 → T7 | ✅ Match |
| T8 | T6 | T6 → T8 | ✅ Match |
| T9 | T6, T8 | T6→T9, T8→T9 | ✅ Match |
| T10 | T6 | T6 → T10 | ✅ Match |
| T11 | T6 | T6 → T11 | ✅ Match |
| T12 | T3, T11 | T3→T12, T11→T12 | ✅ Match |
| T13 | T12 | T12 → T13 | ✅ Match |
| T14 | T13 | T13 → T14 | ✅ Match |
| T15 | T12 | T12 → T15 | ✅ Match |
| T16 | T10 | T10 → T16 | ✅ Match |
| T17 | T14 | T14 → T17 | ✅ Match |
| T18 | T15, T16, T17 | T15→T18, T16→T18, T17→T18 | ✅ Match |
| T19 | T18 | T18 → T19 | ✅ Match |
| T20 | T19 | T19 → T20 | ✅ Match |
| T21 | T20 | T20 → T21 | ✅ Match |

---

## Test Co-location Validation

| Task | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| --- | --- | --- | --- | --- |
| T1 | Domínio + guarda de copy | unit | unit | ✅ OK |
| T2 | Domínio | unit | unit | ✅ OK |
| T3 | Domínio | unit | unit | ✅ OK |
| T4 | Serviços | integration | integration | ✅ OK |
| T5 | Serviços | integration | integration | ✅ OK |
| T6 | Página + redirect + guarda | unit | unit | ✅ OK |
| T7 | Redirect pages | unit (digest) | unit | ✅ OK |
| T8 | Casca | unit | unit | ✅ OK |
| T9 | Remoção de tela/serviço | unit (guarda atualizada) | unit | ✅ OK |
| T10 | Componente + página | unit | unit | ✅ OK |
| T11 | Componente compartilhado | unit | unit | ✅ OK |
| T12 | Página + card | unit | unit | ✅ OK |
| T13 | Componente | unit | unit | ✅ OK |
| T14 | Actions no painel | integration | integration | ✅ OK |
| T15 | Views/cards | unit | unit | ✅ OK |
| T16 | Remoção de tela | unit (guarda atualizada) | unit | ✅ OK |
| T17 | Remoção de tela | unit (guarda atualizada) | unit | ✅ OK |
| T18 | Guarda | unit | unit | ✅ OK |
| T19 | Walk (e2e browser) | e2e | e2e | ✅ OK |
| T20 | Walk + capturas | e2e | e2e | ✅ OK |
| T21 | Docs de fechamento | e2e (provas) | e2e | ✅ OK |
