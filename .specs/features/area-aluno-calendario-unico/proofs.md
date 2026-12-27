# area-aluno-calendario-unico proofs

**HEAD**: 8f49c97
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe
**Result**: 49 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `browser captures/pagina-unica-desktop.running.png` | pass |
| C2 | `run walk / walk: every student route, view, panel action and 13 captures passed` | pass |
| C3 | `run ui / ✓ calendario unico do aluno > exibe dois destinos na casca do aluno` | pass |
| C4 | `run ui / ✓ calendario unico do aluno > mostra resumo compacto de creditos` | pass |
| C5 | `run ui / ✓ calendario unico do aluno > orienta quando nao ha creditos disponiveis` | pass |
| C6 | `run walk / walk: every student route, view, panel action and 13 captures passed` | pass |
| C7 | `run ui / ✓ calendario unico do aluno > redireciona /aluno/creditos para /aluno` | pass |
| C8 | `run ui / ✓ calendario unico do aluno > redireciona /aluno/repor para /aluno` | pass |
| C9 | `run ui / ✓ calendario unico do aluno > nao renderiza historico de creditos` | pass |
| C10 | `browser captures/calendario-erro-mobile.running.png` | pass |
| C11 | `run ui / ✓ calendario unico do aluno > mantem calendario quando resumo de creditos falha` | pass |
| C12 | `run walk / walk: every student route, view, panel action and 13 captures passed` | pass |
| C13 | `run ui / ✓ calendario unico do aluno > cards do dia abrem o painel pela ocorrencia` | pass |
| C14 | `browser captures/painel-aula-propria-mobile.running.png` | pass |
| C15 | `browser captures/painel-agendar-desktop.running.png` | pass |
| C16 | `run ui / ✓ calendario unico do aluno > painel mostra informativo sem participantes` | pass |
| C17 | `run ui / ✓ calendario unico do aluno > card selecionado ganha destaque e aria-current` | pass |
| C18 | `run ui / ✓ calendario unico do aluno > cards da semana viram links do painel` | pass |
| C19 | `run walk / walk: every student route, view, panel action and 13 captures passed` | pass |
| C20 | `browser captures/aula-nao-encontrada-mobile.running.png` | pass |
| C21 | `run walk / walk: every student route, view, panel action and 13 captures passed` | pass |
| C22 | `run walk / walk: every student route, view, panel action and 13 captures passed` | pass |
| C23 | `run ui / ✓ calendario unico do aluno > cards ficam brancos sem fundo laranja` | pass |
| C24 | `run domain / ✓ estados de status do aluno > deixa aula de outra pessoa sem chip` | pass |
| C25 | `run services / ✓ agenda unica do aluno > filtra sessoes canceladas de todas as vistas` | pass |
| C26 | `run ui / ✓ calendario unico do aluno > aula propria com aviso fica sem chip e painel mostra Aviso registrado` | pass |
| C27 | `run domain / ✓ estados de status do aluno > marca Agendada somente na aula propria ativa` | pass |
| C28 | `run domain / ✓ estados de status do aluno > marca Presenca na propria passada sem aviso` | pass |
| C29 | `run domain / ✓ estados de status do aluno > marca Bloqueada em sessao bloqueada` | pass |
| C30 | `run domain / ✓ rotulos por tipo de reserva > rotula fixa reposicao experimental avulsa wellhub e totalpass` | pass |
| C31 | `run services / ✓ agenda unica do aluno > reserva propria cancelada vira aula de estudio sem rotulo` | pass |
| C32 | `run ui / ✓ calendario unico do aluno > mantem indicadores de aula propria em semana e mes` | pass |
| C33 | `run walk / walk: every student route, view, panel action and 13 captures passed` | pass |
| C34 | `browser captures/painel-aviso-registrado-desktop.running.png` | pass |
| C35 | `run walk / walk: every student route, view, panel action and 13 captures passed` | pass |
| C36 | `browser captures/dialogo-agendar-mobile.running.png` | pass |
| C37 | `browser captures/painel-bloqueada-desktop.running.png` | pass |
| C38 | `run ui / ✓ calendario unico do aluno > experimental e avulsa proprias nao oferecem cancelamento` | pass |
| C39 | `run walk / walk: every student route, view, panel action and 13 captures passed` | pass |
| C40 | `run ui / ✓ calendario unico do aluno > cards nao tem controles de acao` | pass |
| C41 | `run services / ✓ student makeup > creates a MAKEUP booking and occupies the spot` | pass |
| C42 | `run walk / walk: every student route, view, panel action and 13 captures passed` | pass |
| C43 | `run ui / ✓ student area copy > uses per-type labels while preserving credit wording and internal routes` | pass |
| C44 | `run ui / ✓ student area brand > keeps shared additions additive and the admin public surface unchanged` | pass |
| C45 | `run ui / ✓ calendario unico do aluno > mantem nomes internos e rotas preservadas` | pass |
| C46 | `run ui / ✓ student area brand > keeps exact Yogue-se tokens Outfit pills chips and ducks` | pass |
| Build | `npm run build` | pass |
| Build | `npm run lint` | pass |
| Build | `npm test` | pass |

## Output

`Run walk` - exit 0

```
PASS captura calendario-semana-desktop.running.png - 567788 bytes
PASS captura calendario-mes-desktop.running.png - 73454 bytes
PASS ocorrencia invalida
PASS captura aula-nao-encontrada-mobile.running.png - 98893 bytes
PASS falha calendario com resumo
PASS captura calendario-erro-mobile.running.png - 41411 bytes
PASS captura calendario-dia-mobile.running.png - 81855 bytes
PASS perfil acessivel
PASS captura perfil-mobile.running.png - 45846 bytes
PASS dados de outra aluna nao vazam
PASS login de conta inexistente falha
PASS 13 capturas
walk: every student route, view, panel action and 13 captures passed
(node:21328) [DEP0190] DeprecationWarning: Passing args to a child process with shell option true can lead to security vulnerabilities, as the arguments are not escaped, only concatenated.
(Use `node --trace-deprecation ...` to show where the warning was created)
```

`Run ui` - exit 0

```
 ✓ src/app/__tests__/booking-form.test.ts > BookingForm > offers the Avulsa type and the required channel select 19ms
 ✓ src/app/__tests__/aula-avulsa-students.test.ts > StudentStatusButton > hides the status action for an AVULSO 8ms
 ✓ src/app/__tests__/aula-avulsa-students.test.ts > StudentForms > offers Avulsa and renders only its simplified registration fields 11ms

 Test Files  27 passed (27)
      Tests  155 passed (155)
   Start at  05:10:49
   Duration  13.72s (import 75%, tests 17%, transform 6%, worker 2%)

    Isolate  27 workers spawned · ~1.03s startup each (spawn + environment, per file)
             at least ~2.94s faster with isolate: false — reuses workers across files instead of one per file

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run domain` - exit 0

```
 ✓ src/modules/student-area/domain/__tests__/calendar.test.ts > estados de status do aluno > marca Presenca na propria passada sem aviso 4ms
 ✓ src/modules/student-area/domain/__tests__/calendar.test.ts > estados de status do aluno > marca Bloqueada em sessao bloqueada 1ms
 ✓ src/modules/student-area/domain/__tests__/calendar.test.ts > estados de status do aluno > deixa aula propria com aviso ou reserva cancelada sem chip 0ms
 ✓ src/modules/student-area/domain/__tests__/calendar.test.ts > estados de status do aluno > nunca devolve Cancelada como chip do aluno 4ms
 ✓ src/modules/student-area/domain/__tests__/calendar.test.ts > selecao de ocorrencia na url > builds /aluno links with view, date and optional occurrence 0ms
 ✓ src/modules/student-area/domain/__tests__/calendar.test.ts > selecao de ocorrencia na url > resolves valid, absent and invalid selections without throwing 1ms

 Test Files  3 passed (3)
      Tests  30 passed (30)
   Start at  05:11:08
   Duration  534ms (import 53%, transform 21%, tests 17%, worker 9%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run services` - exit 0

```
 ✓ src/modules/student-area/services/__tests__/makeups.int.test.ts > student makeup > returns the credit at exactly 24 hours 335ms
 ✓ src/modules/student-area/services/__tests__/makeups.int.test.ts > student makeup > refuses foreign fixed inactive and started cancellations without changes 1080ms
 ✓ src/modules/student-area/services/__tests__/makeups.int.test.ts > student makeup > accepts only one of two concurrent student cancellations 188ms
 ✓ src/modules/student-area/services/__tests__/makeups.int.test.ts > student makeup > confirms only one of two concurrent student bookings with the same credit 244ms

 Test Files  5 passed (5)
      Tests  56 passed (56)
   Start at  05:11:13
   Duration  80.45s (tests 89%, import 10%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
(node:21508) DeprecationWarning: Calling client.query() when the client is already executing a query is deprecated and will be removed in pg@9.0. Use async/await or an external async flow control mechanism instead.
(Use `node --trace-deprecation ...` to show where the warning was created)
```
