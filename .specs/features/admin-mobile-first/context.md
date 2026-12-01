# Admin Mobile-first Context

**Gathered:** 2026-12-01
**Spec:** `.specs/features/admin-mobile-first/spec.md`
**Status:** Tasks approved; implementation starting

---

## Feature Boundary

Reestruturar toda a área administrativa existente com arquitetura de informação orientada à operação e experiência mobile-first. Preservar marca, regras de negócio, autenticação, server actions, rotas e deep links. Site público, formulário público de experimental, login visual, área da aluna e dashboard de indicadores ficam fora.

---

## Implementation Decisions

### Recorte e prioridade

- O recorte é o admin completo: shell, Agenda, Alunas, Experimentais, Créditos, Turmas, Planos, Feriados e recessos.
- Usuário: "Admin completo".
- A entrada operacional passa a ser a Agenda de hoje. Não será criado um dashboard de cartões nesta feature.
- Usuário escolheu "Operação por contexto": listas antes dos cadastros e criação/edição sob demanda.

### Navegação responsiva

- Desktop: sidebar com Agenda, Pessoas e Estúdio.
- Mobile e tablet estreito: bottom bar com Agenda, Alunas, Experimentais e Mais.
- Créditos fica acessível em Mais e no perfil da aluna.
- Turmas e modalidades, Planos, Feriados e recessos ficam no segundo nível de Estúdio/Mais.
- Usuário: "Sidebar + bottom bar".

### Agenda

- Dia/Hoje é a entrada da Agenda.
- No celular, Dia usa lista de aulas; Semana vira navegação por dias; Mês vira resumo que abre um dia.
- Desktop conserva grades completas de Semana e Mês.
- Detalhe da aula abre em painel lateral no desktop e em tela cheia no mobile.
- Nenhuma ocorrência será selecionada silenciosamente como fallback de uma seleção inválida.
- Usuário: "Dia primeiro, visões adaptadas".

### Listas e formulários

- Experimentais prioriza pendentes e próximas confirmadas; Alunas prioriza ativas; Feriados prioriza próximos.
- Históricos continuam acessíveis por filtros.
- Formulários de criação e edição deixam de ficar abertos por padrão.
- Painéis contextuais no desktop e telas cheias no mobile preservam voltar/avançar e deep links.
- Usuário: "Priorizar o que exige ação".

### Marca e referências

- Preservar cores, Outfit, patinhos, pílulas e voz Yogue-se.
- Suavizar contornos pesados e a composição rígida dos painéis do admin.
- Pêssego passa a ser usado principalmente para seleção e destaque.
- Usuário: "Preservar marca, suavizar UI".
- Linear, Attio, Stripe, Shopify e Material 3 são referências de comportamento, não de identidade visual. O pedido original foi "use outras ferramentas de admin como referencia".

### Consistência

- Corrigir, nas telas tocadas, atualização após duas ações consecutivas, associação de erros aos campos, distinção entre falha e vazio e reconciliação da ocorrência selecionada.
- Não alterar regras de crédito, reserva, cancelamento, autenticação ou banco para essas correções.
- Usuário: "Corrigir o que for tocado".

### Arquitetura do frontend

- Server Components e parâmetros de URL controlam detalhes, criação e edição.
- CSS responsivo alterna entre painel lateral no desktop e fluxo de página cheia no mobile, sem detecção de dispositivo no servidor.
- Pequenos client components cuidam somente de menu, foco, pending e confirmações.
- Usuário escolheu "URLs + CSS responsivo" em 2026-12-01.

### Aprovações

- Depois do plano consolidado, usuário respondeu: "Bora seguir".
- A spec foi aprovada em 2026-12-01 com: "segue".
- A arquitetura foi escolhida depois da aprovação da spec.
- O Design foi aprovado em 2026-12-01 com: "Aprovo o Design".
- As Tasks foram divididas em 57 tarefas atômicas e 66 checks, uma prova por critério AMF.
- As Tasks foram aprovadas em 2026-12-01 com: "Aprovo as Tasks".

---

## Agent's Discretion

- Breakpoints exatos entre os shells, dimensões dos painéis e escala tipográfica serão definidos no Design e verificados nos viewports da spec.
- A arquitetura de componentes será decidida no Design, sem adotar framework visual externo.
- Filtros novos serão implementados em camada alcançável pelos testes do projeto e representados na URL.
- As listas manterão rolagem no documento, sem criar contêineres de rolagem aninhados.

---

## Specific References

- `.specs/features/redesign-marca/captures/yogue-se-brand.html` - vinculante para tokens, Outfit, patinhos, voz e componentes que a spec mantém.
- O desktop-first e a composição rígida do admin nesse guia deixam de ser vinculantes conforme AD-049.
- [Stripe Dashboard](https://docs.stripe.com/dashboard/basics) - navegação por recursos, clientes e configurações; não vinculante.
- [Attio navigation](https://attio.com/help/reference/attio-101/introduction-to-navigating-attio) - sidebar e contexto de registros; não vinculante.
- [Material 3 navigation bar](https://m3.material.io/components/navigation-bar/guidelines) - três a cinco destinos na navegação inferior; não vinculante.
- Linear e Shopify - contenção visual e triagem operacional; não vinculantes.

---

## Deferred Ideas

- Dashboard com os indicadores do PRD 4.1.
- Site institucional, formulário público e área da aluna.
- Busca global, command palette, notificações, ações em massa e visões salvas.
- PWA ou aplicativo nativo.
