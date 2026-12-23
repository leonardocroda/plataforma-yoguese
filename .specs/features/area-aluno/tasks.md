# Área do Aluno Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

**Nomes das provas**: todo teste novo citado em `Proof: run` deve usar exatamente o nome depois de `✓ <suíte> >`; testes existentes citados nos Checks (T5, T6, T7 e T27) preservam o nome ao serem ajustados para AD-054. As suítes novas usam os nomes em inglês dos `describe` indicados nas tasks e nos Checks.

---

**Design**: `.specs/features/area-aluno/design.md`
**Status**: Approved
**Approved**: 2026-12-21 - user: "pode seguir"
**Build**: `npm run build; npm run lint`
**Run schema**: `npx vitest run src/db/__tests__/student-access-schema.int.test.ts --reporter=verbose`
**Run auth-unit**: `npx vitest run src/modules/auth/domain/__tests__/password.test.ts src/modules/auth/domain/__tests__/session-token.test.ts --reporter=verbose`
**Run auth**: `npx vitest run src/modules/auth/__tests__/credentials.int.test.ts src/modules/auth/__tests__/actions.int.test.ts src/modules/auth/__tests__/session.int.test.ts src/modules/auth/__tests__/student-access.int.test.ts src/modules/auth/__tests__/student-access-actions.int.test.ts src/modules/auth/__tests__/student-password.int.test.ts src/modules/auth/__tests__/student-password-actions.int.test.ts --reporter=verbose`
**Run students**: `npx vitest run src/modules/students/services/__tests__/student-email-sync.int.test.ts --reporter=verbose`
**Run student-session**: `npx vitest run src/modules/student-area/services/__tests__/session.int.test.ts --reporter=verbose`
**Run student-domain**: `npx vitest run src/modules/student-area/domain/__tests__/presentation.test.ts src/modules/student-area/domain/__tests__/calendar.test.ts src/modules/student-area/domain/__tests__/makeup.test.ts --reporter=verbose`
**Run credits**: `npx vitest run src/modules/credits/services/__tests__/credits.int.test.ts src/modules/credits/services/__tests__/credit-usage.int.test.ts --reporter=verbose`
**Run makeups**: `npx vitest run src/modules/credits/services/__tests__/makeups.int.test.ts src/modules/credits/services/__tests__/student-makeup-rules.int.test.ts src/modules/credits/services/__tests__/booking-cancellations.int.test.ts --reporter=verbose`
**Run cancellations**: `npx vitest run src/modules/credits/services/__tests__/cancellations.int.test.ts --reporter=verbose`
**Run student-writes**: `npx vitest run src/modules/student-area/services/__tests__/notice.int.test.ts src/modules/student-area/services/__tests__/makeups.int.test.ts src/modules/student-area/__tests__/actions.int.test.ts --reporter=verbose`
**Run student-reads**: `npx vitest run src/modules/student-area/services/__tests__/calendar.int.test.ts src/modules/student-area/services/__tests__/home.int.test.ts src/modules/student-area/services/__tests__/credits.int.test.ts --reporter=verbose`
**Run ui**: `npx vitest run src/app/__tests__/student-access.test.ts src/app/__tests__/student-password.test.ts src/app/__tests__/student-login.test.ts src/app/__tests__/student-shell.test.ts src/app/__tests__/student-home.test.ts src/app/__tests__/student-makeup.test.ts src/app/__tests__/student-calendar.test.ts src/app/__tests__/student-credits.test.ts src/app/__tests__/student-profile.test.ts --reporter=verbose`
**Run copy**: `npx vitest run src/app/__tests__/brand-copy.test.ts --reporter=verbose`

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: `README.md` seção "Testes" e comandos de `package.json`/`vitest.config.ts`; sem `AGENTS.md` - strong defaults aplicados às regras novas.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Schema, índices e migrations | integration | Default, unicidade nullable, migration aplicada e isolamento dos fixtures | `src/db/__tests__/*.int.test.ts` | Run schema |
| Domínio de autenticação (senha e token) | unit | Todos os ramos de geração, validação e claim opcional; 1:1 com ALU-04, ALU-09, ALU-11 e ALU-29 | `src/modules/auth/domain/__tests__/*.test.ts` | Run auth-unit |
| Serviços de credenciais, sessão, acesso e senha | integration | Todos os ACs e branches: login dos dois papéis, pendência, locks, rollback, hash e sessão curta | `src/modules/auth/__tests__/*.int.test.ts` | Run auth |
| Sincronização de e-mail do aluno | integration | Ambos os ramos de ALU-13: sucesso atômico e conflito sem alteração parcial | `src/modules/students/services/__tests__/*.int.test.ts` | Run students |
| Guarda de sessão da área do aluno | integration | Todas as entradas: anônimo, ADMIN, ALUNO órfão, troca pendente, aluno vinculado e action | `src/modules/student-area/services/__tests__/session.int.test.ts` | Run student-session |
| Domínio puro da área do aluno | unit | Todos os helpers de data, prazo, status, corte, escolha de crédito e mensagens; todos os branches | `src/modules/student-area/domain/__tests__/*.test.ts` | Run student-domain |
| Créditos e uso | integration | Status efetivo, ocorrência de uso, origem, histórico e transações; leitura após mutações | `src/modules/credits/services/__tests__/credit*.int.test.ts` | Run credits |
| Regras de reposição, aviso e cancelamento | integration | Limites semanal e diário, admin livre, início, vaga, concorrência, dono, tipo, 24h e crédito | `src/modules/credits/services/__tests__/makeups.int.test.ts`, `student-makeup-rules.int.test.ts`, `booking-cancellations.int.test.ts` | Run makeups |
| Concorrência do aviso fixo | integration | Duas transações simultâneas: um único aviso e um único crédito | `src/modules/credits/services/__tests__/cancellations.int.test.ts` | Run cancellations |
| Serviços e actions de leitura/escrita do aluno | integration | 1:1 com os ACs de Home, calendário, créditos, aviso, reposição, cancelamento, isolamento e concorrência | `src/modules/student-area/services/__tests__/*.int.test.ts` | Run student-writes e Run student-reads |
| Componentes, páginas e casca | unit | Markup de todos os estados, ações, confirmações, vazios e copy neutra; regras permanecem nos serviços | `src/app/__tests__/student-*.test.ts` | Run ui |
| Copy e vocabulário da marca | unit | Vocabulário proibido, copy pública com "você", caixa de frase e sem atalhos de vaga | `src/app/__tests__/brand-copy.test.ts` | Run copy |
| Walk de ponta a ponta e capturas | e2e | Todos os Independent Tests, 390px/1440px sem overflow e as duas capturas de referência reproduzidas | `.specs/features/area-aluno/walk.mjs` e `captures/*.running.png` | Walk (T43) |

## Gate Check Commands

> Generated from `package.json`, `README.md` e `vitest.config.ts` - confirm before Execute. Docker é pré-requisito das tasks com Testcontainers; o walk usa o dev server e o banco local.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | Após tasks somente com testes unitários | `npx vitest run --exclude "**/*.int.test.ts"` |
| Full | Após tasks com testes de integração | `npm test` |
| Build | Após tasks de interface e no fechamento | `npm run build; npm run lint` |

---

## Execution Plan

Phases are ordered and run sequentially - each phase completes before the next begins, and tasks within a phase execute in order.

### Phase 1: Schema e domínio de autenticação

```
T1 → T2 → T3 → T4 → T5 → T6
```

### Phase 2: Login e gestão de acesso

```
T7 → T8 → T9 → T10 → T11 → T12
```

### Phase 3: Sessão do aluno, senha, casca e login

```
T13 → T14 → T15 → T16 → T17 → T18 → T19 → T20 → T21
```

### Phase 4: Domínio e serviços existentes

```
T22 → T23 → T24 → T25 → T26 → T27 → T28
```

### Phase 5: Serviços e actions da área do aluno

```
T29 → T30 → T31 → T32 → T33 → T34
```

### Phase 6: Telas do aluno e walk

```
T35 → T36 → T37 → T38 → T39 → T40 → T41 → T42 → T43
```

Dependências entre fases:

```
T6 → T7
T5 → T13
T7 → T13
T21 → T22
T28 → T29
T34 → T35
```

Os batches previstos são Phase 1-2 (T1-T12, 12 tasks), Phase 3 (T13-T21, 9 tasks), Phase 4-5 (T22-T34, 13 tasks) e Phase 6 (T35-T43, 9 tasks). O uso de workers depende de aprovação explícita antes do Execute.

---

## Task Breakdown

### T1: Flag de troca obrigatória de senha no usuário

**What**: adicionar `users.mustChangePassword` booleano não nulo com default falso, gerar a migration e provar o default no schema.
**Where**: `src/db/schema/users.ts`
**Depends on**: None
**Reuses**: padrão de colunas e migrations Drizzle de `src/db/schema/credit*.ts` e `src/db/migrations`.
**Requirement**: ALU-04, ALU-06, ALU-09, ALU-11

**Done when**:

- [x] `users.mustChangePassword` existe com default `false` e nome de coluna `must_change_password`.
- [x] `npm run db:generate` cria migration aplicável e `student-access-schema.int.test.ts` cobre o default falso após inserir usuário sem informar a flag.
- [x] Teste de schema novo passa no gate full, sem alterar nem remover testes existentes.

**Tests**: integration
**Gate**: full
**Commit**: `feat(auth): add password change flag`

---

### T2: Vínculo único entre aluno e conta de acesso

**What**: transformar `students.user_id` em vínculo único nullable, gerar a migration e testar unicidade e múltiplos nulos.
**Where**: `src/db/schema/students.ts`
**Depends on**: T1
**Reuses**: `users` e coluna `students.userId` já existentes; helpers de schema dos testes de crédito.
**Requirement**: ALU-12

**Done when**:

- [x] `students.userId` tem índice único nomeado, permitindo vários `NULL` e recusando o mesmo usuário em dois alunos.
- [x] Migration gerada em `drizzle/` aplica sobre o schema da T1.
- [x] `student-access-schema.int.test.ts` prova os dois lados: dois alunos com `userId` nulo convivem e duas linhas com o mesmo `userId` falham; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(students): enforce one student per access account`

---

### T3: Geração e validação de nova senha

**What**: adicionar ao domínio de senha a geração de senha temporária e a validação de nova senha (mínimo, diferença e confirmação).
**Where**: `src/modules/auth/domain/password.ts`
**Depends on**: T2
**Reuses**: `hashPassword`/`verifyPassword` existentes; testes de `password.test.ts`.
**Requirement**: ALU-04, ALU-06, ALU-10, ALU-11

**Done when**:

- [x] `generateTemporaryPassword` usa `randomInt` e devolve senha com tamanho e variedade suficientes, sem caracteres ambíguos.
- [x] `validateNewPassword` recusa senha com menos de 8 caracteres, senha igual à atual (via callback de verificação) e confirmação diferente, com erro e campo claros; aceita o caso válido.
- [x] `password.test.ts` cobre todos os ramos e mantém os testes existentes; gate quick verde.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(auth): generate and validate student passwords`

---

### T4: Claim opcional de troca de senha no token assinado

**What**: estender `SessionPayload` e `verifySessionToken` com o claim opcional `passwordChangeRequired`, rejeitando valor não booleano.
**Where**: `src/modules/auth/domain/session-token.ts`
**Depends on**: T3
**Reuses**: assinatura, expiração e verificação HMAC atuais; testes de `session-token.test.ts`.
**Requirement**: ALU-09, ALU-29

**Done when**:

- [x] Token com papel `ALUNO` e `passwordChangeRequired: true` faz round trip preservando ambos.
- [x] Token sem o claim continua válido e o claim `false`/não booleano não é aceito como pendência.
- [x] `session-token.test.ts` cobre esses ramos e mantém os testes atuais; gate quick verde.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(auth): sign optional password change claim`

---

### T5: Claim opcional no cookie de sessão

**What**: permitir que `setSessionCookie` grave o claim somente quando verdadeiro e que `getSession` o exponha sem mudar o formato dos cookies existentes.
**Where**: `src/modules/auth/services/session.ts`
**Depends on**: T4
**Reuses**: `signSessionToken`, `verifySessionToken`, `getSession`, `setSessionCookie` e `clearSessionCookie`.
**Requirement**: ALU-09, ALU-29

**Done when**:

- [x] `setSessionCookie({ id, role, passwordChangeRequired: true })` grava o claim; sem a opção ou com `false`, o payload não ganha claim.
- [x] `getSession` devolve o claim apenas quando presente e mantém ADMIN, ALUNO e cookie inválido como antes.
- [x] `session.int.test.ts` cobre escrita/leitura do claim e preserva os testes existentes; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(auth): carry pending password change in session`

---

### T6: Login aceita ADMIN e ALUNO

**What**: remover o filtro de papel de `verifyCredentials` e atualizar o teste de credenciais para aceitar `ALUNO` com senha correta, sem consultar status do aluno.
**Where**: `src/modules/auth/services/credentials.ts`
**Depends on**: T5
**Reuses**: normalização de e-mail, `verifyPassword` e mensagem genérica existentes.
**Requirement**: ALU-17, ALU-18, ALU-20

**Done when**:

- [x] `verifyCredentials` autentica ADMIN e ALUNO pelo e-mail normalizado + hash, sem filtrar status de aluno.
- [x] E-mail inexistente e senha errada continuam devolvendo o mesmo `ok: false` genérico.
- [x] `credentials.int.test.ts` atualiza a asserção antiga de recusa de ALUNO para aceite e cobre ADMIN/ALUNO/falha; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(auth): accept students on login`

---

### T7: Login único redireciona por papel e pendência

**What**: atualizar `loginAction` para criar sessão ADMIN → `/grade` e sessão ALUNO → `/aluno` ou `/nova-senha` quando houver troca pendente.
**Where**: `src/modules/auth/actions.ts`
**Depends on**: T6
**Reuses**: `setSessionCookie`, `verifyCredentials`, validação de campos e `logoutAction`.
**Requirement**: ALU-16, ALU-17, ALU-20, ALU-24

**Done when**:

- [x] ADMIN válido recebe cookie sem claim e redireciona `/grade`.
- [x] ALUNO válido recebe papel `ALUNO` e claim apenas quando `mustChangePassword` está ativo; destino é `/nova-senha` com pendência e `/aluno` sem pendência.
- [x] Credencial inválida mantém a mensagem única `E-mail ou senha inválidos` e não grava cookie; logout continua limpando cookie e voltando a `/login`.
- [x] `actions.int.test.ts` cobre os cenários e preserva os testes atuais de validação/logout; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(auth): redirect login by role and pending password`

---

### T8: Serviço de liberação, regeneração e estado de acesso

**What**: criar o serviço administrativo que libera acesso, gera nova senha temporária e lê o estado de acesso com locks, hash e rollback.
**Where**: `src/modules/auth/services/student-access.ts`
**Depends on**: T7
**Reuses**: `users`, `students`, `normalizeEmail`, `generateTemporaryPassword`, `hashPassword`, transações Drizzle.
**Requirement**: ALU-01, ALU-02, ALU-03, ALU-04, ALU-06, ALU-08, ALU-12, ALU-14, ALU-15

**Done when**:

- [x] `releaseStudentAccess` trava o aluno, recusa conta existente ou e-mail já usado por outro usuário sem efeitos e cria `ALUNO` com e-mail normalizado, hash da senha temporária, `mustChangePassword = true` e vínculo em `students.user_id`, devolvendo a senha uma vez.
- [x] `generateNewTemporaryPassword` recusa aluno sem conta, troca o hash e marca pendência, invalidando a senha temporária anterior; `getStudentAccessState` devolve `hasAccess` e `loginEmail`.
- [x] Nenhum texto puro é persistido; vínculo, reservas, créditos, matrículas fixas e experimental ficam intactos; criação de aluno e conversão de experimental não criam conta.
- [x] `student-access.int.test.ts` cobre ALU-01 a ALU-04, ALU-06, ALU-08, ALU-12, ALU-14 e ALU-15, inclusive liberação concorrente; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(auth): release and reset student access`

---

### T9: Actions administrativas de acesso do aluno

**What**: expor `releaseStudentAccessAction`, `generateNewTemporaryPasswordAction` e `getStudentAccessStateAction` protegidas por `requireAdminSession`.
**Where**: `src/modules/auth/student-access-actions.ts`
**Depends on**: T8
**Reuses**: guarda `requireAdminSession`, serviço da T8 e padrão de retorno `ok/value`.
**Requirement**: ALU-05, ALU-28

**Done when**:

- [x] As três actions exigem sessão ADMIN e recusam sem sessão ou com sessão ALUNO sem tocar usuário, vínculo ou senha.
- [x] Actions válidas delegam ao serviço e devolvem a senha temporária somente na resposta de sucesso.
- [x] `student-access-actions.int.test.ts` prova recusa anônima, recusa ALUNO, leitura de estado e sucesso; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(auth): add admin student access actions`

---

### T10: Sincronizar e-mail de login ao editar aluno

**What**: em `updateStudent`, quando o aluno tiver conta vinculada, atualizar `students.email` e `users.email` na mesma transação e recusar e-mail de outro usuário.
**Where**: `src/modules/students/services/students.ts`
**Depends on**: T9
**Reuses**: `updateStudent`, `normalizeEmail`, `emailTaken`, transações Drizzle e tratamento de violação única.
**Requirement**: ALU-13

**Done when**:

- [x] Mudança de e-mail de aluno com conta atualiza os dois e-mails atomicamente e o login passa a funcionar só com o novo e-mail.
- [x] E-mail pertencente a outro usuário (ADMIN ou ALUNO) é recusado sem alterar aluno nem login; o e-mail antigo continua autenticando.
- [x] Aluno sem conta mantém o comportamento atual.
- [x] `student-email-sync.int.test.ts` cobre os dois ramos e o rollback; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(students): sync student login email`

---

### T11: Cartão de acesso do aluno no detalhe administrativo

**What**: criar o componente cliente que mostra estado de acesso, e-mail de login, botão correto e a senha temporária uma única vez com confirmação.
**Where**: `src/app/(admin)/alunos/[id]/student-access.tsx`
**Depends on**: T10
**Reuses**: `Button`, `Field`, `ActionFeedback`, `useActionState`, `router.refresh` e tokens de marca.
**Requirement**: ALU-02, ALU-07, ALU-08

**Done when**:

- [x] Sem conta mostra "Liberar acesso"; com conta mostra "Gerar nova senha temporária" e o e-mail de login.
- [x] Sucesso renderiza confirmação, e-mail e senha em `<code>`; a senha só existe no estado local da resposta e nunca é persistida em storage, URL ou cookie.
- [x] Um render limpo (recarregar/revisitar) não contém senha temporária; markup não usa termos proibidos de marca.
- [x] `student-access.test.ts` cobre os dois estados, sucesso, ausência de persistência e ausência após render limpo; gate quick verde.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(students): show student access card`

---

### T12: Integrar o cartão de acesso ao detalhe do aluno

**What**: carregar `getStudentAccessStateAction` na página `/alunos/[id]` e renderizar o cartão com o estado atual do aluno.
**Where**: `src/app/(admin)/alunos/[id]/page.tsx`
**Depends on**: T11
**Reuses**: página existente, `getStudentProfile` e action da T9.
**Requirement**: ALU-07, ALU-08

**Done when**:

- [x] A página passa `studentId`, `hasAccess` e `loginEmail` ao cartão; erro de leitura não quebra o restante do detalhe.
- [x] Página renderizada mostra o cartão com a ação correta para aluno com e sem conta.
- [x] `student-access.test.ts` ganha teste da página (mock da action) e o markup continua sem senha após render limpo; gate quick verde e `Run copy` verde.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(students): wire student access card to detail page`

---

### T13: Guarda de sessão e ator da área do aluno

**What**: criar o serviço de sessão do aluno com resolução de estado, ator de action, guarda de página e destino de login.
**Where**: `src/modules/student-area/services/session.ts`
**Depends on**: T5, T7
**Reuses**: `getSession`, tabelas `users`/`students`, `redirect`.
**Requirement**: ALU-09, ALU-21, ALU-22, ALU-23, ALU-25, ALU-26, ALU-27

**Done when**:

- [x] `resolveStudentAreaAccess` distingue `no-session`, `admin`, `no-student`, `password-change` e `student`; pendência só existe com claim verdadeiro e `mustChangePassword` verdadeiro.
- [x] Ator deriva exclusivamente de `users.id` da sessão + vínculo `students.user_id`; status do aluno nunca bloqueia.
- [x] `getStudentActionActor` recusa anônimo, ADMIN, órfão, pendente e papel errado; `requireStudentPageActor` redireciona e devolve `null` para órfão; `resolveStudentLoginDestination` devolve `/aluno` ou `/nova-senha` (e `/grade` para ADMIN).
- [x] `session.int.test.ts` cobre todos os estados e ambos os destinos; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(student-area): guard student session and actor`

---

### T14: Serviço de troca de senha do aluno

**What**: criar `changeStudentPassword` com validação de regras, verificação contra o hash temporário, atualização do hash e limpeza da flag.
**Where**: `src/modules/auth/services/student-password.ts`
**Depends on**: T13
**Reuses**: `validateNewPassword`, `verifyPassword`, `hashPassword`, tabela `users`.
**Requirement**: ALU-10, ALU-11

**Done when**:

- [x] Exige usuário `ALUNO` com `mustChangePassword = true`; senha válida é gravada só como hash e a flag vira `false`.
- [x] Senha curta, igual à temporária (verificada contra o hash atual) ou diferente da confirmação devolve erro claro e mantém a flag.
- [x] Senha nova igual à atual é recusada; trocar sem pendência também é recusado sem efeito.
- [x] `student-password.int.test.ts` cobre todos os ramos; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(auth): change student password`

---

### T15: Action de troca de senha e renovação da sessão

**What**: criar `changePasswordAction` que exige sessão ALUNO com claim pendente, chama o serviço, reemite cookie sem claim e redireciona `/aluno`.
**Where**: `src/modules/auth/student-password-actions.ts`
**Depends on**: T14
**Reuses**: `getSession`, `setSessionCookie`, serviço da T14 e `redirect`.
**Requirement**: ALU-09, ALU-10, ALU-11, ALU-27

**Done when**:

- [x] Sem sessão, ADMIN, órfão, sem claim pendente ou com flag limpa, a action recusa sem alterar senha nem cookie.
- [x] Sucesso reemite sessão `ALUNO` de 7 dias sem claim e redireciona `/aluno`; erro mantém sessão, claim e flag e devolve a mensagem.
- [x] `student-password-actions.int.test.ts` prova sucesso, cada recusa e continuidade da pendência; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(auth): add student password change action`

---

### T16: Formulário de nova senha

**What**: criar o componente cliente do formulário de nova senha com dois campos, estado de erro e ação de salvar.
**Where**: `src/app/nova-senha/change-password-form.tsx`
**Depends on**: T15
**Reuses**: `Button`, `Field`, `ActionFeedback`, `useActionState`, action da T15.
**Requirement**: ALU-10, ALU-11, ALU-19

**Done when**:

- [x] Campos "Nova senha" e "Confirme a nova senha", botão "Salvar nova senha" e link/botão "Sair" presentes.
- [x] Erros da action aparecem em `ActionFeedback`; nada usa termos proibidos de marca nem o feminino de aluno.
- [x] `student-password.test.ts` cobre labels, campos, botão e copy neutra; gate quick verde.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student-area): add new password form`

---

### T17: Página de criação de nova senha

**What**: criar `/nova-senha` fora do layout da área do aluno, com guarda por estado de acesso e cartão centralizado.
**Where**: `src/app/nova-senha/page.tsx`
**Depends on**: T16
**Reuses**: `getStudentAreaAccess`, `redirect`, formulário da T16 e tokens de marca.
**Requirement**: ALU-09, ALU-10, ALU-11

**Done when**:

- [x] Sem sessão → `/login`; ADMIN → `/grade`; aluno vinculado sem pendência → `/aluno`; órfão → `/aluno` (painel de recusa); pendente → formulário.
- [x] Página em estado pendente renderiza o formulário e o botão de sair, sem loop de redirecionamento.
- [x] `student-password.test.ts` cobre os cinco estados; gate quick verde e `Run copy` verde.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student-area): add new password page`

---

### T18: Login neutro e redirecionamento de aluno autenticado

**What**: atualizar a página `/login` para copy neutra com "você" e redirecionar sessão autenticada por papel/pendência.
**Where**: `src/app/login/page.tsx`
**Depends on**: T17
**Reuses**: `getSession`, `resolveStudentLoginDestination`, `LoginForm`, tokens de marca.
**Requirement**: ALU-19, ALU-21

**Done when**:

- [x] Copy neutra para os dois papéis, com "você", sem "Área da professora" e sem o feminino de aluno; mantém o campo e o botão de entrada.
- [x] Sessão ADMIN → `/grade`; sessão ALUNO → `/nova-senha` se pendente, senão `/aluno`; sem sessão renderiza o formulário.
- [x] `student-login.test.ts` prova copy neutra e os redirecionamentos; `Run copy` e gate quick verdes.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(auth): neutralize login copy and redirect students`

---

### T19: Casca e navegação do aluno

**What**: criar `StudentShell` com cabeçalho, navegação para Home/calendário/créditos/perfil, barra inferior no mobile e ação "Sair".
**Where**: `src/app/(aluno)/aluno/student-shell.tsx`
**Depends on**: T18
**Reuses**: `AdminNavigation` como referência, `logoutAction`, `usePathname`, tokens de marca.
**Requirement**: ALU-24, ALU-30

**Done when**:

- [x] Shell oferece links "Home" (`/aluno`), "Meu calendário" (`/aluno/calendario`), "Meus créditos" (`/aluno/creditos`), "Meu perfil" (`/aluno/perfil`) e "Sair" em qualquer tela.
- [x] Estado ativo usa `aria-current`, layout não cria overflow horizontal em 390px e desktop preserva a leitura.
- [x] `student-shell.test.ts` cobre links, estado ativo e presença do "Sair" ligado ao logout; gate quick verde.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student-area): add student shell navigation`

---

### T20: Layout guardado da área do aluno

**What**: criar o layout de `(aluno)/aluno` que resolve o acesso, redireciona anônimo/ADMIN/pendente e mostra recusa com "Sair" para ALUNO órfão.
**Where**: `src/app/(aluno)/aluno/layout.tsx`
**Depends on**: T19
**Reuses**: `getStudentAreaAccess`, `redirect`, `logoutAction`, `StudentShell` e tokens de marca.
**Requirement**: ALU-09, ALU-22, ALU-23, ALU-26, ALU-30

**Done when**:

- [x] `no-session` → `/login`; `admin` → `/grade`; `password-change` → `/nova-senha`; `no-student` → painel "Acesso indisponível" com "Sair"; `student` → `StudentShell`.
- [x] Nenhum dado de aluno é renderizado nos estados redirecionados ou de recusa.
- [x] `student-shell.test.ts` cobre os cinco estados com mocks do guard; gate quick verde.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student-area): guard student layout`

---

### T21: Loading da área do aluno

**What**: criar o `loading.tsx` da área do aluno com o texto "Respirando fundo…".
**Where**: `src/app/(aluno)/aluno/loading.tsx`
**Depends on**: T20
**Reuses**: tokens de marca e tipografia global.
**Requirement**: ALU-32

**Done when**:

- [x] Loading renderiza exatamente "Respirando fundo…" e estado acessível sem overflow.
- [x] `student-shell.test.ts` cobre o texto; gate quick verde.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student-area): add student loading state`

---

### T22: Apresentação e prazos da área do aluno

**What**: criar helpers puros de tempo relativo, prazo de crédito, datas/horas do estúdio, resumo de créditos e mensagens de feedback.
**Where**: `src/modules/student-area/domain/presentation.ts`
**Depends on**: T21
**Reuses**: `hourLabel`, `formatGradeDate`, helpers de `classes/domain/occurrences`, `isCreditValidForOccurrence`.
**Requirement**: ALU-34, ALU-35, ALU-37, ALU-41, ALU-60, ALU-76

**Done when**:

- [x] `formatRelativeFuture` devolve `daqui a N dias/horas/minutos` com piso, singular/plural e borda abaixo de 1 minuto.
- [x] `formatCreditExpiryHint` devolve `Vence hoje`, `Vence em N dias` (1..7) ou `O mais antigo vence em <dia> <mês>`; `summarizeAvailableCredits` conta só `DISPONIVEL` e informa se pode repor.
- [x] Datas e horas usam America/Sao_Paulo (`Terça, 19h`, `Terça, 10 de dezembro`, `12 dez`); mensagens de confirmação de reposição e de cancelamento trazem data/hora/modalidade e consequência do crédito.
- [x] `presentation.test.ts` cobre todos os ramos; gate quick verde.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student-area): format student area presentation`

---

### T23: Regras puras do calendário do aluno

**What**: criar funções puras de status, tipo, ordenação, partição e corte de 20 do calendário.
**Where**: `src/modules/student-area/domain/calendar.ts`
**Depends on**: T22
**Reuses**: tipos de reserva/ocorrência e constantes de status existentes.
**Requirement**: ALU-81, ALU-82, ALU-83, ALU-84, ALU-85, ALU-86

**Done when**:

- [x] Resolve `AGENDADA`, `PRESENCA`, `CANCELADA` e `FALTA` para os quatro rótulos e tipos (`Fixa`, `Reposição`, `Experimental`, `Avulsa`).
- [x] Próximas em ordem ascendente; histórico do mais recente ao mais antigo, limitado aos 20 últimos; listas vazias quando não há aulas.
- [x] `calendar.test.ts` cobre os ramos, ordenação, empate e corte; gate quick verde.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student-area): add calendar domain rules`

---

### T24: Regras puras da reposição do aluno

**What**: criar seleção do crédito válido mais antigo, motivos de vazio, mensagens de erro e confirmação de agendamento.
**Where**: `src/modules/student-area/domain/makeup.ts`
**Depends on**: T23
**Reuses**: `isCreditValidForOccurrence`, `creditStatusLabel` e helpers de apresentação da T22.
**Requirement**: ALU-57, ALU-59, ALU-60, ALU-66, ALU-67, ALU-69

**Done when**:

- [x] `selectEarliestValidCredit` filtra crédito do aluno `DISPONIVEL`, não vencido e com início da aula `<= expiresAt`, escolhendo o menor `expiresAt`.
- [x] Motivos de vazio e mapa de erros devolvem mensagens claras para falta de crédito, limite semanal, aula ativa no dia, vaga esgotada, ocorrência indisponível e aula iniciada.
- [x] `makeup.test.ts` cobre crédito expirado, dois válidos, crédito de outro aluno, crédito reservado e todos os motivos; gate quick verde.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student-area): add makeup domain rules`

---

### T25: Ocorrência de uso nos créditos do aluno

**What**: estender `listStudentCredits` para devolver a data, hora e modalidade da ocorrência em que o crédito foi usado.
**Where**: `src/modules/credits/services/credits.ts`
**Depends on**: T24
**Reuses**: joins atuais de `bookings`, `classSessions`, `classSlots` e `creditTransactions`.
**Requirement**: ALU-88, ALU-91, ALU-92

**Done when**:

- [x] `StudentCredit.usedOccurrence` contém `date`, `startTime`, `endTime` e `classTypeName` quando `usedBookingId` aponta para uma reserva com ocorrência; senão `null`.
- [x] Fonte, geração, vencimento, status efetivo e transações continuam iguais aos testes atuais.
- [x] `credit-usage.int.test.ts` cobre crédito usado e não usado, e `credits.int.test.ts` existente segue verde; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(credits): expose where a credit was used`

---

### T26: Guardas de dono e tipo no cancelamento de reserva

**What**: adicionar guardas opcionais de aluno e tipo em `registerBookingNonAttendance`, mantendo o caminho admin sem novas restrições.
**Where**: `src/modules/credits/services/booking-cancellations.ts`
**Depends on**: T25
**Reuses**: locks de ocorrência/reserva, transação e política de cancelamento existentes.
**Requirement**: ALU-78

**Done when**:

- [x] Input aceita `expectedStudentId` e `expectedBookingType` opcionais; dentro da transação, após os locks, reserva de outro aluno ou de tipo diferente é recusada sem alterar reserva, vaga ou crédito.
- [x] Chamadas atuais (admin/retirada) sem as opções preservam exatamente o comportamento atual.
- [x] `booking-cancellations.int.test.ts` ganha testes de dono errado e tipo diferente e todos os existentes passam; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(credits): guard booking cancellation owner and type`

---

### T27: Limites do autoatendimento e cancelamento de reposição pelo aluno

**What**: aplicar uma aula por dia e início futuro em `bookMakeupByStudent`, estender a elegibilidade e adicionar `cancelMakeupByStudent` com dono e tipo obrigatórios.
**Where**: `src/modules/credits/services/makeups.ts`
**Depends on**: T26
**Reuses**: `bookMakeupByStudent`, `getMakeupEligibility`, `registerBookingNonAttendance`, `countWeeklyMakeups`, `bookMakeupByAdmin`.
**Requirement**: ALU-61, ALU-62, ALU-63, ALU-64, ALU-65, ALU-66, ALU-68, ALU-70, ALU-71, ALU-72, ALU-73, ALU-74, ALU-75, ALU-78, ALU-79

**Done when**:

- [x] `hasActiveClassOnDate` considera vínculo fixo ativo cobrindo a data e reserva `ATIVA` de qualquer tipo; ignora ocorrência cancelada/bloqueada e aula do aluno `CANCELADA`/`FALTA`.
- [x] `bookMakeupByStudent` recusa dia com aula ativa e ocorrência já iniciada dentro da transação com lock do aluno; `getMakeupEligibility` expõe `hasActiveClassOnDate` e motivo; `bookMakeupByAdmin` continua sem limite semanal e sem limite diário.
- [x] `cancelMakeupByStudent` exige dono e `MAKEUP`, reutilizando 24h, devolução/cancelamento do crédito e locks existentes; dois cancelamentos concorrentes aplicam no máximo um efeito.
- [x] Testes existentes de `makeups.int.test.ts` que agendavam duas reposições no mesmo dia são ajustados para dias diferentes da mesma semana; `student-makeup-rules.int.test.ts` cobre ALU-61 a ALU-66, ALU-68 a ALU-75 e ALU-78/79 nas regras de serviço, sem apagar asserções; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(credits): enforce student makeup day limit and cancellation`

---

### T28: Lock de ocorrência no aviso fixo concorrente

**What**: garantir que `registerNonAttendance` adquira lock da linha de `class_sessions` dentro da transação antes de ler o aviso existente, evitando corrida no índice único.
**Where**: `src/modules/credits/services/cancellations.ts`
**Depends on**: T27
**Reuses**: transação, `resolveAbsence`, `grantCredit` e leitura de aviso existente.
**Requirement**: ALU-51, ALU-52

**Done when**:

- [x] Dois avisos concorrentes da mesma ocorrência são serializados pelo lock; o segundo enxerga o aviso e é recusado com erro de duplicidade, sem segundo crédito.
- [x] Aviso em ocorrência `BLOQUEADA` continua sendo decisão do wrapper do aluno; o serviço admin mantém o comportamento atual nos testes existentes.
- [x] `cancellations.int.test.ts` ganha teste concorrente nomeado e todos os testes atuais seguem verdes; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(credits): lock fixed notice session row`

---

### T29: Serviço de aviso de não comparecimento do aluno

**What**: criar o adaptador que valida a ocorrência futura, materializa sessão se preciso e chama `registerNonAttendance` com `adminLabel: "aluno"`.
**Where**: `src/modules/student-area/services/notice.ts`
**Depends on**: T28
**Reuses**: `materializeSession`, `registerNonAttendance`, `hoursUntilOccurrence`, helpers de UUID/data.
**Requirement**: ALU-43, ALU-44, ALU-45, ALU-46, ALU-47, ALU-48, ALU-49, ALU-51, ALU-52, ALU-54

**Done when**:

- [x] Valida UUID/data, exige vínculo fixo ativo cobrindo a ocorrência, sessão `AGENDADA` e início futuro (`hoursUntilOccurrence > 0`); recusa cancelada/bloqueada/duplicada/iniciada/sem vínculo sem efeitos, com mensagens claras.
- [x] Confirma aviso com >=24h (incluindo exatamente 24h) como `CANCELADA` com 1 crédito `CANCELAMENTO_AULA_FIXA`; abaixo de 24h (incluindo 23h59) como `FALTA` sem crédito; libera vaga e registra `aluno` na reserva e nas transações.
- [x] Devolve status e vencimento calculado para a Home; aviso e crédito jamais duplicam em concorrência.
- [x] `notice.int.test.ts` cobre todos os branches e a corrida; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(student-area): register student absence notice`

---

### T30: Serviço de reposição do aluno

**What**: criar listagem de opções elegíveis e agendamento com validação de crédito/dono, escolha do crédito mais antigo e mensagens do aluno.
**Where**: `src/modules/student-area/services/makeups.ts`
**Depends on**: T29
**Reuses**: `getMakeupEligibility`, `listMakeupTargets`, `bookMakeupByStudent`, `cancelMakeupByStudent`, `isCreditValidForOccurrence` e domínio da T24.
**Requirement**: ALU-56, ALU-57, ALU-58, ALU-59, ALU-60, ALU-61, ALU-62, ALU-63, ALU-66, ALU-67, ALU-69, ALU-71, ALU-72, ALU-73, ALU-74, ALU-75, ALU-78, ALU-79

**Done when**:

- [x] `getStudentMakeupOptions` lista só ocorrências futuras `AGENDADA` com vaga, crédito válido pelo início, semana abaixo de 2 e sem aula ativa no dia; ordena por data/hora e devolve `emptyReason` claro quando vazio.
- [x] `bookMakeupAsStudent` valida UUIDs, recusa crédito de outro aluno/não disponível/inválido para o início, escolhe o crédito válido que vence primeiro, chama `bookMakeupByStudent` e traduz cada erro sem efeito parcial.
- [x] `cancelMakeupAsStudent` delega com dono/tipo e devolve o crédito ou status para feedback; recusa reserva de outro aluno, não `MAKEUP`, inativa ou iniciada sem alterar nada.
- [x] `makeups.int.test.ts` cobre opções, agendamento, crédito mais antigo, limites, erros, vazio, cancelamento com >=24h, <24h, 24h exato, recusas e concorrência; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(student-area): book and cancel student makeups`

---

### T31: Serviço de leitura do calendário do aluno

**What**: montar `getStudentCalendar` a partir das reservas do aluno e das ocorrências dos vínculos fixos, aplicando o domínio da T23.
**Where**: `src/modules/student-area/services/calendar.ts`
**Depends on**: T30
**Reuses**: `bookings`, `fixedEnrollments`, `classSlots`, `materializeSession`, `getComposition`, helpers de ocorrências e domínio de calendário.
**Requirement**: ALU-81, ALU-82, ALU-83, ALU-84, ALU-85, ALU-86

**Done when**:

- [x] Lista apenas aulas do aluno; sessões existentes têm prioridade e evitam duplicar ocorrência virtual de vínculo fixo.
- [x] Próximas em ordem cronológica e histórico do mais recente ao mais antigo, com no máximo 20 passadas; presença inferida sem aviso/cancelamento; cancelada pelo estúdio aparece `Cancelada`.
- [x] Janela futura materializa só os próximos 60 dias; histórico gera no máximo 20 ocorrências por vínculo para trás; datas/horas no fuso do estúdio; listas vazias quando não há aulas.
- [x] `calendar.int.test.ts` cobre próprias/estranhas, tipos, aviso, reserva, cancelamento, presença, estúdio, corte 20 e vazio; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(student-area): read student calendar`

---

### T32: Serviço de leitura da Home do aluno

**What**: montar `getStudentHome` com resumo de créditos, próximas aulas fixas, reposições futuras e estados de aviso.
**Where**: `src/modules/student-area/services/home.ts`
**Depends on**: T31
**Reuses**: `listStudentCredits`, `getComposition`, vínculos fixos, `materializeSession`, helpers de ocorrência e domínio da T22.
**Requirement**: ALU-33, ALU-34, ALU-35, ALU-36, ALU-37, ALU-38, ALU-39, ALU-40, ALU-41, ALU-45, ALU-48, ALU-55

**Done when**:

- [x] Resumo de créditos conta só disponíveis não vencidos, calcula prazo mais antigo e `canBook`; zero créditos omitem prazo e "Repor".
- [x] Próxima ocorrência ativa futura de cada vínculo fixo ativo (até 8 semanas) aparece em ordem cronológica com data/hora do estúdio, modalidade, tempo relativo, composição/patinhos, `canNotice` e estado de aviso já registrado.
- [x] Aviso `CANCELADA` mostra mensagem com vencimento computado (`válido até <data>`); `FALTA` mostra mensagem sem crédito; após aviso `canNotice` é falso; sem aula futura devolve lista vazia.
- [x] Reposições `ATIVA` futuras listadas em ordem cronológica; `home.int.test.ts` cobre todos os branches; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(student-area): read student home`

---

### T33: Serviço de leitura dos créditos do aluno

**What**: montar `getStudentCreditsView` com créditos efetivos do aluno, resumo de disponíveis e prazo mais antigo.
**Where**: `src/modules/student-area/services/credits.ts`
**Depends on**: T32
**Reuses**: `listStudentCredits`, `summarizeAvailableCredits` e labels de crédito.
**Requirement**: ALU-87, ALU-88, ALU-89, ALU-90, ALU-91, ALU-92, ALU-93, ALU-94

**Done when**:

- [x] Lista somente créditos do aluno com status efetivo e resumo de disponíveis/prazo.
- [x] Crédito reservado cuja aula terminou vira `UTILIZADO`; crédito vencido vira `VENCIDO` e não conta como disponível na próxima leitura.
- [x] Uso contém data/hora/modalidade; fonte, geração, vencimento e histórico de transações preservados; aluno sem créditos devolve lista vazia e resumo zerado.
- [x] `credits.int.test.ts` cobre status, vencimento, uso e atualização após aviso com crédito, devolução de reposição e cancelamento pelo estúdio; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(student-area): read student credits`

---

### T34: Actions do aluno com identidade derivada da sessão

**What**: criar `notifyFixedAbsenceAction`, `bookMakeupAction` e `cancelMakeupAction` que obtêm o ator pela sessão e delegam aos serviços das T29/T30.
**Where**: `src/modules/student-area/actions.ts`
**Depends on**: T33
**Reuses**: `getStudentActionActor`, serviços de aviso/reposição, validação de UUID e mapeamento de erros.
**Requirement**: ALU-25, ALU-26, ALU-27, ALU-42, ALU-43, ALU-50, ALU-54, ALU-58, ALU-60, ALU-67, ALU-70, ALU-76, ALU-78

**Done when**:

- [x] Nenhuma action aceita `studentId` do navegador; todas usam o ator da sessão e recusam anônimo, ADMIN, órfão ou pendente sem alterar registros.
- [x] Entradas malformadas (UUID/data inválidos) e crédito/classe forjados são recusados sem reserva, vaga ou crédito alterados.
- [x] Caminhos válidos registram aviso, reserva e cancelamento para o aluno da sessão; retorno contém dados para confirmação/feedback (status do crédito, ocorrência e alvo).
- [x] `actions.int.test.ts` cobre recusas, identidade forjada, crédito forjado e caminhos válidos; gate full verde.

**Tests**: integration
**Gate**: full
**Commit**: `feat(student-area): add guarded student actions`

---

### T35: Ação de aviso de não comparecimento

**What**: criar o componente cliente com confirmação exata, chamada da action, erro e atualização da Home após registrar o aviso.
**Where**: `src/app/(aluno)/aluno/notice-action.tsx`
**Depends on**: T34
**Reuses**: `ConfirmDialog`, `ActionFeedback`, `notifyFixedAbsenceAction`, `router.refresh`.
**Requirement**: ALU-42, ALU-45, ALU-48, ALU-50, ALU-53, ALU-55

**Done when**:

- [x] Mostra "Avisar que não vou" e, antes de registrar, a confirmação exata "Você deseja avisar que não poderá comparecer a esta aula?"; cancelar não submete o formulário.
- [x] Confirmar chama a action com `classSlotId`/`date` e atualiza a Home; erro aparece em feedback sem alterar a tela.
- [x] Não oferece nenhum controle de retirada de aviso; após aviso registrado o controle não aparece.
- [x] `student-home.test.ts` cobre confirmação, cancelamento sem submissão, ausência de retirada e ação; gate quick verde.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student-area): add notice action`

---

### T36: Ação de cancelar reposição

**What**: criar o componente cliente de cancelamento com confirmação, consequência de 24h, feedback do crédito e atualização da tela.
**Where**: `src/app/(aluno)/aluno/cancel-makeup-action.tsx`
**Depends on**: T35
**Reuses**: `ConfirmDialog`, `ActionFeedback`, `cancelMakeupAction`, `cancelMakeupFeedback`, `router.refresh`.
**Requirement**: ALU-38, ALU-70, ALU-76, ALU-77, ALU-80

**Done when**:

- [x] Só aparece na lista de reposições marcadas, com botão "Cancelar reposição", confirmação e explicação da consequência com 24h ou mais e abaixo de 24h.
- [x] Cancelar a confirmação não submete nem altera reserva, vaga ou crédito.
- [x] Sucesso mostra feedback claro com a consequência do crédito e atualiza a Home; erro aparece em feedback.
- [x] `student-home.test.ts` cobre confirmação, cancelamento sem submissão, feedback e ausência de cancelamento em aulas fixas; gate quick verde.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student-area): add cancel makeup action`

---

### T37: Página Home do aluno

**What**: criar `/aluno` com a composição de `guide-home-aluno.png` usando dados reais de `getStudentHome`, estado vazio, erro com tentativa e link "Repor".
**Where**: `src/app/(aluno)/aluno/page.tsx`
**Depends on**: T36
**Reuses**: `requireStudentPageActor`, `getStudentHome`, `VacancyDucks`, `Button`, tokens de marca; componentes das T35/T36.
**Requirement**: ALU-33, ALU-34, ALU-35, ALU-36, ALU-37, ALU-38, ALU-39, ALU-40, ALU-41, ALU-45, ALU-48, ALU-55

**Done when**:

- [x] Composição mostra "Oi, <nome>", cartão de créditos com número e prazo, "Suas aulas fixas", "Reposições marcadas" e ações nas seções.
- [x] Créditos disponíveis mostram "Repor"; zero créditos mostram zero, omitem prazo e escondem "Repor"; sem aula fixa mostra vazio sem botão de aviso; sem reposição mostra o vazio exato da captura com pato.
- [x] Aulas fixas mostram dia/hora no fuso do estúdio, modalidade, tempo relativo, patinhos com rótulo de vagas e ação de aviso ou estado registrado; reposições mostram data/hora/modalidade e cancelamento.
- [x] Página em estado de erro mostra "Não foi possível carregar sua Home" e "Tentar de novo"; `student-home.test.ts` cobre todos os estados e copy sem termos proibidos; gate quick e `Run copy` verdes.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student-area): add student home page`

---

### T38: Fluxo de agendamento de reposição

**What**: criar o componente cliente que lista opções elegíveis agrupadas por data, confirma o uso de 1 crédito, mostra a confirmação e chama a action.
**Where**: `src/app/(aluno)/aluno/repor/makeup-booking.tsx`
**Depends on**: T37
**Reuses**: `ConfirmDialog`, `ActionFeedback`, `bookMakeupAction`, `makeupBookedMessage`, `Button`, `router.refresh`.
**Requirement**: ALU-56, ALU-58, ALU-60, ALU-66, ALU-69

**Done when**:

- [x] Cada opção mostra data, hora, modalidade, vagas como "N vagas livres de 8" (sem atalhos), confirmação com "Agendar reposição"/"Confirmar reposição" e usa 1 crédito.
- [x] A confirmação de sucesso mostra data, hora e modalidade e atualiza as listas; erro da action aparece em feedback.
- [x] Sem opções renderiza o motivo e nenhum controle de confirmação; `student-makeup.test.ts` cobre opções, diálogo, confirmação, vazio e copy; gate quick verde.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student-area): add makeup booking flow`

---

### T39: Página de reposição do aluno

**What**: criar `/aluno/repor` que guarda a sessão, lê as opções e renderiza o fluxo ou o estado vazio.
**Where**: `src/app/(aluno)/aluno/repor/page.tsx`
**Depends on**: T38
**Reuses**: `requireStudentPageActor`, `getStudentMakeupOptions`, `MakeupBookingFlow`, tokens de marca.
**Requirement**: ALU-56, ALU-60, ALU-66, ALU-69

**Done when**:

- [x] Página usa o aluno da sessão, mostra título, opções ou motivo de vazio e link "Voltar para a Home".
- [x] Erro de leitura tem estado com "Tentar de novo"; sessão inválida é redirecionada pelo guard.
- [x] `student-makeup.test.ts` cobre opções, vazio sem confirmação e erro; gate quick verde.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student-area): add makeup booking page`

---

### T40: Página Meu calendário

**What**: criar `/aluno/calendario` com próximas aulas e histórico (até 20), status, tipos e estado vazio.
**Where**: `src/app/(aluno)/aluno/calendario/page.tsx`
**Depends on**: T39
**Reuses**: `requireStudentPageActor`, `getStudentCalendar`, tokens de marca e `Button`.
**Requirement**: ALU-81, ALU-82, ALU-83, ALU-84, ALU-85, ALU-86

**Done when**:

- [x] Renderiza "Próximas aulas" e "Histórico" com data, hora, modalidade, tipo e status, na ordem do serviço.
- [x] Estado vazio claro quando não há aulas; erro com "Tentar de novo".
- [x] `student-calendar.test.ts` cobre listas, labels, ordem e vazio; gate quick verde e `Run copy` verde.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student-area): add student calendar page`

---

### T41: Página Meus créditos

**What**: criar `/aluno/creditos` com resumo de disponíveis, cartões de crédito com status efetivo, detalhes, uso e histórico, e estado vazio.
**Where**: `src/app/(aluno)/aluno/creditos/page.tsx`
**Depends on**: T40
**Reuses**: `requireStudentPageActor`, `getStudentCreditsView`, `creditStatusLabel`, `creditSourceLabel`, `creditTransactionLabel`, `formatGradeDate`.
**Requirement**: ALU-87, ALU-88, ALU-89, ALU-90, ALU-91, ALU-92, ALU-93, ALU-94

**Done when**:

- [x] Mostra contagem e prazo mais antigo, cada crédito com status `Disponível/Reservado/Utilizado/Vencido/Cancelado`, fonte, geração, vencimento e histórico com datas.
- [x] Crédito usado mostra data, hora e modalidade da aula; lista vazia mostra estado claro; erro tem "Tentar de novo".
- [x] `student-credits.test.ts` cobre labels, resumo, uso, histórico, vazio e copy; gate quick verde e `Run copy` verde.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(student-area): add student credits page`

---

### T42: Página Meu perfil somente leitura

**What**: criar `/aluno/perfil` com os dados do aluno da sessão, plano, matrícula e aulas fixas ativas, sem controles de edição e com vazios.
**Where**: `src/app/(aluno)/aluno/perfil/page.tsx`
**Depends on**: T41
**Reuses**: `requireStudentPageActor`, `getStudentProfile`, helpers de apresentação e tokens de marca.
**Requirement**: ALU-95, ALU-96, ALU-97

**Done when**:

- [x] Mostra somente nome, telefone, e-mail, data de nascimento, plano, data de matrícula e aulas fixas ativas do aluno da sessão.
- [x] Sem `input`, `select`, `textarea`, formulário ou botão de edição no conteúdo; ausentes mostram "não informado" ou "Nenhuma aula fixa ativa" sem erro.
- [x] `student-profile.test.ts` cobre dados completos, dados ausentes, ausência de controles e de dados de outro aluno; gate build (`npm run build; npm run lint`) verde.

**Tests**: unit
**Gate**: build
**Commit**: `feat(student-area): add read-only student profile`

---

### T43: Walk de ponta a ponta e capturas da Home

**What**: criar e executar o walk de `.specs/features/area-aluno/walk.mjs` cobrindo os Independent Tests, a responsividade 390/1440 e as capturas de referência.
**Where**: `.specs/features/area-aluno/walk.mjs`
**Depends on**: T42
**Reuses**: dev server em `:3001`, admin do `.env.local`, banco local, `walk.mjs` de features anteriores como padrão.
**Requirement**: ALU-07, ALU-08, ALU-31, ALU-42, ALU-50, ALU-60, ALU-70, ALU-76, ALU-77, ALU-80

**Done when**:

- [x] Walk cobre: admin libera acesso e recarrega sem senha; aluno entra com senha temporária, cria nova, vê Home, avisa aula >=24h e <24h, agenda reposição, cancela com confirmação e vê consequências; ADMIN não abre `/aluno`; aluno não abre `/grade`; sessão órfã é recusada.
- [x] Percorre `/aluno`, `/aluno/calendario`, `/aluno/creditos`, `/aluno/perfil` e `/aluno/repor` em 390px e 1440px sem overflow horizontal; salva `captures/guide-home-aluno.running.png` e `captures/guide-home-aviso.running.png` com os estados reais.
- [x] Walk roda sem `pageerror` e sem resposta 4xx/5xx inesperada; resultado registrado no Handoff.

**Tests**: e2e
**Gate**: build
**Commit**: `test(student-area): add end-to-end student walk`

---

## Checks

**C1** - Liberar acesso cria usuário `ALUNO` com e-mail normalizado e vínculo com o aluno (ALU-01, AC 1)
Proof: run auth | ✓ student access > creates an ALUNO user with normalized email and links it to the student

**C2** - Liberar acesso gera senha temporária no servidor e mostra uma vez com confirmação de sucesso (ALU-02, AC 2)
Proof: run auth | ✓ student access > returns a generated temporary password once on release
Proof: run ui | ✓ student access ui > shows the temporary password once with a success confirmation

**C3** - Conta existente ou e-mail de outro usuário recusa liberação sem criar ou alterar usuário ou vínculo (ALU-03, AC 3)
Proof: run auth | ✓ student access > refuses release when access exists or email belongs to another user

**C4** - Gerar nova senha substitui o hash, marca troca obrigatória e só a mais nova funciona (ALU-04, AC 4)
Proof: run auth | ✓ student access > replaces the password on regeneration and marks the change as required
Proof: run auth | ✓ student access > keeps only the newest temporary password working after regeneration

**C5** - Liberação e nova senha sem sessão ADMIN são recusadas sem alterar usuário, vínculo ou senha (ALU-05, AC 5)
Proof: run auth | ✓ student access actions > refuses release and regeneration without an admin session

**C6** - Só o hash da senha temporária é persistido, nunca o texto puro (ALU-06, AC 6)
Proof: run auth | ✓ student access > stores only the password hash and never the plain temporary password

**C7** - Recarregar ou revisitar o detalhe não mostra a senha temporária em texto puro (ALU-07, AC 7)
Proof: run ui | ✓ student access ui > hides the temporary password on a fresh render and never persists it
Proof: walk - recarregar o detalhe depois de liberar acesso não exibe a senha temporária

**C8** - Detalhe do aluno mostra estado de acesso, e-mail de login e a ação disponível para cada estado (ALU-08, AC 8)
Proof: run ui | ✓ student access ui > shows the access state with login email and the right action for each state
Proof: run ui | ✓ student access ui > passes login email and available action from the detail page

**C9** - Login com senha temporária redireciona `/nova-senha` e bloqueia telas da área até concluir a troca (ALU-09, AC 9)
Proof: run auth | ✓ auth actions > logs in a temporary-password ALUNO and redirects to /nova-senha
Proof: run student-session | ✓ student session > blocks student area while password change is pending
Proof: run ui | ✓ student shell > sends a pending student from the student layout to /nova-senha

**C10** - Nova senha válida (mínimo 8, diferente da temporária, igual à confirmação) é gravada com hash, limpa a pendência e abre a Home (ALU-10, AC 10)
Proof: run auth | ✓ student password > stores a valid new password hashed and clears the required change
Proof: run auth | ✓ student password actions > changes the password and opens the student home with a cleared claim
Proof: run ui | ✓ student password ui > renders the new password form with confirmation and a save action

**C11** - Senha curta, igual à temporária ou confirmação diferente é recusada com erro e mantém a pendência (ALU-11, AC 11)
Proof: run auth-unit | ✓ password > validates length difference and confirmation
Proof: run auth | ✓ student password > refuses short, repeated and mismatched passwords without clearing the change
Proof: run auth | ✓ student password actions > keeps the pending session when a new password is refused

**C12** - No máximo uma conta de acesso por aluno e um aluno por conta `ALUNO`, inclusive em corrida (ALU-12, AC 12)
Proof: run schema | ✓ student access schema > enforces one linked student per access account and allows multiple null links
Proof: run auth | ✓ student access > keeps one access account per student under concurrent release

**C13** - Editar o e-mail de aluno com conta atualiza o login; e-mail de outro usuário é recusado sem alteração parcial (ALU-13, AC 13)
Proof: run students | ✓ student email sync > updates the linked login email when the student email changes
Proof: run students | ✓ student email sync > refuses a new email that belongs to another user and keeps the old login working

**C14** - Liberar acesso ou gerar nova senha não altera matrículas fixas, reservas, créditos nem experimental (ALU-14, AC 14)
Proof: run auth | ✓ student access > leaves enrollments, bookings, credits and experimentals untouched on access changes

**C15** - Acesso só nasce de ação explícita do admin, nunca da criação de aluno ou conversão de experimental (ALU-15, AC 15)
Proof: run auth | ✓ student access > creates access only by explicit release and never on student creation or experimental conversion

**C16** - Credenciais ADMIN válidas criam sessão ADMIN e redirecionam para `/grade` (ALU-16, AC 1)
Proof: run auth | ✓ auth actions > login valido inicia a sessao e redireciona a /grade (AUTH-02)

**C17** - Credenciais de aluno válidas criam sessão ALUNO e redirecionam para `/aluno` ou `/nova-senha` quando pendente (ALU-17, AC 2)
Proof: run auth | ✓ auth actions > logs in an ALUNO and redirects to /aluno
Proof: run auth | ✓ auth actions > logs in a temporary-password ALUNO and redirects to /nova-senha

**C18** - Login aceita aluno com qualquer status, incluindo `EXPERIMENTAL`, `AVULSO` e `INATIVO` (ALU-18, AC 3)
Proof: run auth | ✓ auth actions > logs in students with EXPERIMENTAL AVULSO and INATIVO status

**C19** - Página de login tem copy neutra para os dois papéis, com "você", sem "Área da professora" e sem o feminino de aluno (ALU-19, AC 4)
Proof: run ui | ✓ student login > shows neutral copy for both roles without feminine student noun
Proof: run copy | ✓ voice > addresses the reader as voce and keeps sentence case

**C20** - E-mail inexistente ou senha errada devolvem a mesma mensagem genérica e não criam sessão (ALU-20, AC 5)
Proof: run auth | ✓ auth actions > credencial invalida devolve exatamente a mensagem generica, sem sessao (AUTH-03)
Proof: run auth | ✓ credentials > e-mail desconhecido e senha errada falham com o mesmo erro generico

**C21** - Aluno autenticado que abre `/login` é redirecionado para `/aluno` ou `/nova-senha` conforme a pendência (ALU-21, AC 6)
Proof: run student-session | ✓ student session > sends an authenticated student from login to /aluno or /nova-senha while pending
Proof: run ui | ✓ student login > redirects an authenticated student from /login to /aluno or /nova-senha while pending

**C22** - Rota da área do aluno sem sessão redireciona para `/login` sem mostrar dados do aluno (ALU-22, AC 7)
Proof: run ui | ✓ student shell > sends anonymous visitors from the student layout to /login without student data

**C23** - Sessão ADMIN em rota da área do aluno redireciona para `/grade` sem mostrar dados do aluno (ALU-23, AC 8)
Proof: run ui | ✓ student shell > sends an ADMIN session from the student layout to /grade without student data

**C24** - "Sair" limpa o cookie de sessão e redireciona para `/login` (ALU-24, AC 9)
Proof: run auth | ✓ auth actions > Sair limpa o cookie e volta ao /login (AUTH-06)
Proof: run ui | ✓ student shell > renders navigation and the Sair action wired to logout

**C25** - Toda leitura e escrita deriva o aluno exclusivamente da sessão e ignora identificador enviado pelo navegador (ALU-25, AC 10)
Proof: run student-session | ✓ student session > derives the student actor only from the session link and ignores a supplied student id
Proof: run student-writes | ✓ student actions > ignores a forged student id sent by the browser

**C26** - Sessão ALUNO sem aluno vinculado tem rotas negadas e actions recusadas (ALU-26, AC 11)
Proof: run student-session | ✓ student session > returns no student access for an unlinked ALUNO session
Proof: run ui | ✓ student shell > shows the denied state and Sair for an ALUNO without a linked student
Proof: run student-writes | ✓ student actions > refuses every student action for an unlinked ALUNO

**C27** - Action da área do aluno sem sessão ALUNO é recusada sem alterar registros (ALU-27, AC 12)
Proof: run student-session | ✓ student session > refuses action actors without session, with pending password or without linked student
Proof: run student-writes | ✓ student actions > refuses notice, booking and cancellation without an ALUNO session
Proof: run auth | ✓ student password actions > refuses password change without an ALUNO pending session

**C28** - Rotas e actions administrativas permanecem inacessíveis a sessões ALUNO (ALU-28, AC 13)
Proof: run auth | ✓ session > sessao de ALUNO nao passa no guard do admin
Proof: run auth | ✓ student access actions > refuses admin access actions with an ALUNO session

**C29** - Sessões de aluno são identificadas pelo papel ALUNO no cookie assinado (ALU-29, AC 14)
Proof: run auth-unit | ✓ session-token > keeps the ALUNO role and optional password change claim in the signed payload
Proof: run auth | ✓ session > writes and reads the pending password change claim only when true

**C30** - Toda tela da área oferece navegação para Home, Meu calendário, Meus créditos, Meu perfil e "Sair" (ALU-30, AC 1)
Proof: run ui | ✓ student shell > renders navigation and the Sair action wired to logout

**C31** - Área do aluno renderiza sem overflow horizontal em 390px e 1440px (ALU-31, AC 2)
Proof: walk - todas as telas do aluno em 390px e 1440px sem overflow horizontal

**C32** - Tela carregando mostra o texto "Respirando fundo…" (ALU-32, AC 3)
Proof: run ui | ✓ student shell > renders the loading text Respirando fundo…

**C33** - Home `/aluno` mostra a composição de `captures/guide-home-aluno.png` alcançada por login de aluno com dados reais (ALU-33, AC 1)
Proof: browser captures/guide-home-aluno.running.png
Proof: run ui | ✓ student home page > renders the greeting, credit card, fixed classes and marked makeups composition

**C34** - Home com crédito disponível mostra a quantidade e o prazo mais antigo nos três formatos (ALU-34, AC 2)
Proof: run student-domain | ✓ student presentation > formats the credit expiry hint for far, near and today
Proof: run student-reads | ✓ student home > shows the credit count and oldest expiry hint
Proof: run ui | ✓ student home page > renders available credit count and expiry hint

**C35** - Enquanto há crédito disponível não vencido, a Home mostra "Repor" (ALU-35, AC 3)
Proof: run student-reads | ✓ student home > keeps Repor available while at least one unexpired credit exists
Proof: run ui | ✓ student home page > shows Repor with available credits

**C36** - Sem crédito disponível, a Home mostra zero, omite prazo e esconde "Repor" (ALU-36, AC 4)
Proof: run student-reads | ✓ student home > shows zero credits without expiry hint or Repor when none available
Proof: run ui | ✓ student home page > omits expiry text and Repor with zero credits

**C37** - "Suas aulas fixas" lista próximas em ordem cronológica com dia/hora, modalidade, tempo relativo, patinhos e aviso (ALU-37, AC 5)
Proof: run student-domain | ✓ student presentation > formats relative future time in days hours and minutes
Proof: run student-reads | ✓ student home > lists upcoming fixed classes chronologically with time modality and relative time
Proof: run ui | ✓ student home page > renders fixed classes with day, time, modality, relative time, ducks and notice action

**C38** - "Reposições marcadas" lista reposições `ATIVA` futuras em ordem cronológica com data, hora, modalidade e cancelamento (ALU-38, AC 6)
Proof: run student-reads | ✓ student home > lists upcoming active makeups chronologically with date time and modality
Proof: run ui | ✓ student home page > renders marked makeups with date, time, modality and cancel action

**C39** - Sem reposição futura, "Reposições marcadas" mostra "Nenhuma reposição marcada", "Você tem créditos para usar quando quiser." e o pato (ALU-39, AC 7)
Proof: run ui | ✓ student home page > shows the empty marked makeups state with exact copy and duck
Proof: browser captures/guide-home-aluno.running.png

**C40** - Sem aula fixa futura, "Suas aulas fixas" mostra estado vazio e nenhum botão de aviso (ALU-40, AC 8)
Proof: run student-reads | ✓ student home > returns no fixed classes when none are upcoming
Proof: run ui | ✓ student home page > shows the fixed classes empty state without notice button

**C41** - Home mostra data e hora de início no fuso de America/Sao_Paulo (ALU-41, AC 9)
Proof: run student-domain | ✓ student presentation > formats studio weekday and long dates in America/Sao_Paulo

**C42** - Clicar "Avisar que não vou" mostra a confirmação exata antes de registrar qualquer mudança (ALU-42, AC 1)
Proof: run ui | ✓ student home page > asks for the exact notice confirmation before registering

**C43** - Aviso com 24h ou mais define a reserva FIXED como `CANCELADA` e libera a vaga (ALU-43, AC 2)
Proof: run student-writes | ✓ student notice > records a notice at 24 hours or more as CANCELADA and releases the spot

**C44** - Aviso com 24h ou mais gera exatamente um crédito `CANCELAMENTO_AULA_FIXA` vencendo às 23:59:59.999 do 30º dia após a aula (ALU-44, AC 3)
Proof: run student-writes | ✓ student notice > grants one CANCELAMENTO_AULA_FIXA credit expiring at the end of the 30th day

**C45** - Após aviso com crédito, a aula mostra "Aviso registrado" desabilitado e a mensagem com o vencimento computado, no estado de `captures/guide-home-aviso.png` (ALU-45, AC 4)
Proof: browser captures/guide-home-aviso.running.png
Proof: run student-reads | ✓ student home > shows the registered notice state and computed credit expiry message

**C46** - Aviso abaixo de 24h, incluindo 23h59, define a reserva FIXED como `FALTA` e libera a vaga (ALU-46, AC 5)
Proof: run student-writes | ✓ student notice > records a notice under 24 hours as FALTA and releases the spot

**C47** - Aviso abaixo de 24h não gera crédito (ALU-47, AC 6)
Proof: run student-writes | ✓ student notice > generates no credit for a notice under 24 hours

**C48** - Após aviso abaixo de 24h, a aula mostra "Aviso registrado" desabilitado e a mensagem sem crédito, no estado de `captures/guide-home-aviso.png` (ALU-48, AC 7)
Proof: browser captures/guide-home-aviso.running.png
Proof: run student-reads | ✓ student home > shows the registered notice state and no-credit message under 24 hours

**C49** - Aviso exatamente 24h antes é tratado como 24h ou mais, com `CANCELADA` e crédito (ALU-49, AC 8)
Proof: run student-writes | ✓ student notice > treats a notice at exactly 24 hours as CANCELADA with a credit

**C50** - Desistir da confirmação do aviso não altera reserva, vaga nem crédito (ALU-50, AC 9)
Proof: run ui | ✓ student home page > keeps the notice form unsubmitted when the dialog is dismissed

**C51** - Aviso em aula iniciada, cancelada, bloqueada, sem vínculo fixo ou já avisada é recusado sem alterações (ALU-51, AC 10)
Proof: run student-writes | ✓ student notice > refuses started cancelled blocked unlinked and duplicate notices without changes

**C52** - Dois avisos simultâneos da mesma aula fixa aceitam no máximo um e geram no máximo um crédito (ALU-52, AC 11)
Proof: run cancellations | ✓ non attendance > accepts only one concurrent fixed notice with one credit
Proof: run student-writes | ✓ student notice > accepts at most one of two concurrent notices with one credit

**C53** - A área do aluno não oferece retirada de aviso; retirada continua exclusiva do admin (ALU-53, AC 12)
Proof: run ui | ✓ student home page > never offers a withdrawal control for the student notice

**C54** - Aviso do aluno registra o responsável "aluno" na reserva e nas transações de crédito (ALU-54, AC 13)
Proof: run student-writes | ✓ student notice > records adminLabel aluno on the booking and credit transactions

**C55** - Depois de avisar, a Home não oferece novamente "Avisar que não vou" para aquela aula (ALU-55, AC 14)
Proof: run student-reads | ✓ student home > hides the notice action after a notice is registered
Proof: run ui | ✓ student home page > hides the notice action once a notice is registered

**C56** - Clicar "Repor" abre o fluxo listando só aulas com ocorrência futura `AGENDADA`, vaga livre e elegibilidade para o aluno (ALU-56, AC 1)
Proof: run student-writes | ✓ student makeup > lists only future AGENDADA occurrences with a free spot and eligibility
Proof: run ui | ✓ student makeup ui > shows eligible classes with date time modality and spots

**C57** - O fluxo oferece só aulas cujo início não passa do vencimento de pelo menos um crédito disponível não vencido (ALU-57, AC 2)
Proof: run student-writes | ✓ student makeup > offers only classes starting before at least one available credit expires

**C58** - Selecionar uma aula elegível e confirmar cria reserva `MAKEUP` para a ocorrência e ocupa a vaga (ALU-58, AC 3)
Proof: run student-writes | ✓ student makeup > creates a MAKEUP booking and occupies the spot

**C59** - Confirmar a reposição marca como `RESERVADO` e vincula o crédito disponível válido que vence primeiro (ALU-59, AC 4)
Proof: run student-domain | ✓ student makeup domain > selects the available valid credit that expires first
Proof: run student-writes | ✓ student makeup > reserves the available credit that expires first

**C60** - Após agendar, mostra confirmação com data, hora e modalidade e a reposição aparece em "Reposições marcadas" e "Meu calendário" (ALU-60, AC 5)
Proof: run student-domain | ✓ student makeup domain > builds the booking confirmation with date time and modality
Proof: run student-writes | ✓ student makeup > exposes a new booking in home and calendar on next render
Proof: walk - agendar reposição mostra data hora e modalidade e aparece na Home e no calendário

**C61** - Com 2 reservas `ATIVA` `MAKEUP` na semana da ocorrência, o autoatendimento recusa nova reposição mesmo com crédito (ALU-61, AC 6)
Proof: run makeups | ✓ makeups > blocks the third makeup of the week for the student self service
Proof: run student-writes | ✓ student makeup > refuses a makeup in a week with two active makeups even with a credit

**C62** - Com 2 reservas `ATIVA` `MAKEUP` em outra semana, o autoatendimento permite reposição na semana escolhida se as demais regras permitirem (ALU-62, AC 7)
Proof: run makeups | ✓ makeups > counts only the makeups of the occurrence week
Proof: run student-writes | ✓ student makeup > allows a makeup in a week after two makeups in another week

**C63** - Com aula ativa na data escolhida (vínculo fixo ativo ou reserva `ATIVA` de qualquer tipo), o autoatendimento recusa a reposição (ALU-63, AC 8)
Proof: run makeups | ✓ student makeup rules > refuses self-service on a date with an active fixed class or active booking
Proof: run student-writes | ✓ student makeup > refuses a makeup on a date with an active fixed class or booking

**C64** - Aula `CANCELADA`/`FALTA` do aluno ou ocorrência cancelada/bloqueada não conta como aula ativa no dia (ALU-64, AC 9)
Proof: run makeups | ✓ student makeup rules > frees a date when the fixed class is cancelled or absent or the occurrence is cancelled or blocked

**C65** - O caminho admin continua permitindo reposição além do limite semanal e em dia com outra aula (ALU-65, AC 10)
Proof: run makeups | ✓ makeups > lets the admin book a makeup beyond the weekly limit and on a day with another class

**C66** - Reposição sem crédito válido, com semana cheia, aula ativa no dia, lotada, cancelada/bloqueada ou iniciada é recusada com motivo claro e sem efeitos (ALU-66, AC 11)
Proof: run student-domain | ✓ student makeup domain > maps raw makeup errors to clear student messages
Proof: run student-writes | ✓ student makeup > refuses each ineligible booking with a clear reason and no side effects

**C67** - Crédito ou aula forjados no navegador (outro aluno, não disponível ou inválido para a ocorrência) são recusados sem alterar reserva, vaga ou crédito (ALU-67, AC 12)
Proof: run student-writes | ✓ student actions > refuses forged credit and class without changing booking spot or credits

**C68** - Corrida pela última vaga ou duas reposições do mesmo aluno no mesmo dia/horário confirmam no máximo uma operação (ALU-68, AC 13)
Proof: run makeups | ✓ makeups > confirms one of two concurrent bookings with the same credit
Proof: run makeups | ✓ student makeup rules > confirms at most one booking for the last spot or same-day duplicate

**C69** - Sem aula elegível, o fluxo mostra estado vazio com o motivo e nenhum controle de confirmação (ALU-69, AC 14)
Proof: run student-domain | ✓ student makeup domain > returns the empty makeups reason for each blocking flag
Proof: run student-writes | ✓ student makeup > returns an empty flow with the blocking reason when no class is eligible
Proof: run ui | ✓ student makeup ui > shows the blocking reason without a confirmation control when no class is eligible

**C70** - Clicar "Cancelar reposição" em uma reposição `ATIVA` futura pede confirmação antes de cancelar (ALU-70, AC 1)
Proof: run ui | ✓ student home page > asks for confirmation before cancelling a makeup

**C71** - Cancelamento confirmado com 24h ou mais define `MAKEUP` como `CANCELADA` e libera a vaga (ALU-71, AC 2)
Proof: run student-writes | ✓ student makeup > cancels a makeup at 24 hours or more and frees the spot

**C72** - Cancelamento com 24h ou mais devolve o mesmo crédito para `DISPONIVEL` com o vencimento original (ALU-72, AC 3)
Proof: run student-writes | ✓ student makeup > returns the same credit with its original expiry after a 24h cancellation

**C73** - Cancelamento abaixo de 24h, incluindo 23h59, define `MAKEUP` como `FALTA` e libera a vaga (ALU-73, AC 4)
Proof: run student-writes | ✓ student makeup > records FALTA and frees the spot when cancelling under 24 hours

**C74** - Cancelamento abaixo de 24h define o mesmo crédito como `CANCELADO`, mantém o vencimento original e não gera crédito novo (ALU-74, AC 5)
Proof: run student-writes | ✓ student makeup > cancels the same credit with no new credit under 24 hours

**C75** - Cancelamento exatamente 24h antes devolve o crédito (ALU-75, AC 6)
Proof: run student-writes | ✓ student makeup > returns the credit at exactly 24 hours

**C76** - Ao concluir o cancelamento, mostra feedback com a consequência do crédito e atualiza "Reposições marcadas", "Meu calendário" e "Meus créditos" (ALU-76, AC 7)
Proof: run student-domain | ✓ student presentation > describes the returned and cancelled credit consequences
Proof: walk - cancelar reposição mostra a consequência do crédito e atualiza Home calendário e créditos

**C77** - Desistir da confirmação do cancelamento não altera reserva, vaga nem crédito (ALU-77, AC 8)
Proof: run ui | ✓ student home page > keeps the makeup unchanged when the cancel dialog is dismissed

**C78** - Cancelamento de reserva inexistente, não `MAKEUP`, inativa, de outro aluno ou já iniciada é recusado sem alterações (ALU-78, AC 9)
Proof: run makeups | ✓ booking cancellations > refuses cancellation when the booking belongs to another student
Proof: run makeups | ✓ booking cancellations > refuses cancellation when the booking is not a makeup
Proof: run student-writes | ✓ student makeup > refuses foreign fixed inactive and started cancellations without changes

**C79** - Dois cancelamentos simultâneos da mesma reserva aplicam no máximo um efeito (ALU-79, AC 10)
Proof: run student-writes | ✓ student makeup > accepts only one of two concurrent student cancellations
Proof: run makeups | ✓ student makeup rules > applies at most one effect to two concurrent makeup cancellations

**C80** - A área do aluno não oferece cancelamento para reservas `FIXED`, `EXPERIMENTAL` ou `SINGLE` (ALU-80, AC 11)
Proof: run ui | ✓ student home page > offers cancel only for makeup bookings

**C81** - Meu calendário lista só aulas do aluno, próximas em ordem cronológica e histórico do mais recente ao mais antigo, com data, hora, modalidade, tipo e status (ALU-81, AC 1)
Proof: run student-domain | ✓ student calendar domain > orders upcoming ascending and history descending with labels
Proof: run student-reads | ✓ student calendar > lists only the student's classes with labels and chronological order
Proof: run ui | ✓ student calendar page > renders upcoming and history with date, time, modality, type and status

**C82** - Aviso, reserva ou cancelamento de reposição aparece no calendário na próxima renderização, incluindo `CANCELADA` e `FALTA` (ALU-82, AC 2)
Proof: run student-reads | ✓ student calendar > reflects notice booking and cancellation statuses on next render

**C83** - Aula passada sem aviso nem cancelamento aparece no histórico como presença (ALU-83, AC 3)
Proof: run student-domain | ✓ student calendar domain > resolves cancelled, absent, presence and scheduled statuses
Proof: run student-reads | ✓ student calendar > shows past classes without absence or cancellation as presence

**C84** - Aula cancelada pelo estúdio aparece no calendário como cancelada (ALU-84, AC 4)
Proof: run student-reads | ✓ student calendar > shows studio-cancelled classes as cancelled

**C85** - Histórico mostra no máximo as 20 aulas passadas mais recentes (ALU-85, AC 5)
Proof: run student-domain | ✓ student calendar domain > caps history at the 20 most recent past classes
Proof: run student-reads | ✓ student calendar > returns at most 20 past classes newest first

**C86** - Aluno sem aulas vê estado vazio claro em Meu calendário (ALU-86, AC 6)
Proof: run student-reads | ✓ student calendar > returns empty lists when the student has no classes
Proof: run ui | ✓ student calendar page > shows the empty calendar state

**C87** - Meus créditos lista só créditos do aluno com status efetivo e rótulo português Disponível, Reservado, Utilizado, Vencido ou Cancelado (ALU-87, AC 1)
Proof: run student-reads | ✓ student credits > lists only own credits with effective status
Proof: run ui | ✓ student credits page > renders the five effective status labels

**C88** - Crédito `RESERVADO` de reposição cuja aula já terminou aparece como Utilizado (ALU-88, AC 2)
Proof: run student-reads | ✓ student credits > shows a reserved credit whose makeup ended as Utilizado

**C89** - Crédito que passou do vencimento aparece como Vencido na próxima renderização e não conta como disponível (ALU-89, AC 3)
Proof: run student-reads | ✓ student credits > marks an expired credit as Vencido and excludes it from available

**C90** - Com créditos disponíveis, a tela mostra quantos há e qual vence primeiro (ALU-90, AC 4)
Proof: run student-reads | ✓ student credits > shows available credit count and earliest expiry
Proof: run ui | ✓ student credits page > shows available count and earliest expiry

**C91** - Crédito usado em reposição mostra data e hora da aula onde foi usado (ALU-91, AC 5)
Proof: run credits | ✓ credit usage > returns the used occurrence date time and modality for a used credit
Proof: run ui | ✓ student credits page > shows the used class date and time

**C92** - Meus créditos mostra origem, data de geração, vencimento e histórico de transações com datas (ALU-92, AC 6)
Proof: run credits | ✓ credit usage > returns source generation expiry and transaction history
Proof: run ui | ✓ student credits page > renders source, generation date, expiry date and transaction history

**C93** - Aluno sem créditos vê estado vazio claro (ALU-93, AC 7)
Proof: run ui | ✓ student credits page > shows the credits empty state

**C94** - Aviso com crédito, devolução de reposição ou cancelamento pelo estúdio mostra saldo e crédito atualizados na próxima renderização (ALU-94, AC 8)
Proof: run student-reads | ✓ student credits > refreshes credits after a credited notice, a makeup return and a studio cancellation

**C95** - Meu perfil mostra só dados do próprio aluno: nome, telefone, e-mail, nascimento, plano, matrícula e aulas fixas ativas (ALU-95, AC 1)
Proof: run ui | ✓ student profile page > renders only the student's own name, phone, email, birth date, plan, enrollment date and fixed classes

**C96** - Meu perfil não oferece controles de edição nem ações que alterem os dados do aluno (ALU-96, AC 2)
Proof: run ui | ✓ student profile page > has no editing controls or data-changing actions

**C97** - Sem nascimento, plano ou aula fixa ativa, Meu perfil mostra "não informado" ou o estado vazio correspondente sem erro (ALU-97, AC 3)
Proof: run ui | ✓ student profile page > shows nao informado or the matching empty state for missing data

---

## Handoff

The feature's live state, written as it happens - a compaction gives no warning.

**Settled mid-build:** none
**Dispatched:** Batch 1 (Phases 1-2, T1-T12) at HEAD c77e745 - returned complete (T1 5f24bf0 ... T12 c45e588). Batch 2 (Phase 3, T13-T21) at HEAD c45e588 - returned complete (T13 9144ada ... T21 c6cccfc). Batch 3 (Phases 4-5, T22-T34) at HEAD c6cccfc - returned complete (T22 574875a ... T34 153f3ce). Batch 4 (Phase 6, T35-T43) at HEAD 153f3ce - executed inline complete (T35 9442ea2 ... T41 92b235d, T42 cf9c30e, T43 walk below)
**Walked:** 2026-12-23 - `node .specs/features/area-aluno/walk.mjs` -> 29/29 checks PASS; capturas `captures/guide-home-aluno.running.png` e `captures/guide-home-aviso.running.png`; sem pageerror e sem resposta 4xx/5xx inesperada
**Closed:** 2026-12-23 - Feature EXECUTADA e FECHADA: Verifier independente PASS com 97/97 checks `Holds: yes` e 5 findings fechados em `e72e804`; screens independente Round 2 com ambas as capturas `matches` (blob decorativo corrigido em `9a83131`); `check_proofs.py area-aluno` 161 pass / 0 fail no HEAD `53d02bb`; `validate_verification.py area-aluno` 0 erros / 0 avisos. Commits de fechamento e artefatos versionados no `main` (`e72e804`, `9a83131`, `a3e57d6`, `53d02bb`, `7334abe`); snapshot em `.specs/STATE.md`.

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6

Phase 1: T1 → T2 → T3 → T4 → T5 → T6
Phase 2: T7 → T8 → T9 → T10 → T11 → T12
Phase 3: T13 → T14 → T15 → T16 → T17 → T18 → T19 → T20 → T21
Phase 4: T22 → T23 → T24 → T25 → T26 → T27 → T28
Phase 5: T29 → T30 → T31 → T32 → T33 → T34
Phase 6: T35 → T36 → T37 → T38 → T39 → T40 → T41 → T42 → T43
```

Execução estritamente sequencial dentro de cada batch. O batch 1 cobre T1-T12; o batch 2 cobre T13-T21; o batch 3 cobre T22-T34; o batch 4 cobre T35-T43. Sub-agentes de batch somente serão usados se o usuário aceitar explicitamente.

---

## Task Granularity Check

| Task | Scope | Status |
| --- | --- | --- |
| T1 | Coluna de flag e migration | ✅ Coeso |
| T2 | Índice único e migration | ✅ Coeso |
| T3 | Funções puras de senha | ✅ Granular |
| T4 | Claim no token | ✅ Granular |
| T5 | Claim no cookie | ✅ Granular |
| T6 | Filtro de papel em credenciais | ✅ Granular |
| T7 | Action de login | ✅ Granular |
| T8 | Serviço de acesso do aluno | ✅ Coeso |
| T9 | Actions administrativas de acesso | ✅ Coeso |
| T10 | Sincronização de e-mail em `updateStudent` | ✅ Granular |
| T11 | Componente de acesso no detalhe | ✅ Granular |
| T12 | Integração do detalhe do aluno | ✅ Granular |
| T13 | Guarda e ator da sessão | ✅ Coeso |
| T14 | Serviço de troca de senha | ✅ Granular |
| T15 | Action de troca de senha | ✅ Granular |
| T16 | Formulário de nova senha | ✅ Granular |
| T17 | Página `/nova-senha` | ✅ Granular |
| T18 | Página `/login` | ✅ Granular |
| T19 | Shell e navegação | ✅ Coeso |
| T20 | Layout guardado | ✅ Granular |
| T21 | Loading | ✅ Granular |
| T22 | Apresentação pura | ✅ Coeso |
| T23 | Domínio de calendário | ✅ Coeso |
| T24 | Domínio de reposição | ✅ Coeso |
| T25 | Leitura de uso do crédito | ✅ Granular |
| T26 | Guardas no cancelamento existente | ✅ Granular |
| T27 | Regras de reposição e cancelamento do aluno | ✅ Coeso |
| T28 | Lock do aviso concorrente | ✅ Granular |
| T29 | Serviço de aviso | ✅ Coeso |
| T30 | Serviço de reposição do aluno | ✅ Coeso |
| T31 | Serviço de calendário | ✅ Coeso |
| T32 | Serviço de Home | ✅ Coeso |
| T33 | Serviço de créditos | ✅ Coeso |
| T34 | Actions do aluno | ✅ Coeso |
| T35 | Componente de aviso | ✅ Granular |
| T36 | Componente de cancelamento | ✅ Granular |
| T37 | Página Home | ✅ Coeso |
| T38 | Componente de agendamento | ✅ Coeso |
| T39 | Página de reposição | ✅ Granular |
| T40 | Página do calendário | ✅ Granular |
| T41 | Página de créditos | ✅ Granular |
| T42 | Página de perfil | ✅ Granular |
| T43 | Walk e capturas | ✅ Coeso |

## Diagram-Definition Cross-Check

| Task | Depends On (task body) | Diagram Shows | Status |
| ---- | ---------------------- | ------------- | ------ |
| T1 | None | no arrow | ✅ Match |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | T2 | T2 → T3 | ✅ Match |
| T4 | T3 | T3 → T4 | ✅ Match |
| T5 | T4 | T4 → T5 | ✅ Match |
| T6 | T5 | T5 → T6 | ✅ Match |
| T7 | T6 | cross-phase edge | ✅ Match |
| T8 | T7 | T7 → T8 | ✅ Match |
| T9 | T8 | T8 → T9 | ✅ Match |
| T10 | T9 | T9 → T10 | ✅ Match |
| T11 | T10 | T10 → T11 | ✅ Match |
| T12 | T11 | T11 → T12 | ✅ Match |
| T13 | T5, T7 | cross-phase edges | ✅ Match |
| T14 | T13 | T13 → T14 | ✅ Match |
| T15 | T14 | T14 → T15 | ✅ Match |
| T16 | T15 | T15 → T16 | ✅ Match |
| T17 | T16 | T16 → T17 | ✅ Match |
| T18 | T17 | T17 → T18 (T13/T7 já concluídas nas fases anteriores e nesta fase) | ✅ Match |
| T19 | T18 | T18 → T19 | ✅ Match |
| T20 | T19 | T19 → T20 | ✅ Match |
| T21 | T20 | T20 → T21 | ✅ Match |
| T22 | T21 | cross-phase edge | ✅ Match |
| T23 | T22 | T22 → T23 | ✅ Match |
| T24 | T23 | T23 → T24 | ✅ Match |
| T25 | T24 | T24 → T25 | ✅ Match |
| T26 | T25 | T25 → T26 | ✅ Match |
| T27 | T26 | T26 → T27 | ✅ Match |
| T28 | T27 | T27 → T28 | ✅ Match |
| T29 | T28 | cross-phase edge | ✅ Match |
| T30 | T29 | T29 → T30 | ✅ Match |
| T31 | T30 | T30 → T31 | ✅ Match |
| T32 | T31 | T31 → T32 | ✅ Match |
| T33 | T32 | T32 → T33 | ✅ Match |
| T34 | T33 | T33 → T34 | ✅ Match |
| T35 | T34 | cross-phase edge | ✅ Match |
| T36 | T35 | T35 → T36 | ✅ Match |
| T37 | T36 | T36 → T37 | ✅ Match |
| T38 | T37 | T37 → T38 | ✅ Match |
| T39 | T38 | T38 → T39 | ✅ Match |
| T40 | T39 | T39 → T40 | ✅ Match |
| T41 | T40 | T40 → T41 | ✅ Match |
| T42 | T41 | T41 → T42 | ✅ Match |
| T43 | T42 | T42 → T43 | ✅ Match |

## Test Co-location Validation

| Task | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| ---- | --------------------------- | --------------- | --------- | ------ |
| T1 | Schema/migration | integration | integration | ✅ OK |
| T2 | Schema/migration | integration | integration | ✅ OK |
| T3 | Domínio de autenticação | unit | unit | ✅ OK |
| T4 | Domínio de autenticação | unit | unit | ✅ OK |
| T5 | Serviço de sessão | integration | integration | ✅ OK |
| T6 | Serviço de credenciais | integration | integration | ✅ OK |
| T7 | Action de autenticação | integration | integration | ✅ OK |
| T8 | Serviço de acesso | integration | integration | ✅ OK |
| T9 | Actions administrativas | integration | integration | ✅ OK |
| T10 | Serviço de alunos | integration | integration | ✅ OK |
| T11 | Componente | unit | unit | ✅ OK |
| T12 | Página | unit | unit | ✅ OK |
| T13 | Guarda de sessão | integration | integration | ✅ OK |
| T14 | Serviço de senha | integration | integration | ✅ OK |
| T15 | Action de senha | integration | integration | ✅ OK |
| T16 | Componente | unit | unit | ✅ OK |
| T17 | Página | unit | unit | ✅ OK |
| T18 | Página | unit | unit | ✅ OK |
| T19 | Componente | unit | unit | ✅ OK |
| T20 | Layout | unit | unit | ✅ OK |
| T21 | Loading | unit | unit | ✅ OK |
| T22 | Domínio puro | unit | unit | ✅ OK |
| T23 | Domínio puro | unit | unit | ✅ OK |
| T24 | Domínio puro | unit | unit | ✅ OK |
| T25 | Serviço de créditos | integration | integration | ✅ OK |
| T26 | Serviço de reservas | integration | integration | ✅ OK |
| T27 | Serviço de reposição | integration | integration | ✅ OK |
| T28 | Serviço de aviso | integration | integration | ✅ OK |
| T29 | Serviço do aluno | integration | integration | ✅ OK |
| T30 | Serviço do aluno | integration | integration | ✅ OK |
| T31 | Serviço do aluno | integration | integration | ✅ OK |
| T32 | Serviço do aluno | integration | integration | ✅ OK |
| T33 | Serviço do aluno | integration | integration | ✅ OK |
| T34 | Actions do aluno | integration | integration | ✅ OK |
| T35 | Componente | unit | unit | ✅ OK |
| T36 | Componente | unit | unit | ✅ OK |
| T37 | Página | unit | unit | ✅ OK |
| T38 | Componente | unit | unit | ✅ OK |
| T39 | Página | unit | unit | ✅ OK |
| T40 | Página | unit | unit | ✅ OK |
| T41 | Página | unit | unit | ✅ OK |
| T42 | Página | unit | unit | ✅ OK |
| T43 | Walk e2e | e2e | e2e | ✅ OK |
