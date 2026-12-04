# admin-turmas proofs

**HEAD**: 77af5c5
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe
**Result**: 25 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `walk - nav "Turmas" alcança /turmas logada; deslogada a rota redireciona ao login` | pass (Walked) |
| C2 | `walk - /turmas mostra a turma inativa e a ativa com status e dados completos` | pass (Walked) |
| C3 | `run turmas / ✓ classes > creates, edits and deactivates a class type` | pass |
| C4 | `run turmas / ✓ classes > refuses a blank modality name on the server` | pass |
| C5 | `run turmas / ✓ classes > creates, edits and deactivates a class type` | pass |
| C6 | `walk - o select de modalidade da nova turma não lista a modalidade inativa` | pass (Walked) |
| C7 | `run turmas / ✓ classes > refuses a slot under an inactive class type` | pass |
| C8 | `run turmas / ✓ classes > creates an active slot with the submitted data` | pass |
| C9 | `run turmas / ✓ classes > default capacity is eight` | pass |
| C10 | `run turmas / ✓ classes > rejects an invalid slot on the server` | pass |
| C11 | `run turmas / ✓ classes > refuses a slot whose class type does not exist with a field error` | pass |
| C12 | `walk - turma de quinta criada pela tela aparece na /grade da próxima quinta` | pass (Walked) |
| C13 | `run turmas / ✓ classes > editing the class data persists the change and the future occurrences reflect it` | pass |
| C14 | `run turmas / ✓ classes > rejects a capacity below the occupancy of a future occurrence` | pass |
| C15 | `run sessions / ✓ sessions > grants one credit per fixed student per cancelled future occurrence on a schedule ` | pass |
| C16 | `walk - o feedback da edição mostra as contagens de ocorrências canceladas e créditos` | pass (Walked) |
| C17 | `run turmas / ✓ classes > deactivating keeps the slot row and stops future occurrences` | pass |
| C18 | `run turmas / ✓ classes > reactivating brings back future occurrences and never resurrects cancelled ones` | pass |
| C19 | `walk - sem modalidade ativa, o seletor mostra "Nenhuma modalidade ativa" e o botao de criar fica desabilitado` | pass (Walked) |
| C20 | `run turmas / ✓ classes > deactivating twice keeps the slot inactive and does not fail` | pass |
| C21 | `run turmas / ✓ classes > an inactive class type hides its slots from the grade and reactivating restores them ` | pass |
| C22 | `run turmas / ✓ classes > two classes can share the same weekday and time` | pass |
| C23 | `run turmas / ✓ classes > schedule edit closes the blocked future occurrence of the old schedule without studio` | pass |
| Build | `npm run build` | pass |
| Build | `npm run lint` | pass |

## Output

`Run turmas` - exit 0

```
 ✓ src/modules/classes/services/__tests__/blocks.int.test.ts > blocks > refuses a closure whose end is before its start (FER-22) 194ms
 ✓ src/modules/classes/services/__tests__/blocks.int.test.ts > blocks > lists holidays and studio closures (FER-16) 185ms
 ✓ src/modules/classes/services/__tests__/classes.int.test.ts > composition > PRD example 5+2+1 cap 8 with zero spots left 535ms
 ✓ src/modules/classes/services/__tests__/classes.int.test.ts > composition > an occurrence with no data returns zero total and every spot 104ms
 ✓ src/modules/classes/services/__tests__/classes.int.test.ts > composition > reads a materialized past occurrence and refuses creating a new one 151ms
 ✓ src/modules/classes/services/__tests__/classes.int.test.ts > composition > reading a past date does not materialize 134ms

 Test Files  6 passed (6)
      Tests  76 passed (76)
   Start at  13:30:51
   Duration  46.04s (tests 90%, import 10%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run sessions` - exit 0

```
 ✓ src/modules/bookings/services/__tests__/sessions.int.test.ts > sessions > a holiday blocks the occurrence 119ms
 ✓ src/modules/bookings/services/__tests__/sessions.int.test.ts > sessions > a closure blocks the occurrence within the inclusive range 132ms
 ✓ src/modules/bookings/services/__tests__/sessions.int.test.ts > sessions > rejects materializing a past date 105ms
 ✓ src/modules/bookings/services/__tests__/sessions.int.test.ts > sessions > an inactive class does not generate new occurrences 115ms
 ✓ src/modules/bookings/services/__tests__/sessions.int.test.ts > sessions > refuses materializing a date outside the class weekday 118ms
 ✓ src/modules/bookings/services/__tests__/sessions.int.test.ts > sessions > grants one credit per fixed student per cancelled future occurrence on a schedule edit 1581ms

 Test Files  1 passed (1)
      Tests  7 passed (7)
   Start at  13:31:41
   Duration  14.25s (tests 80%, import 19%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```
