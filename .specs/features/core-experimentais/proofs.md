# core-experimentais proofs

**HEAD**: 6280fa2
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe
**Result**: 66 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `walk - home do site leva ao formulário de experimental` | pass (Walked) |
| C2 | `walk - formulário mostra campos, R$ 45,00 e a declaração exata` | pass (Walked) |
| C3 | `walk - declaração exata do PRD visível e obrigatória` | pass (Walked) |
| C4 | `walk - formulário filtra por modalidade e mostra data, horário e vagas` | pass (Walked) |
| C5 | `walk - formulário sem vaga mostra estado vazio e não envia` | pass (Walked) |
| C6 | `run exp-requests / ✓ cria solicitacao pendente sem ocupar vaga` | pass |
| C7 | `run exp-unit / ✓ recusa nome vazio, telefone invalido e declaracao nao aceita` | pass |
| C8 | `run exp-requests / ✓ bloqueia telefone com experimental anterior mesmo com mascara diferente` | pass |
| C9 | `run exp-requests / ✓ registra a tentativa bloqueada como duplicada` | pass |
| C10 | `run exp-unit / ✓ mascara e codigo do pais nao mudam a identidade do telefone` | pass |
| C11 | `run exp-requests / ✓ cria solicitacao pendente sem ocupar vaga` | pass |
| C12 | `walk - envio válido mostra confirmação de aprovação e WhatsApp` | pass (Walked) |
| C13 | `run exp-occurrences / ✓ opcao publica nao carrega nome nem telefone de ninguem` | pass |
| C14 | `run exp-requests / ✓ duas submissoes concorrentes geram uma solicitacao e uma duplicada` | pass |
| C15 | `run exp-requests / ✓ nao cria solicitacao sem vaga ou em ocorrencia bloqueada` | pass |
| C16 | `run exp-schema / ✓ experimental guarda a declaracao e o instante da solicitacao` | pass |
| C17 | `walk - /experimentais lista as solicitações com status e pagamento` | pass (Walked) |
| C18 | `run exp-reads / ✓ busca por telefone devolve todas as tentativas` | pass |
| C19 | `run exp-reads / ✓ detalhe mostra os dados e a aluna convertida` | pass |
| C20 | `run exp-approval / ✓ aprova com vaga e ocupa a ocorrencia` | pass |
| C21 | `run exp-approval / ✓ recusa aprovacao sem vaga, bloqueada ou cancelada e mantem pendente` | pass |
| C22 | `run exp-approval / ✓ duas aprovacoes concorrentes na ultima vaga confirmam uma` | pass |
| C23 | `run exp-requests / ✓ recusada libera o telefone para nova solicitacao` | pass |
| C24 | `run exp-approval / ✓ troca de data de pendente mantem pendente e de aprovada troca a vaga` | pass |
| C25 | `run exp-approval / ✓ registra pagamento nos quatro status` | pass |
| C26 | `run exp-approval / ✓ registra contato via WhatsApp` | pass |
| C27 | `run exp-unit / ✓ declaracao e preco sao os textos fixos do PRD` | pass |
| C27 | `walk - detalhe da experimental mostra a linha "Aula experimental: R$ 45,00"` | pass (Walked) |
| C28 | `run exp-actions / ✓ toda action admin exige sessao de ADMIN` | pass |
| C29 | `walk - action mostra sucesso ou erro sem perder a lista` | pass (Walked) |
| C30 | `walk - /experimentais sem solicitações mostra estado vazio` | pass (Walked) |
| C31 | `walk - recusar, cancelar sem direito, falta e converter pedem confirmação` | pass (Walked) |
| C32 | `run exp-unit / ✓ termos de status e pagamento sao os do PRD` | pass |
| C33 | `run exp-unit / ✓ termos de status e pagamento sao os do PRD` | pass |
| C34 | `run exp-cancellation / ✓ cancelamento com 24h exatas vira cancelada com direito` | pass |
| C35 | `run exp-cancellation / ✓ cancelamento com 23h59 vira cancelada sem direito` | pass |
| C36 | `run exp-cancellation / ✓ falta depois do inicio encerra o direito e libera a vaga` | pass |
| C37 | `run exp-cancellation / ✓ cancelamento depois do inicio e recusado` | pass |
| C38 | `run exp-unit / ✓ status terminal recusa cancelar e reagendar` | pass |
| C39 | `run exp-reschedule / ✓ reagenda cancelada com direito com vaga e grava a ocorrencia anterior` | pass |
| C40 | `run exp-reschedule / ✓ reagendamento sem vaga recusa e mantem o direito` | pass |
| C41 | `run exp-composition / ✓ aprovada ocupa a vaga e pendente nao ocupa` | pass |
| C42 | `run exp-composition / ✓ cancelada com direito, falta e convertida liberam a vaga` | pass |
| C43 | `run exp-reads / ✓ grade lista a aprovada como participante experimental` | pass |
| C43 | `walk - grade lista a aprovada como participante experimental (Ana Aprovada (experimental))` | pass (Walked) |
| C44 | `run exp-occurrences / ✓ a aprovada reduz a vaga ofertada` | pass |
| C45 | `run exp-hooks / ✓ bloqueio, cancelamento e edicao de turma cancelam a experimental com direito` | pass |
| C45 | `run exp-hooks-studio / ✓ cancela a experimental da ocorrencia com direito` | pass |
| C46 | `run exp-hooks / ✓ desbloquear nao restaura a experimental cancelada` | pass |
| C47 | `run exp-reschedule / ✓ o direito so se exerce no mesmo registro` | pass |
| C48 | `run exp-requests / ✓ recusada libera o telefone para nova solicitacao` | pass |
| C49 | `walk - tentativa duplicada aparece como Tentativa duplicada e sem ações` | pass (Walked) |
| C50 | `run exp-conversion / ✓ cria aluna ativa com plano, horarios fixos e declaracao copiada` | pass |
| C51 | `run exp-unit / ✓ conversao exige email, nascimento, plano e ao menos um horario` | pass |
| C52 | `run exp-conversion / ✓ email duplicado ou invalido recusa e nao cria nada` | pass |
| C53 | `run exp-conversion / ✓ plano inexistente ou inativo e recusado` | pass |
| C54 | `run exp-conversion / ✓ um horario lotado recusa a conversao inteira` | pass |
| C55 | `run exp-conversion / ✓ um horario lotado recusa a conversao inteira` | pass |
| C56 | `run exp-conversion / ✓ conversao antes do fim ou status nao aprovado e recusada` | pass |
| C57 | `run exp-conversion / ✓ cria aluna ativa com plano, horarios fixos e declaracao copiada` | pass |
| C58 | `run exp-conversion / ✓ aluna convertida aparece na listagem e ocupa vaga` | pass |
| C59 | `run exp-conversion / ✓ segunda conversao e recusada` | pass |
| C60 | `run exp-reads / ✓ detalhe mostra os dados e a aluna convertida` | pass |
| C61 | `run exp-conversion / ✓ aluna convertida nao recebe login nesta versao` | pass |
| Build | `npm run build` | pass |
| Build | `npm run lint` | pass |

## Output

`Run exp-requests` - exit 0

```
 ✓ src/modules/experimentals/services/__tests__/requests.int.test.ts > experimental requests > recusa campo obrigatorio e ocorrencia invalida 66ms
 ✓ src/modules/experimentals/services/__tests__/requests.int.test.ts > experimental requests > bloqueia telefone com experimental anterior mesmo com mascara diferente 183ms
 ✓ src/modules/experimentals/services/__tests__/requests.int.test.ts > experimental requests > registra a tentativa bloqueada como duplicada 93ms
 ✓ src/modules/experimentals/services/__tests__/requests.int.test.ts > experimental requests > recusada libera o telefone para nova solicitacao 121ms
 ✓ src/modules/experimentals/services/__tests__/requests.int.test.ts > experimental requests > duas submissoes concorrentes geram uma solicitacao e uma duplicada 94ms
 ✓ src/modules/experimentals/services/__tests__/requests.int.test.ts > experimental requests > nao cria solicitacao sem vaga ou em ocorrencia bloqueada 209ms

 Test Files  1 passed (1)
      Tests  7 passed (7)
   Start at  23:12:59
   Duration  10.91s (tests 76%, import 22%, transform 2%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run exp-unit` - exit 0

```
 ✓ src/modules/experimentals/domain/__tests__/validators.test.ts > experimental validators > aceita nome, telefone e declaracao marcada 2ms
 ✓ src/modules/experimentals/domain/__tests__/validators.test.ts > experimental validators > recusa nome vazio, telefone invalido e declaracao nao aceita 1ms
 ✓ src/modules/experimentals/domain/__tests__/validators.test.ts > experimental validators > declaracao e preco sao os textos fixos do PRD 0ms
 ✓ src/modules/experimentals/domain/__tests__/validators.test.ts > experimental validators > conversao exige email, nascimento, plano e ao menos um horario 1ms
 ✓ src/modules/experimentals/domain/__tests__/validators.test.ts > experimental validators > termos de status e pagamento sao os do PRD 0ms
 ✓ src/modules/experimentals/domain/__tests__/validators.test.ts > experimental validators > email invalido na conversao e recusado pelo validador de aluna 0ms

 Test Files  4 passed (4)
      Tests  22 passed (22)
   Start at  23:13:14
   Duration  824ms (import 80%, transform 12%, worker 4%, tests 4%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run exp-occurrences` - exit 0

```

 ✓ src/modules/experimentals/services/__tests__/occurrences.int.test.ts > experimental occurrences > lista apenas ocorrencias futuras ativas com vaga 458ms
 ✓ src/modules/experimentals/services/__tests__/occurrences.int.test.ts > experimental occurrences > omite ocorrencia bloqueada e cancelada 354ms
 ✓ src/modules/experimentals/services/__tests__/occurrences.int.test.ts > experimental occurrences > a aprovada reduz a vaga ofertada 273ms
 ✓ src/modules/experimentals/services/__tests__/occurrences.int.test.ts > experimental occurrences > devolve lista vazia quando nenhuma ocorrencia tem vaga 267ms
 ✓ src/modules/experimentals/services/__tests__/occurrences.int.test.ts > experimental occurrences > opcao publica nao carrega nome nem telefone de ninguem 270ms

 Test Files  1 passed (1)
      Tests  5 passed (5)
   Start at  23:13:17
   Duration  13.03s (tests 75%, import 23%, transform 2%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run exp-schema` - exit 0

```
RUN  v5.1.0 C:/Users/leona/projects/plataforma-yoguese

 ✓ src/db/__tests__/experimentals-schema.int.test.ts > experimentals schema > experimental guarda a declaracao e o instante da solicitacao 148ms
 ✓ src/db/__tests__/experimentals-schema.int.test.ts > experimentals schema > indice parcial aceita uma canonica e varias duplicadas 194ms
 ✓ src/db/__tests__/experimentals-schema.int.test.ts > experimentals schema > student guarda a declaracao de saude copiada 90ms

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  23:13:32
   Duration  10.39s (tests 72%, import 27%, transform 2%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run exp-reads` - exit 0

```

 ✓ src/modules/experimentals/services/__tests__/reads.int.test.ts > experimental reads > lista solicitacoes com dados da ocorrencia 207ms
 ✓ src/modules/experimentals/services/__tests__/reads.int.test.ts > experimental reads > busca por telefone devolve todas as tentativas 120ms
 ✓ src/modules/experimentals/services/__tests__/reads.int.test.ts > experimental reads > detalhe mostra os dados e a aluna convertida 139ms
 ✓ src/modules/experimentals/services/__tests__/reads.int.test.ts > experimental reads > tentativa duplicada aparece somente leitura 202ms
 ✓ src/modules/experimentals/services/__tests__/reads.int.test.ts > experimental reads > grade lista a aprovada como participante experimental 194ms

 Test Files  1 passed (1)
      Tests  5 passed (5)
   Start at  23:13:45
   Duration  11.30s (tests 76%, import 22%, transform 2%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run exp-approval` - exit 0

```
 ✓ src/modules/experimentals/services/__tests__/approval.int.test.ts > experimental approval > duas aprovacoes concorrentes na ultima vaga confirmam uma 197ms
 ✓ src/modules/experimentals/services/__tests__/approval.int.test.ts > experimental approval > recusa libera o telefone e mantem o registro 120ms
 ✓ src/modules/experimentals/services/__tests__/approval.int.test.ts > experimental approval > troca de data de pendente mantem pendente e de aprovada troca a vaga 287ms
 ✓ src/modules/experimentals/services/__tests__/approval.int.test.ts > experimental approval > troca sem vaga recusa e mantem a ocorrencia anterior 179ms
 ✓ src/modules/experimentals/services/__tests__/approval.int.test.ts > experimental approval > registra pagamento nos quatro status 177ms
 ✓ src/modules/experimentals/services/__tests__/approval.int.test.ts > experimental approval > registra contato via WhatsApp 141ms

 Test Files  1 passed (1)
      Tests  8 passed (8)
   Start at  23:13:59
   Duration  11.26s (tests 71%, import 27%, transform 2%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run exp-actions` - exit 0

```
RUN  v5.1.0 C:/Users/leona/projects/plataforma-yoguese

 ✓ src/modules/experimentals/__tests__/actions.int.test.ts > experimental actions > action publica cria solicitacao sem sessao 245ms
 ✓ src/modules/experimentals/__tests__/actions.int.test.ts > experimental actions > action devolve o erro do servico para a tela 209ms
 ✓ src/modules/experimentals/__tests__/actions.int.test.ts > experimental actions > toda action admin exige sessao de ADMIN 52ms

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  23:14:14
   Duration  9.91s (tests 67%, import 30%, transform 3%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run exp-cancellation` - exit 0

```
 ✓ src/modules/experimentals/services/__tests__/cancellation.int.test.ts > experimental cancellation > cancelamento com 23h59 vira cancelada sem direito 154ms
 ✓ src/modules/experimentals/services/__tests__/cancellation.int.test.ts > experimental cancellation > cancelamento depois do inicio e recusado 141ms
 ✓ src/modules/experimentals/services/__tests__/cancellation.int.test.ts > experimental cancellation > falta depois do inicio encerra o direito e libera a vaga 155ms
 ✓ src/modules/experimentals/services/__tests__/cancellation.int.test.ts > experimental cancellation > falta antes do inicio e recusada 129ms
 ✓ src/modules/experimentals/services/__tests__/cancellation.int.test.ts > experimental cancellation > status terminal recusa cancelamento 179ms
 ✓ src/modules/experimentals/services/__tests__/cancellation.int.test.ts > experimental cancellation > nova solicitacao apos cancelamento com direito e bloqueada 164ms

 Test Files  1 passed (1)
      Tests  7 passed (7)
   Start at  23:14:27
   Duration  10.23s (tests 79%, import 19%, transform 2%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run exp-reschedule` - exit 0

```
RUN  v5.1.0 C:/Users/leona/projects/plataforma-yoguese

 ✓ src/modules/experimentals/services/__tests__/reschedule.int.test.ts > experimental reschedule > reagenda cancelada com direito com vaga e grava a ocorrencia anterior 137ms
 ✓ src/modules/experimentals/services/__tests__/reschedule.int.test.ts > experimental reschedule > reagendamento sem vaga recusa e mantem o direito 112ms
 ✓ src/modules/experimentals/services/__tests__/reschedule.int.test.ts > experimental reschedule > reagendar status terminal e recusado 215ms
 ✓ src/modules/experimentals/services/__tests__/reschedule.int.test.ts > experimental reschedule > o direito so se exerce no mesmo registro 298ms

 Test Files  1 passed (1)
      Tests  4 passed (4)
   Start at  23:14:41
   Duration  10.66s (tests 71%, import 27%, transform 2%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run exp-composition` - exit 0

```
RUN  v5.1.0 C:/Users/leona/projects/plataforma-yoguese

 ✓ src/modules/bookings/services/__tests__/composition-experimentals.int.test.ts > composition with experimentals > aprovada ocupa a vaga e pendente nao ocupa 225ms
 ✓ src/modules/bookings/services/__tests__/composition-experimentals.int.test.ts > composition with experimentals > cancelada com direito, falta e convertida liberam a vaga 207ms

 Test Files  1 passed (1)
      Tests  2 passed (2)
   Start at  23:14:55
   Duration  11.08s (tests 74%, import 25%, transform 2%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run exp-hooks` - exit 0

```
RUN  v5.1.0 C:/Users/leona/projects/plataforma-yoguese

 ✓ src/modules/classes/services/__tests__/blocks-experimentais.int.test.ts > experimental block hooks > bloqueio, cancelamento e edicao de turma cancelam a experimental com direito 337ms
 ✓ src/modules/classes/services/__tests__/blocks-experimentais.int.test.ts > experimental block hooks > desbloquear nao restaura a experimental cancelada 178ms

 Test Files  1 passed (1)
      Tests  2 passed (2)
   Start at  23:15:09
   Duration  10.14s (tests 79%, import 19%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run exp-hooks-studio` - exit 0

```
RUN  v5.1.0 C:/Users/leona/projects/plataforma-yoguese

 ✓ src/modules/credits/services/__tests__/studio-cancellation-experimentals.int.test.ts > studio cancellation with experimentals > cancela a experimental da ocorrencia com direito 202ms
 ✓ src/modules/credits/services/__tests__/studio-cancellation-experimentals.int.test.ts > studio cancellation with experimentals > nao mexe nas reservas e creditos da ocorrencia 355ms

 Test Files  1 passed (1)
      Tests  2 passed (2)
   Start at  23:15:22
   Duration  10.47s (tests 68%, import 30%, transform 2%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run exp-conversion` - exit 0

```
 ✓ src/modules/experimentals/services/__tests__/conversion.int.test.ts > experimental conversion > plano inexistente ou inativo e recusado 162ms
 ✓ src/modules/experimentals/services/__tests__/conversion.int.test.ts > experimental conversion > um horario lotado recusa a conversao inteira 298ms
 ✓ src/modules/experimentals/services/__tests__/conversion.int.test.ts > experimental conversion > conversao antes do fim ou status nao aprovado e recusada 181ms
 ✓ src/modules/experimentals/services/__tests__/conversion.int.test.ts > experimental conversion > segunda conversao e recusada 189ms
 ✓ src/modules/experimentals/services/__tests__/conversion.int.test.ts > experimental conversion > historico da experimental continua com a aluna convertida 187ms
 ✓ src/modules/experimentals/services/__tests__/conversion.int.test.ts > experimental conversion > aluna convertida nao recebe login nesta versao 178ms

 Test Files  1 passed (1)
      Tests  9 passed (9)
   Start at  23:15:36
   Duration  11.51s (tests 83%, import 16%, transform 2%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```
