# aviso-falta-reservas proofs

**HEAD**: b0f5b4f
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe
**Result**: 49 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `run notices / ✓ booking cancellations > cancels a makeup at 24 hours and releases the spot` | pass |
| C2 | `run notices / ✓ booking cancellations > returns the same makeup credit with its original expiry at 24 hours` | pass |
| C3 | `run notices / ✓ booking cancellations > records a makeup absence at 23 hours 59 minutes and releases the spot` | pass |
| C4 | `run notices / ✓ booking cancellations > cancels only the original makeup credit under 24 hours` | pass |
| C5 | `run notices / ✓ booking cancellations > refuses invalid makeups and missing original credit without changes` | pass |
| C5 | `run schema / ✓ booking credit uses > backfills the original credit of an existing makeup from the migration SQ` | pass |
| C6 | `run notices / ✓ booking cancellations > refuses unavailable or started makeup occurrences without changes` | pass |
| C7 | `run notices / ✓ booking cancellations > audits makeup credit movements with the admin label` | pass |
| C8 | `run notices / ✓ booking cancellations > cancels experimentals at 24 hours and 23 hours 59 minutes` | pass |
| C9 | `run notices / ✓ booking cancellations > grants one experimental credit with its own source` | pass |
| C9 | `run labels / ✓ credit labels > maps every credit status, source and transaction to its label` | pass |
| C10 | `run notices / ✓ booking cancellations > expires the experimental credit 30 days after the missed class` | pass |
| C11 | `run notices / ✓ booking cancellations > books another modality with the experimental credit` | pass |
| C12 | `run notices / ✓ booking cancellations > accepts only one concurrent experimental notice` | pass |
| C13 | `run notices / ✓ booking cancellations > refuses invalid or started experimental notices without changes` | pass |
| C14 | `run notices / ✓ booking cancellations > links the experimental grant to its booking and audit transaction` | pass |
| C15 | `run readers / ✓ attendance options > lists fixed makeup and registered experimental participants with their ki` | pass |
| C16 | `run readers / ✓ attendance options > excludes the public experimental without a student` | pass |
| C17 | `run actions / ✓ credit actions > uses the persisted booking type for booking notices` | pass |
| C18 | `run readers / ✓ occurrences > includes makeup and experimental notices with credit outcomes` | pass |
| C18 | `walk - cada aviso remove a participante ativa e mostra a consequência correspondente no painel` | pass (Walked) |
| C19 | `run readers / ✓ students services > includes active and experimental students in booking and credit lists` | pass |
| C19 | `walk - uma aluna EXPERIMENTAL é agendada e abre sua carteira pelo deep link` | pass (Walked) |
| C20 | `run attendance-ui / ✓ attendance actions > disables notice submission when no participant is eligible` | pass |
| C20 | `walk - uma ocorrência sem elegíveis não permite registrar aviso` | pass (Walked) |
| C21 | `run actions / ✓ credit actions > refuses booking notice and withdrawal actions without an admin session` | pass |
| C22 | `run readers / ✓ students services > keeps fixed enrollment student selection active only` | pass |
| C22 | `run regressions / ✓ non attendance > grants a credit at exactly 24 hours` | pass |
| C22 | `run regressions / ✓ non attendance > grants no credit at 23 hours 59 minutes` | pass |
| C22 | `run regressions / ✓ non attendance > withdraws a notice with an available credit` | pass |
| C22 | `run regressions / ✓ experimental cancellation > cancelamento com 24h exatas vira cancelada com direito` | pass |
| C22 | `run regressions / ✓ experimental cancellation > cancelamento com 23h59 vira cancelada sem direito` | pass |
| C23 | `run notices / ✓ booking cancellations > restores early and late makeup notices with the original credit reserv` | pass |
| C23 | `run labels / ✓ credit labels > maps every credit status, source and transaction to its label` | pass |
| C24 | `run notices / ✓ booking cancellations > restores an experimental and deletes only its generated credit` | pass |
| C25 | `run bookings / ✓ bookings > keeps immutable credit uses when a credit is booked again` | pass |
| C25 | `run notices / ✓ booking cancellations > refuses a makeup withdrawal after the credit is reused` | pass |
| C26 | `run notices / ✓ booking cancellations > refuses an experimental withdrawal when its credit is reserved or used` | pass |
| C27 | `run notices / ✓ booking cancellations > refuses both withdrawals when the released spot was taken` | pass |
| C28 | `run notices / ✓ booking cancellations > refuses makeup withdrawals after start and for studio or invalid notic` | pass |
| C28 | `run notices / ✓ booking cancellations > refuses experimental withdrawals after start and for studio or invalid` | pass |
| C29 | `walk - retirar os dois tipos devolve cada participante à lista ativa e apresenta feedback de sucesso` | pass (Walked) |
| C30 | `run notices / ✓ booking cancellations > accepts only one concurrent makeup notice` | pass |
| C30 | `run notices / ✓ booking cancellations > accepts only one concurrent experimental notice` | pass |
| C30 | `run notices / ✓ booking cancellations > accepts only one concurrent makeup withdrawal` | pass |
| C30 | `run notices / ✓ booking cancellations > accepts only one concurrent experimental withdrawal` | pass |
| C30 | `run notices / ✓ booking cancellations > serializes a makeup withdrawal with the last spot` | pass |
| Build | `npm run build` | pass |
| Build | `npm run lint` | pass |

## Output

`Run notices` - exit 0

```
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > accepts only one concurrent makeup withdrawal 473ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > restores an experimental and deletes only its generated credit 402ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > refuses an experimental withdrawal when its credit is reserved or used 422ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > refuses both withdrawals when the released spot was taken 524ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > refuses experimental withdrawals after start and for studio or invalid notices 687ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > accepts only one concurrent experimental withdrawal 259ms

 Test Files  2 passed (2)
      Tests  38 passed (38)
   Start at  14:23:45
   Duration  29.10s (tests 89%, import 10%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run schema` - exit 0

```
 ✓ src/db/__tests__/credit-schema.int.test.ts > credit schema > applies the credit tables on an empty postgres 181ms
 ✓ src/db/__tests__/booking-credit-uses.int.test.ts > booking credit uses > cascades usage links when a credit is deliberately deleted 197ms
 ✓ src/db/__tests__/credit-schema.int.test.ts > credit schema > stores the absence and the cancellation of a booking 231ms
 ✓ src/db/__tests__/credit-schema.int.test.ts > credit schema > rejects two fixed bookings of the same student in the same occurrence 169ms
 ✓ src/db/__tests__/credit-schema.int.test.ts > credit schema > rejects a second credit with the same source 395ms
 ✓ src/db/__tests__/credit-schema.int.test.ts > credit schema > records a credit transaction with the previous and the new status 192ms

 Test Files  2 passed (2)
      Tests  9 passed (9)
   Start at  14:24:19
   Duration  20.08s (tests 80%, import 19%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run labels` - exit 0

```
RUN  v5.1.0 C:/Users/leona/projects/plataforma-yoguese

 ✓ src/modules/credits/domain/__tests__/labels.test.ts > credit labels > maps every credit status, source and transaction to its label 6ms
 ✓ src/modules/credits/domain/__tests__/labels.test.ts > credit labels > labels the effective status with cancellation and use taking precedence 1ms

 Test Files  1 passed (1)
      Tests  2 passed (2)
   Start at  14:24:42
   Duration  1.28s (import 92%, transform 6%, tests 1%, worker 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run readers` - exit 0

```
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > edita o plano livremente sem vinculos fixos ativos (PLIM-07) 270ms
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > includes makeup and experimental notices with credit outcomes 573ms
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > perfil deixa de listar o fixo encerrado no proprio dia (FIX-06) 293ms
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > includes active and experimental students in booking and credit lists 144ms
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > keeps studio cancellations out of student notices 351ms
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > keeps fixed enrollment student selection active only 145ms

 Test Files  4 passed (4)
      Tests  40 passed (40)
   Start at  14:24:47
   Duration  23.03s (tests 81%, import 17%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run actions` - exit 0

```
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > recusa action sem sessao com redirect ao login (AUTH-01) 101ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > a transacao registra o nome da admin logada, nao um rotulo fixo (AD-016) 135ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > registers makeup and experimental non attendance from admin actions 419ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > withdraws makeup and experimental notices from admin actions 469ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > uses the persisted booking type for booking notices 260ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > refuses booking notice and withdrawal actions without an admin session 75ms

 Test Files  1 passed (1)
      Tests  17 passed (17)
   Start at  14:25:15
   Duration  14.81s (tests 82%, import 16%, transform 2%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run attendance-ui` - exit 0

```
 ✓ src/app/__tests__/brand-copy.test.ts > sweep > keeps zero PRD palette variables or hex literals in src 167ms
 ✓ src/app/__tests__/attendance-actions.test.ts > attendance actions > renders all eligible participant kinds without the public experimental 28ms
 ✓ src/app/__tests__/attendance-actions.test.ts > attendance actions > disables notice submission when no participant is eligible 3ms
 ✓ src/app/__tests__/attendance-actions.test.ts > attendance actions > shows returned cancelled and granted credit outcomes with withdraw actions 7ms
 ✓ src/app/__tests__/credit-students.test.ts > credit students > offers experimental students in the credit workspace 22ms
 ✓ src/app/__tests__/credit-students.test.ts > credit students > keeps the experimental credit source visible in the wallet 15ms

 Test Files  3 passed (3)
      Tests  12 passed (12)
   Start at  14:25:34
   Duration  1.92s (import 76%, tests 13%, transform 10%, worker 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run regressions` - exit 0

```
 ✓ src/modules/credits/services/__tests__/cancellations.int.test.ts > non attendance > withdraws an absence without a credit 370ms
 ✓ src/modules/credits/services/__tests__/cancellations.int.test.ts > non attendance > refuses to withdraw a reserved or used credit 332ms
 ✓ src/modules/credits/services/__tests__/cancellations.int.test.ts > non attendance > refuses to withdraw after the class starts 148ms
 ✓ src/modules/credits/services/__tests__/cancellations.int.test.ts > non attendance > refuses to withdraw a studio cancellation or a non-notice 172ms
 ✓ src/modules/credits/services/__tests__/cancellations.int.test.ts > non attendance > keeps the notice and credit intact when the withdrawal is refused 220ms
 ✓ src/modules/credits/services/__tests__/cancellations.int.test.ts > non attendance > grants a new credit when the notice is registered again after a withdrawal 179ms

 Test Files  2 passed (2)
      Tests  29 passed (29)
   Start at  14:25:39
   Duration  23.72s (tests 82%, import 17%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run bookings` - exit 0

```
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > refuses a booking on a date outside the class weekday 146ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > reserves the credit and links it to the booking 265ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > records the original credit use when booking a makeup 191ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > keeps immutable credit uses when a credit is booked again 314ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > requires a valid credit for a makeup booking 266ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > records audit data 150ms

 Test Files  1 passed (1)
      Tests  18 passed (18)
   Start at  14:26:06
   Duration  15.33s (tests 84%, import 14%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```
