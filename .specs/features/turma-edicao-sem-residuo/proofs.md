# turma-edicao-sem-residuo proofs

**HEAD**: 0ab0031
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe
**Result**: 15 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `run sessions / ✓ sessions > schedule edit deletes the empty future occurrence of the old schedule` | pass |
| C2 | `run sessions / ✓ sessions > schedule edit keeps the old occurrence that has a booking` | pass |
| C3 | `run sessions / ✓ sessions > schedule edit keeps the old occurrence that has a studio credit` | pass |
| C4 | `run sessions / ✓ sessions > schedule edit keeps the old occurrence of an approved experimental` | pass |
| C5 | `run sessions / ✓ sessions > schedule edit keeps the old occurrence referenced by a reschedule` | pass |
| C6 | `run sessions / ✓ sessions > schedule edit cleaning never deletes bookings, credits, experimentals or reschedul` | pass |
| C7 | `run sessions / ✓ sessions > schedule edit never deletes a past occurrence of the old schedule` | pass |
| C8 | `run sessions / ✓ sessions > schedule edit deletes the empty blocked occurrence without studio credits` | pass |
| C9 | `run sessions / ✓ sessions > schedule edit keeps a cancelled occurrence from a previous edit` | pass |
| C10 | `run classes / ✓ classes > a time-only edit keeps the empty old occurrences scheduled with the new time` | pass |
| C11 | `run classes / ✓ classes > editing the weekday back recreates the deleted dates as scheduled` | pass |
| C12 | `run classes / ✓ classes > schedule edit summary counts the removed and the kept old occurrences` | pass |
| C13 | `run message / ✓ schedule edit message > reports removed, kept and granted credits` | pass |
| Build | `npm run build` | pass |
| Build | `npm run lint` | pass |

## Output

`Run sessions` - exit 0

```
 ✓ src/modules/bookings/services/__tests__/sessions.int.test.ts > sessions > schedule edit keeps the old occurrence of an approved experimental 78ms
 ✓ src/modules/bookings/services/__tests__/sessions.int.test.ts > sessions > schedule edit keeps the old occurrence referenced by a reschedule 100ms
 ✓ src/modules/bookings/services/__tests__/sessions.int.test.ts > sessions > schedule edit cleaning never deletes bookings, credits, experimentals or reschedules 273ms
 ✓ src/modules/bookings/services/__tests__/sessions.int.test.ts > sessions > schedule edit never deletes a past occurrence of the old schedule 97ms
 ✓ src/modules/bookings/services/__tests__/sessions.int.test.ts > sessions > schedule edit deletes the empty blocked occurrence without studio credits 162ms
 ✓ src/modules/bookings/services/__tests__/sessions.int.test.ts > sessions > schedule edit keeps a cancelled occurrence from a previous edit 113ms

 Test Files  1 passed (1)
      Tests  16 passed (16)
   Start at  09:54:06
   Duration  16.71s (tests 83%, import 16%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run classes` - exit 0

```
 ✓ src/modules/classes/services/__tests__/blocks.int.test.ts > blocks > lists class blocks in the requested date range 162ms
 ✓ src/modules/classes/services/__tests__/classes.int.test.ts > classes > schedule edit summary counts the removed and the kept old occurrences 267ms
 ✓ src/modules/classes/services/__tests__/classes.int.test.ts > composition > PRD example 5+2+1 cap 8 with zero spots left 569ms
 ✓ src/modules/classes/services/__tests__/classes.int.test.ts > composition > an occurrence with no data returns zero total and every spot 56ms
 ✓ src/modules/classes/services/__tests__/classes.int.test.ts > composition > reads a materialized past occurrence and refuses creating a new one 218ms
 ✓ src/modules/classes/services/__tests__/classes.int.test.ts > composition > reading a past date does not materialize 100ms

 Test Files  9 passed (9)
      Tests  95 passed (95)
   Start at  09:54:27
   Duration  51.61s (tests 87%, import 12%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run message` - exit 0

```
RUN  v5.1.0 C:/Users/leona/projects/plataforma-yoguese

 ✓ src/modules/classes/domain/__tests__/schedule-edit-message.test.ts > schedule edit message > reports removed, kept and granted credits 2ms
 ✓ src/modules/classes/domain/__tests__/schedule-edit-message.test.ts > schedule edit message > uses the singular in every count 0ms
 ✓ src/modules/classes/domain/__tests__/schedule-edit-message.test.ts > schedule edit message > keeps the plural with zero 0ms

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  09:55:23
   Duration  244ms (import 47%, transform 27%, worker 16%, tests 10%, environment 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```
