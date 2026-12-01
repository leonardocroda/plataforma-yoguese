# Admin Mobile-first Design

**Spec**: `.specs/features/admin-mobile-first/spec.md`
**Status**: Approved

**Approved**: 2026-12-01 - user: "Aprovo o Design"

---

## Architecture Overview

A abordagem escolhida pelo usuário é **URLs + CSS responsivo**. Server Components resolvem dados, filtros e o workflow aberto. O mesmo documento apresenta lista e detalhe lado a lado no desktop; abaixo de 1024 px, a abertura do detalhe transforma o conteúdo em um fluxo de página cheia. Não há detecção de dispositivo no servidor, route slots ou estado de navegação duplicado no cliente.

Os client components ficam limitados a navegação `Mais`, formulários com `useActionState`, foco, pending, disclosures e confirmações. Links e formulários GET continuam representando navegação na URL.

### Alternativas avaliadas

| Approach | Trade-off | Decision |
| -------- | --------- | -------- |
| URLs + CSS responsivo | Menos peças novas, deep links naturais e nenhuma hidratação para trocar layout | Escolhida pelo usuário em 2026-12-01 |
| Parallel/intercepting routes | Drawer modal natural, mas mais estados de navegação, cache e fallback para controlar | Rejeitada por complexidade desnecessária |
| Estado de painéis no cliente | Transições simples, mas duplica URL, reload e voltar/avançar no React state | Rejeitada por fragilidade e menor testabilidade |

```mermaid
sequenceDiagram
    actor Admin
    Admin->>Route: GET com filtros, detalhe ou ação na URL
    Route->>Domain: valida parâmetros e resolve seleção
    Route->>Service: consulta somente os dados do contexto
    Service->>Database: lê registros autorizados
    Database-->>Service: dados
    Service-->>Route: view models filtrados/ordenados
    Route-->>Admin: overview + workflow opcional
    Note over Admin: CSS escolhe lista+painel ou fluxo de página cheia
    Admin->>Form: confirma uma mutation
    Form->>ServerAction: POST com sessão ADMIN
    ServerAction->>Database: regra e transação existentes
    ServerAction-->>Form: novo objeto de resultado
    Form->>Route: router.refresh() após cada estado de sucesso
```

### Responsive shells

| Viewport | Shell | Workflow de detalhe/edição |
| -------- | ----- | -------------------------- |
| 320–1023 px | Header compacto + bottom bar de 72 px + safe area | Overview sai do fluxo visual; detalhe usa a área principal inteira, mantendo header e bottom bar |
| 1024 px ou mais | Sidebar de 232 px, sem menu superior de sete links | Conteúdo em duas colunas; painel de 420–480 px, sem scroll interno |

- O breakpoint único é `1024px`.
- Padding principal: `16px` no mobile, `24px` no tablet e `32px` no desktop.
- O conteúdo desktop é fluido; Agenda pode usar toda a largura útil e cadastros têm medida máxima de leitura.
- Painéis de rota não são modais. `Mais` e confirmações destrutivas usam `<dialog>` nativo.
- A bottom bar permanece nos fluxos de detalhe. Ações fixas ficam acima dela e de `env(safe-area-inset-bottom)`.

---

## URL State

| Route | Existing state | New presentation state | Close/back behavior |
| ----- | -------------- | ---------------------- | ------------------- |
| `/grade` | `view`, `data`, `ocorrencia` | `acao=reserva\|fixo` | Fechar remove `acao`; voltar do detalhe remove `ocorrencia` e `acao` |
| `/alunos` | `editar` | `busca`, `status`, `plano`, `nova=1` | Fechar remove `editar`/`nova` e preserva filtros |
| `/alunos/[id]` | `id` | `editar=1` | Voltar retorna ao perfil |
| `/experimentais` | `telefone` | `visao=agora\|historico\|todas` | Filtros ficam na URL; telefone sempre busca todas as tentativas |
| `/experimentais/[id]` | `id` | `acao` somente quando uma ação exigir formulário | Fechar retorna ao detalhe |
| `/creditos` | `aluno` | `acao=conceder`, `credito`, `historico` | Fechar preserva a aluna |
| `/turmas` | nenhum | `recurso=turmas\|modalidades`, `status`, `nova`, `editar` | Fechar preserva recurso/status |
| `/planos` | nenhum | `status`, `nova`, `editar` | Fechar preserva status |
| `/feriados` | nenhum | `periodo=proximos\|historico`, `tipo`, `nova`, `editar` | Fechar preserva período |

Todos os parâmetros novos usam allowlists. Valores desconhecidos retornam ao default documentado. IDs inexistentes resultam em estado vazio/não encontrado, nunca em seleção de outro registro.

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --------- | -------- | ---------- |
| `Button`, `Chip`, `Field`, `Toast` | `src/modules/ui/components/kit.tsx` | Estender APIs nativas e acessibilidade sem trocar os tokens |
| `VacancyDucks` | `src/modules/ui/components/vacancy-ducks.tsx` | Reutilizar paths e capacidade real; somente adicionar escala responsiva |
| Auth guard | `src/modules/auth/services/session.ts` | Manter no layout e em toda action |
| Calendar domain | `src/modules/bookings/domain/calendar.ts` | Reutilizar janelas, semana e grade mensal |
| Occurrence reads | `src/modules/bookings/services/occurrences.ts` | Fonte única da composição e participantes |
| Forms e actions | `src/app/(admin)/**` e `src/modules/*/actions.ts` | Reusar contratos e mensagens; reorganizar a apresentação |
| Browser harness | `.specs/features/redesign-marca/walk.mjs` | Reutilizar Playwright Core + Edge instalado para capturas e walks |

### Integration Points

| System | Integration Method |
| ------ | ------------------ |
| Next.js App Router | Rotas atuais, `searchParams` assíncrono, `loading.tsx` e `error.tsx` |
| Drizzle/Postgres | Somente extensões de leitura; nenhuma migration |
| Server actions | Mesmas assinaturas sempre que possível; retorno de campo propagado à UI |
| Design system Yogue-se | Tokens existentes em `globals.css`; nenhum framework visual |

---

## Components

### Admin foundation

#### `AdminNavigation`

- **Purpose**: Renderizar sidebar, bottom bar e estado atual a partir da rota.
- **Location**: `src/modules/ui/components/admin-navigation.tsx`
- **Interfaces**:
  - `AdminNavigation({ adminName, logoutAction })`
  - `isNavItemActive(pathname, item): boolean`
- **Dependencies**: `usePathname`, Next `Link`, `Icon`.
- **Reuses**: guard e logout do layout atual. Um mapa único de navegação alimenta sidebar e bottom bar.

#### `MoreMenu`

- **Purpose**: Abrir os destinos secundários em bottom sheet acessível.
- **Location**: `src/modules/ui/components/more-menu.tsx`
- **Interfaces**: `MoreMenu({ adminName, items, logoutAction })`.
- **Dependencies**: `<dialog>`, `usePathname`, `useRef`.
- **Behavior**: `showModal()` ao abrir; fecha após navegação, no botão fechar e em `Escape`; devolve foco ao gatilho.

#### `ResponsiveWorkflow`

- **Purpose**: Compor overview e detalhe sem duplicar a rota ou o dado.
- **Location**: `src/modules/ui/components/responsive-workflow.tsx`
- **Interfaces**:
  - `ResponsiveWorkflow({ hasWorkflow, overview, children, closeHref, title })`
  - `hasWorkflow` adiciona uma classe no contêiner; CSS controla qual região aparece abaixo de 1024 px.
- **Dependencies**: Somente CSS/Tailwind; compatível com Server Components.
- **Reuses**: padrão comum à Agenda e formulários de cadastro.

#### `PageHeader`, `FilterBar`, `StatePanel` e `Icon`

- **Purpose**: Padronizar título+ação, busca/filtros GET, estados de leitura e ícones de traço.
- **Location**: `src/modules/ui/components/`.
- **Interfaces**:
  - `PageHeader({ title, description?, action? })`
  - `StatePanel({ kind: "loading" | "empty" | "error", title, body, retryHref? })`
  - `Icon({ name, size?: 20 })`
- **Dependencies**: Nenhuma biblioteca de ícones; SVGs locais de 20 px.
- **Reuses**: tokens, raios e foco da marca.

### Interaction primitives

#### `Field` e `Button`

- **Purpose**: Propagar acessibilidade e atributos nativos sem reescrever os formulários.
- **Location**: `src/modules/ui/components/kit.tsx`
- **Interfaces**:
  - `Field.children` passa a ser um único `ReactElement<FieldControlProps>`.
  - `Field` clona o controle com `aria-describedby=<id>-message` e `aria-invalid` quando houver erro.
  - `Button` aceita `ButtonHTMLAttributes<HTMLButtonElement>` e mantém `variant`, `small` e `type` atuais.
- **Dependencies**: `cloneElement` tipado, `useId` somente se um ID não for fornecido.
- **Reuses**: classes `.btn`, `.campo`, `.ajuda` e estilos existentes.

#### `ConfirmDialog`

- **Purpose**: Confirmar mutations destrutivas com consequência explícita.
- **Location**: `src/modules/ui/components/confirm-dialog.tsx`
- **Interfaces**:
  - `ConfirmDialog({ formId, trigger, title, consequence, confirmLabel })`
  - O botão final usa o atributo `form=<formId>` e `requestSubmit()` no formulário existente.
- **Dependencies**: `<dialog>` nativo e `Button`.
- **Reuses**: ações atuais, sem criar um segundo fluxo de mutation.

#### `ActionFeedback`

- **Purpose**: Padronizar sucesso, erro e refresh após action.
- **Location**: `src/modules/ui/components/action-feedback.tsx`
- **Interfaces**:
  - `ActionFeedback({ state })`
  - `state` é o objeto completo de `useActionState`, nunca apenas `state.ok`.
- **Behavior**: sucesso em pílula preta com `role=status`, dispensa manual e posição acima da bottom bar; erro inline persistente com `role=alert`.
- **Refresh**: cada formulário usa `useEffect` sobre o objeto de estado e chama `router.refresh()` em cada sucesso.
- **Pending**: cada submit usa `disabled={pending}` e `aria-disabled`, com o rótulo trocado para a ação em andamento; o formulário não cria um segundo estado de submissão.

### Agenda

#### `AgendaOverview`

- **Purpose**: Renderizar Dia, Semana e Mês nas apresentações mobile/desktop.
- **Location**: `src/app/(admin)/grade/agenda-overview.tsx`
- **Interfaces**: `AgendaOverview({ calendar, days, selectedKey? })`.
- **Reuses**: `resolveCalendarWindow`, `monthGridDates`, `VacancyDucks` e URLs existentes.
- **Rules**: `CalendarNav` deixa de emitir `ocorrencia` nos controles de período/vista. Links de vista usam navegação comum, não ARIA tabs incompletas.

#### `OccurrenceDetail`

- **Purpose**: Mostrar resumo, participantes e ações de uma ocorrência válida.
- **Location**: `src/app/(admin)/grade/occurrence-detail.tsx`
- **Interfaces**:
  - `OccurrenceDetail({ occurrence, students?, creditsByStudent?, action?, readOnly })`
  - O client wrapper recebe `key=occurrence.key` para reiniciar estado ao trocar de aula.
- **Reuses**: composição, participantes, avisos e resultados atuais.
- **Loading**: alunas e créditos para reserva/vínculo só são consultados quando `acao` exige esses dados.

#### Formulários da ocorrência

- **Location**: separar `booking-forms.tsx` em `booking-form.tsx`, `fixed-enrollment-form.tsx`, `attendance-actions.tsx` e `occurrence-actions.tsx`.
- **Reason**: o arquivo atual mistura grade, seleção e todos os formulários em um client component extenso.
- **Reuses**: as mesmas actions e mensagens. Cada formulário recebe ocorrência e participante pré-selecionados.

### Alunas e Experimentais

#### `StudentList`

- **Purpose**: Busca, filtros e ordenação da lista antes do formulário.
- **Location**: apresentação em `src/app/(admin)/alunos/student-list.tsx`; regras em `src/modules/students/domain/list.ts`.
- **Interfaces**:
  - `filterAndSortStudents(students, query): StudentWithPlan[]`
  - `query` contém `search`, `status?`, `planId?`.
- **Rules**: nome case-insensitive, telefone por `normalizePhone`, filtros com AND e `ATIVO` antes dos demais. O serviço aplica a função; a página não filtra.

#### `StudentProfile`

- **Purpose**: Perfil com ações contextuais e histórico ligado à Agenda.
- **Location**: `src/app/(admin)/alunos/[id]/page.tsx` com componentes locais.
- **Change**: `StudentBooking` ganha `classSlotId` na leitura existente para montar `classSlotId|date`; nenhuma coluna nova.

#### `ExperimentalList`

- **Purpose**: Separar operação e histórico sem perder a busca por telefone.
- **Location**: apresentação em `src/app/(admin)/experimentais/experimental-list.tsx`; regras em `src/modules/experimentals/domain/list.ts`.
- **Interfaces**:
  - `partitionExperimentals(items, now): { pending, upcoming, history }`
  - `upcoming` exige `APROVADA` e início maior ou igual ao instante atual em `America/Sao_Paulo`.
- **Rules**: `telefone` presente desativa o recorte de visão e retorna todas as tentativas daquele número.

#### `ConversionForm`

- **Purpose**: Converter uma experimental aprovada em horário fixo sem perder o vínculo com a solicitação.
- **Location**: reutilizar o formulário atual em `src/app/(admin)/experimentais/experimental-forms.tsx`.
- **Interfaces**: recebe os horários fixos disponíveis; `required` no grupo de escolha e validação de ao menos uma opção no cliente e no servidor.
- **Reuses**: labels existentes de modalidade, dia da semana e horário; a validação atual permanece a autoridade.
- **Behavior**: a lista de escolhas usa `fieldset`/`legend`, não checkboxes soltos sem contexto.

### Créditos e Estúdio

#### `CreditList`

- **Purpose**: Resumo antes do ledger e ações compatíveis com cada status.
- **Location**: `src/app/(admin)/creditos/credit-list.tsx` e `src/modules/credits/domain/labels.ts`.
- **Interfaces**:
  - `getCreditLabels()` cobre origem, status, ação e transição.
  - `canReturnCredit(status)` é compartilhado com o guard atual de `returnCredit`.
- **Rules**: cancelamento continua seguindo exatamente os estados aceitos pelo servidor; nenhum guard novo é inventado na UI.

#### `ClassConfiguration`

- **Purpose**: Separar Turmas/Modalidades e ordenar operação antes de inativos.
- **Location**: `src/modules/classes/domain/list.ts` + componentes locais.
- **Interfaces**: `groupClassConfiguration(types, slots, filters)`.
- **Rules**: seção `Ativas` antes de `Inativas`; dentro delas, segunda a domingo, horário e modalidade.

#### `BlockConfiguration`

- **Purpose**: Separar próximos bloqueios e histórico.
- **Location**: `src/modules/classes/domain/blocks-list.ts` + componentes locais.
- **Interfaces**: `partitionBlocks(holidays, closures, today)`.
- **Rules**: feriado com `date >= today` é atual/futuro; recesso com `endDate >= today` é atual/futuro; os demais são histórico.

#### `PlanConfiguration`

- **Purpose**: Exibir planos antes do formulário e manter preço legível na criação/edição.
- **Location**: componentes locais de `src/app/(admin)/planos` e formatação BRL compartilhada.
- **Interfaces**:
  - `formatPlanPrice(cents): string` usa `Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })`.
  - O formulário mostra o valor armazenado já formatado e uma ajuda textual com o formato aceito.
- **Rules**: a conversão de entrada e os validators existentes continuam no servidor; a UI não aceita um formato novo como se fosse regra de domínio.
- **Behavior**: `Novo plano`/`Editar` abrem `ResponsiveWorkflow` somente sob demanda.

---

## Data Models

Nenhum modelo de banco muda. Os novos modelos são de consulta e apresentação.

```typescript
type StudentListQuery = {
  search?: string
  status?: "ATIVO" | "INATIVO" | "EXPERIMENTAL" | "AGUARDANDO_MATRICULA"
  planId?: string
}

type ExperimentalListView = "agora" | "historico" | "todas"

type OccurrenceSelection = {
  view: "dia" | "semana" | "mes"
  date: string
  occurrenceKey?: string
  action?: "reserva" | "fixo"
}

type AdminActionState = {
  ok: boolean
  message?: string
  field?: string
}
```

`StudentBooking` passa a incluir `classSlotId: string`. O dado já existe no join atual de `listStudentBookings`.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| -------------- | -------- | ----------- |
| Falha em `listOccurrences` | Não converter para `[]`; renderizar `StatePanel(error)` com link para a mesma URL | `Não foi possível carregar a agenda` + `Tentar novamente` |
| Exceção de leitura em outra rota | `error.tsx` do grupo admin com `reset()` | Erro diferente de lista vazia, sem derrubar o shell |
| Carregamento de rota | `loading.tsx` do grupo admin | Estrutura estável e texto de carregamento, sem mock de dados |
| ID de detalhe inexistente | `StatePanel(empty/not-found)` | Nenhum primeiro registro é escolhido como fallback |
| Erro de campo | `Field` com ARIA + foco no primeiro `[aria-invalid=true]` | Mensagem junto ao campo e anunciada |
| Mutation pendente | Submit desabilitado + `aria-disabled`/texto pending | Sem dupla submissão |
| Segundo sucesso consecutivo | Efeito sobre o objeto de estado inteiro | Lista atualizada nas duas operações |
| Sem permissão | Guard atual no layout/action | Redirect/resposta atual, sem renderizar dados |

---

## Visual System

| Element | Decision |
| ------- | -------- |
| Cor e fonte | Tokens atuais e Outfit; nenhum valor novo de paleta |
| Superfícies | `pena` sobre `papel`; borda padrão de 1 px `linha` |
| Seleção | `pessego-claro` ou `pessego`, com texto preto e `aria-current` |
| Bordas fortes | 2 px preto apenas para foco estrutural, confirmação ou estado selecionado |
| Tipografia admin | 30 px para título mobile, 34 px desktop; corpo 15–16 px; dados secundários 13–14 px |
| Raios | `r-md` em listas/campos, `r-lg` em painéis e bottom sheet |
| Ícones | SVG local de traço, 20 px; sem emoji e sem biblioteca nova |
| Patinhos | Mesmos paths; `md` ou menor no mobile para caber oito sem overflow |
| Navbar | Clara, sem gradiente/sombra pesada; sem mascote no admin |
| Movimento | Transições curtas somente quando necessárias; `prefers-reduced-motion: reduce` remove painel, menu e feedback |
| Rolagem | Documento é o único contêiner de rolagem das listas; nenhum painel cria overflow interno |

### Target captures

As imagens abaixo são propostas de Design. Elas se tornam vinculantes somente quando o Design for aprovado; a implementação produzirá `<capture>.running.png` no mesmo viewport para comparação independente.

#### Agenda mobile — 390 × 844

![Agenda mobile](captures/agenda-mobile.png)

#### Detalhe da aula mobile — 390 × 844

![Detalhe da aula mobile](captures/occurrence-mobile.png)

#### Alunas mobile — 390 × 844

![Alunas mobile](captures/students-mobile.png)

#### Experimentais mobile — 390 × 844

![Experimentais mobile](captures/experimentals-mobile.png)

#### Menu Mais mobile — 390 × 844

![Menu Mais mobile](captures/more-mobile.png)

#### Agenda e ocorrência desktop — 1280 × 900

![Agenda desktop](captures/agenda-desktop.png)

#### Alunas com edição desktop — 1280 × 900

![Alunas desktop](captures/students-desktop.png)

#### Créditos desktop — 1280 × 900

![Créditos desktop](captures/credits-desktop.png)

---

## Verification Design

- **Unit**: filtros/ordenação de Alunas, grupos de Experimentais, grupos de Turmas e partição de bloqueios; cada branch recebe teste próprio (L-009/L-015).
- **Integration**: extensões de `listStudents`, `listExperimentals` e `listStudentBookings`; guards de actions existentes continuam verdes.
- **Component**: markup de navegação ativa, ARIA de campos, labels de crédito, patinhos e estados de leitura.
- **Browser**: 320, 360, 390, 768, 1024, 1280 e 1440 px; overflow, bottom bar, deep links, voltar/avançar, foco, duas mutations e todos os gestos AMF-01 a AMF-62.
- **Screens**: capturas em 390 e 1280 comparadas por um juiz de telas independente; nenhuma imagem será redimensionada após a captura.
- **Proof strength**: cada check citará o teste que cobre toda a claim, incluindo os casos nomeados (L-002).

---

## Risks & Concerns

| Concern | Location | Impact | Mitigation |
| ------- | -------- | ------ | ---------- |
| Shell desktop-first e sem estado ativo | `src/app/(admin)/layout.tsx:18-26,46-80` | Menu quebra linha e não oferece contexto | `AdminNavigation` com mapa único, breakpoint e `aria-current` |
| Client component grande mistura grade e mutations | `src/app/(admin)/grade/booking-forms.tsx` | Estado de uma aula pode vazar para outra e payload fica amplo | Separar overview/forms e usar `key=occurrence.key` |
| N+1 de créditos em toda navegação da Agenda | `src/app/(admin)/grade/page.tsx:69-87` | Custo cresce com a base de alunas | Consultar opções somente quando `acao=reserva`/`fixo`; manter otimização batch fora do escopo |
| Falha de leitura vira lista vazia | `src/app/(admin)/grade/page.tsx:63-67` | Administradora pode interpretar erro como ausência de aulas | `StatePanel(error)` e teste com falha real |
| Seleção fica inconsistente ao mudar período | `calendar-nav.tsx:36-107` | Painel e card podem divergir | Remover `ocorrencia` nos controles e nunca usar primeiro item como fallback |
| Refresh depende de booleano em várias telas | `plan-forms.tsx`, `student-forms.tsx`, `credit-forms.tsx`, `experimental-forms.tsx` | Segundo sucesso pode não atualizar dados | Efeito sobre o estado inteiro e walk com duas mutations |
| `Field` não propaga ajuda/erro ao controle | `src/modules/ui/components/kit.tsx:33-53` | Leitor de tela não recebe contexto suficiente | `cloneElement` tipado, ARIA e foco no primeiro inválido |
| Confirmações inconsistentes com `window.confirm` | `experimental-forms.tsx:119-133` e ações sem confirmação | Comportamento e aparência variam | `ConfirmDialog` nativo com consequência e teste de foco |
| Listas completas sem paginação | Serviços atuais | Crescimento pode degradar leitura no futuro | Filtros no servidor/domínio e document scroll; paginação fica explicitamente fora |
| Testes responsivos não fazem parte da suite Vitest | `package.json` e testes atuais | Regressões de viewport podem passar despercebidas | Walk reproduzível com Edge/Playwright Core e provas em Tasks |
| Novas capturas podem virar apenas inspiração informal | `design.md` e `captures/` | Implementação divergir do desenho aprovado | Após aprovação, citar capturas nos critérios e exigir `.running.png` + juiz independente |

---

## Tech Decisions

| Decision | Choice | Rationale |
| -------- | ------ | --------- |
| Breakpoint | 1024 px | Um único ponto simplifica testes e cobre mobile/tablet estreito |
| Painéis de rota | Não modais, controlados por URL | Deep links e voltar/avançar sem route slots |
| `Mais` e confirmações | `<dialog>` nativo | Focus trap, Escape e retorno de foco com pouco código |
| Filtros e ordenação | Funções puras em módulos de domínio, aplicadas pelos serviços | Toda regra visível fica alcançável pelo Vitest |
| Estado de formulário | Objeto completo de `useActionState` | Corrige refresh do segundo sucesso sem nova camada de estado |
| Ícones | SVG local | Mantém identidade e evita dependência visual |
| Payload da Agenda | Carregar opções de reserva sob demanda | Reduz o N+1 nas navegações comuns sem mudar contratos de mutation |
| Framework visual | Nenhum | Tailwind/CSS e tokens atuais são suficientes |
