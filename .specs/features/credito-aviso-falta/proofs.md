# credito-aviso-falta proofs

**HEAD**: 75bb98f
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe
**Result**: 17 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `run rules / ✓ credit rules > absence credit expires at the end of the 30th day after the class` | pass |
| C2 | `run cancellations / ✓ non attendance > anchors the absence credit to the missed class date` | pass |
| C3 | `run makeups / ✓ makeups > refuses a makeup after the credit expiry` | pass |
| C4 | `run makeups / ✓ makeups > accepts a makeup on the credit expiry day` | pass |
| C5 | `run studio / ✓ studio cancellation > grants one credit per affected fixed student` | pass |
| C6 | `run cancellations / ✓ non attendance > keeps the expiry of an existing absence credit` | pass |
| C7 | `run cancellations / ✓ non attendance > withdraws a notice with an available credit` | pass |
| C8 | `run cancellations / ✓ non attendance > withdraws an absence without a credit` | pass |
| C9 | `run cancellations / ✓ non attendance > refuses to withdraw a reserved or used credit` | pass |
| C10 | `run cancellations / ✓ non attendance > refuses to withdraw after the class starts` | pass |
| C11 | `run cancellations / ✓ non attendance > refuses to withdraw a studio cancellation or a non-notice` | pass |
| C12 | `walk - no painel da ocorrência, o botão "Retirar aviso" some com o aviso e o aluno volta à lista de fixos` | pass (Walked) |
| C13 | `run actions / ✓ credit actions > refuses a withdrawal without an admin session` | pass |
| C14 | `run cancellations / ✓ non attendance > keeps the notice and credit intact when the withdrawal is refused` | pass |
| C15 | `run cancellations / ✓ non attendance > grants a new credit when the notice is registered again after a withdra` | pass |
| Build | `npm run build` | pass |
| Build | `npm run lint` | pass |

## Output

`Run rules` - exit 0

```
 ✓ src/modules/credits/domain/__tests__/credit-rules.test.ts > credit rules > treats exactly 24 hours as eligible 0ms
 ✓ src/modules/credits/domain/__tests__/credit-rules.test.ts > credit rules > treats 23 hours 59 minutes as not eligible 0ms
 ✓ src/modules/credits/domain/__tests__/credit-rules.test.ts > credit rules > sets the credit expiry 30 days after the generation 1ms
 ✓ src/modules/credits/domain/__tests__/credit-rules.test.ts > credit rules > absence credit expires at the end of the 30th day after the class 0ms
 ✓ src/modules/credits/domain/__tests__/credit-rules.test.ts > credit rules > accepts a makeup that starts on the credit expiry day 0ms
 ✓ src/modules/credits/domain/__tests__/credit-rules.test.ts > credit rules > accepts only dates up to the credit expiry day 0ms

 Test Files  1 passed (1)
      Tests  7 passed (7)
   Start at  22:58:03
   Duration  280ms (import 59%, transform 22%, worker 10%, tests 8%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run cancellations` - exit 0

```
 ✓ src/modules/credits/services/__tests__/cancellations.int.test.ts > non attendance > withdraws an absence without a credit 255ms
 ✓ src/modules/credits/services/__tests__/cancellations.int.test.ts > non attendance > refuses to withdraw a reserved or used credit 277ms
 ✓ src/modules/credits/services/__tests__/cancellations.int.test.ts > non attendance > refuses to withdraw after the class starts 127ms
 ✓ src/modules/credits/services/__tests__/cancellations.int.test.ts > non attendance > refuses to withdraw a studio cancellation or a non-notice 205ms
 ✓ src/modules/credits/services/__tests__/cancellations.int.test.ts > non attendance > keeps the notice and credit intact when the withdrawal is refused 296ms
 ✓ src/modules/credits/services/__tests__/cancellations.int.test.ts > non attendance > grants a new credit when the notice is registered again after a withdrawal 177ms

 Test Files  1 passed (1)
      Tests  22 passed (22)
   Start at  22:58:07
   Duration  19.04s (tests 85%, import 14%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run makeups` - exit 0

```
 ✓ src/modules/credits/services/__tests__/makeups.int.test.ts > makeups > accepts a makeup on the credit expiry day 218ms
 ✓ src/modules/credits/services/__tests__/makeups.int.test.ts > makeups > reports no valid credit for a date after the expiry 144ms
 ✓ src/modules/credits/services/__tests__/makeups.int.test.ts > makeups > reports eligibility and lists only classes with a free spot 319ms
 ✓ src/modules/credits/services/__tests__/makeups.int.test.ts > makeups > returns the credit to DISPONIVEL when the makeup is cancelled 24 hours ahead 296ms
 ✓ src/modules/credits/services/__tests__/makeups.int.test.ts > makeups > cancels the credit when the makeup is cancelled under 24 hours 235ms
 ✓ src/modules/credits/services/__tests__/makeups.int.test.ts > makeups > grants no new credit when a makeup is cancelled 224ms

 Test Files  1 passed (1)
      Tests  12 passed (12)
   Start at  22:58:31
   Duration  17.04s (tests 77%, import 21%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run studio` - exit 0

```
 ✓ src/modules/credits/services/__tests__/studio-cancellation.int.test.ts > studio cancellation > grants the studio credit to a student who already missed 311ms
 ✓ src/modules/credits/services/__tests__/studio-cancellation.int.test.ts > studio cancellation > grants no second credit to a student who already has one for the occurrence 301ms
 ✓ src/modules/credits/services/__tests__/studio-cancellation.int.test.ts > studio cancellation > refuses the cancellation of a blocked occurrence by feriado (FER-09) 187ms
 ✓ src/modules/credits/services/__tests__/studio-cancellation.int.test.ts > studio cancellation > refuses the cancellation of a blocked occurrence by recesso (FER-09) 293ms
 ✓ src/modules/credits/services/__tests__/studio-cancellation.int.test.ts > studio cancellation > refuses the cancellation of a past occurrence (AD-045) 180ms
 ✓ src/modules/credits/services/__tests__/studio-cancellation.int.test.ts > studio cancellation > keeps schedule-edit cancellation working for future occurrences 264ms

 Test Files  1 passed (1)
      Tests  11 passed (11)
   Start at  22:58:53
   Duration  17.87s (tests 78%, import 20%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run actions` - exit 0

```
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > refuses a withdrawal without an admin session 77ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > returns a clear error when the notice does not exist 93ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > cancels the class from the admin action and returns the counts 453ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > refuses a manual makeup without a credit 197ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > recusa action sem sessao com redirect ao login (AUTH-01) 92ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > a transacao registra o nome da admin logada, nao um rotulo fixo (AD-016) 128ms

 Test Files  1 passed (1)
      Tests  13 passed (13)
   Start at  22:59:16
   Duration  16.50s (tests 75%, import 23%, transform 2%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```
