# admin-calendario proofs

**HEAD**: f1ba686
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe
**Result**: 38 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `walk - /grade logada abre a semana de hoje com as sete colunas Seg..Dom e as datas de segunda a domingo` | pass (Walked) |
| C1 | `walk - a ocorrencia concreta de terca de D+14 traz horario, modalidade, fixos, reposicoes, experimentais e vag` | pass (Walked) |
| C2 | `walk - as tres abas mostram so as ocorrencias do dia, da semana e do mes da data escolhida, com lista nao vazi` | pass (Walked) |
| C2 | `walk - a grade mensal tem os sete cabecalhos Seg..Dom e cada celula cai no dia da semana da sua coluna` | pass (Walked) |
| C3 | `walk - com cada aba ativa, a seta muda ?data em +/-1 dia / +/-7 dias (segunda seguinte/anterior) / +/-1 mes, e` | pass (Walked) |
| C4 | `walk - escolher a data de D+14 no seletor renderiza a ocorrência da turma daquela semana` | pass (Walked) |
| C5 | `run occ / ✓ occurrences > derives every count from the single composition source` | pass |
| C6 | `run occ / ✓ occurrences > omits a past occurrence that was never materialized` | pass |
| C6 | `walk - a data passada sem sessao materializada some das tres vistas: dia sem ocorrencia, coluna vazia na seman` | pass (Walked) |
| C7 | `walk - feriado cadastrado em /feriados para uma quarta aparece com selo de bloqueio nas vistas diaria, semanal` | pass (Walked) |
| C7 | `walk - recesso cadastrado em /feriados (02/12) aparece com selo de bloqueio nas vistas diaria, semanal e mensa` | pass (Walked) |
| C8 | `walk - a ocorrencia de terca de D+14 cancelada pela tela aparece com selo de cancelada nas vistas diaria, sema` | pass (Walked) |
| C8 | `run occ / occurrences > keeps a cancelled occurrence readable after its class slot is deactivated` | pass |
| C9 | `walk - em 1280px as tres vistas ficam sem overflow horizontal (ate 1px), com os patinhos mini por slot e as bo` | pass (Walked) |
| C9 | `browser captures/admin-calendario-semana.running.png` | pass |
| C10 | `run participants / ✓ participants > lists every participant with its link type and keeps the notices apart` | pass |
| C11 | `walk - clicar num participante fixo navega para /alunos/<id>` | pass (Walked) |
| C11 | `walk - a reposicao de uma aluna fora do fixo da turma aparece no grupo Reposicao e o link dela abre /alunos/<i` | pass (Walked) |
| C12 | `run credits / ✓ studio cancellation > cancels the occurrence and its active bookings` | pass |
| C12 | `run credits / ✓ studio cancellation > cancels the occurrence of today and its active bookings` | pass |
| C23 | `run credits / ✓ studio cancellation > grants one credit per affected fixed student` | pass |
| C24 | `run credits / ✓ studio cancellation > returns the makeup credit to DISPONIVEL` | pass |
| C13 | `run credits / ✓ studio cancellation > grants no duplicate credit when the cancellation repeats` | pass |
| C14 | `run credits / ✓ studio cancellation > refuses the cancellation of a blocked occurrence by feriado (FER-09)` | pass |
| C14 | `run credits / ✓ studio cancellation > refuses the cancellation of a blocked occurrence by recesso (FER-09)` | pass |
| C15 | `run credits / ✓ studio cancellation > refuses the cancellation of a past occurrence (AD-045)` | pass |
| C16 | `walk - cancelar uma ocorrencia futura mostra os quatro contadores no formulario` | pass (Walked) |
| C16 | `walk - os quatro numeros da mensagem batem com o banco: sessao CANCELADA, reservas CANCELADA/ESTUDIO, transaco` | pass (Walked) |
| C17 | `run bookings / ✓ bookings > refuses a booking on a cancelled occurrence` | pass |
| C18 | `run class-blocks / ✓ blocks > blocks a class slot on the date without granting studio credits (CAL-18)` | pass |
| C19 | `run class-blocks / ✓ blocks > unblocks the class slot without restoring cancelled bookings (CAL-19)` | pass |
| C19 | `run class-blocks / ✓ blocks > unblocks the class slot of today without restoring cancelled bookings (CAL-19)` | pass |
| C20 | `run class-blocks / ✓ blocks > refuses studio cancellation while the class slot is blocked (CAL-20)` | pass |
| C21 | `run class-blocks / ✓ blocks > keeps the occurrence blocked while any block covers the date (CAL-21)` | pass |
| C21 | `run class-blocks / ✓ blocks > keeps the occurrence blocked while a closure covers the date (CAL-21)` | pass |
| C22 | `walk - partindo de uma data distante, "Hoje" nas tres abas volta ?data para hoje e desenha a janela corrente d` | pass (Walked) |
| Build | `npm run build` | pass |
| Build | `npm run lint` | pass |

## Output

`Run occ` - exit 0

```
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > derives every count from the single composition source 423ms
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > omits a past occurrence that was never materialized 143ms
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > shows past occurrences that exist with their real status 172ms
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > keeps a cancelled occurrence readable after its class slot is deactivated 140ms
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > returns a class-date-blocked occurrence as blocked 172ms
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > includes participants and absence notices in each occurrence 321ms

 Test Files  1 passed (1)
      Tests  7 passed (7)
   Start at  22:41:55
   Duration  16.91s (tests 79%, import 20%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run participants` - exit 0

```

 ✓ src/modules/bookings/services/__tests__/participants.test.ts > participants > lists a fixed student whose enrollment covers the occurrence date 6ms
 ✓ src/modules/bookings/services/__tests__/participants.test.ts > participants > keeps a notified fixed student out of the participant list and records the notice 1ms
 ✓ src/modules/bookings/services/__tests__/participants.test.ts > participants > classifies active bookings as makeup, experimental or fixed 1ms
 ✓ src/modules/bookings/services/__tests__/participants.test.ts > participants > lists an approved experimental as an experimental participant 0ms
 ✓ src/modules/bookings/services/__tests__/participants.test.ts > participants > lists every participant with its link type and keeps the notices apart 2ms

 Test Files  1 passed (1)
      Tests  5 passed (5)
   Start at  22:42:17
   Duration  467ms (import 40%, transform 28%, tests 16%, worker 15%, environment 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run credits` - exit 0

```
 ✓ src/modules/credits/services/__tests__/studio-cancellation.int.test.ts > studio cancellation > grants the studio credit to a student who already missed 311ms
 ✓ src/modules/credits/services/__tests__/studio-cancellation.int.test.ts > studio cancellation > grants no second credit to a student who already has one for the occurrence 404ms
 ✓ src/modules/credits/services/__tests__/studio-cancellation.int.test.ts > studio cancellation > refuses the cancellation of a blocked occurrence by feriado (FER-09) 271ms
 ✓ src/modules/credits/services/__tests__/studio-cancellation.int.test.ts > studio cancellation > refuses the cancellation of a blocked occurrence by recesso (FER-09) 260ms
 ✓ src/modules/credits/services/__tests__/studio-cancellation.int.test.ts > studio cancellation > refuses the cancellation of a past occurrence (AD-045) 154ms
 ✓ src/modules/credits/services/__tests__/studio-cancellation.int.test.ts > studio cancellation > keeps schedule-edit cancellation working for future occurrences 285ms

 Test Files  1 passed (1)
      Tests  11 passed (11)
   Start at  22:42:21
   Duration  19.17s (tests 79%, import 20%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run bookings` - exit 0

```
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > rejects a booking in an occurrence blocked by holiday or closure 183ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > refuses a booking on an occurrence of an inactive class 172ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > refuses a booking on a date outside the class weekday 118ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > reserves the credit and links it to the booking 297ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > requires a valid credit for a makeup booking 265ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > records audit data 147ms

 Test Files  1 passed (1)
      Tests  15 passed (15)
   Start at  22:42:45
   Duration  18.06s (tests 80%, import 19%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run class-blocks` - exit 0

```
 ✓ src/modules/classes/services/__tests__/blocks.int.test.ts > blocks > refuses studio cancellation while the class slot is blocked (CAL-20) 152ms
 ✓ src/modules/classes/services/__tests__/blocks.int.test.ts > blocks > keeps the occurrence blocked while any block covers the date (CAL-21) 161ms
 ✓ src/modules/classes/services/__tests__/blocks.int.test.ts > blocks > keeps the occurrence blocked while a closure covers the date (CAL-21) 293ms
 ✓ src/modules/classes/services/__tests__/blocks.int.test.ts > blocks > records a past class block without changing past occurrences 203ms
 ✓ src/modules/classes/services/__tests__/blocks.int.test.ts > blocks > validates the class slot and refuses a duplicate block 151ms
 ✓ src/modules/classes/services/__tests__/blocks.int.test.ts > blocks > lists class blocks in the requested date range 120ms

 Test Files  1 passed (1)
      Tests  24 passed (24)
   Start at  22:43:08
   Duration  17.80s (tests 80%, import 19%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```
