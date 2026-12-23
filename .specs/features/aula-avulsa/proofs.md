# aula-avulsa proofs

**HEAD**: 3a8069a
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe
**Result**: 69 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `run students / ✓ student validators > accepts an AVULSO with only name, phone and email` | pass |
| C1 | `run students / ✓ student validators > requires name, phone and email for AVULSO` | pass |
| C1 | `walk - o formulário de avulsa mostra apenas nome, telefone, e-mail, status e observações` | pass (Walked) |
| C2 | `run schema / ✓ students schema > accepts an AVULSO without birth date and stores a null plan` | pass |
| C2 | `run students / ✓ students services > creates an AVULSO with null birth date and no plan` | pass |
| C3 | `run students / ✓ students services > rejects a duplicate email for an AVULSO` | pass |
| C4 | `run students / ✓ student validators > requires a birth date for every status except AVULSO` | pass |
| C5 | `run students / ✓ student validators > rejects a plan on AVULSO` | pass |
| C5 | `run students / ✓ students services > refuses AVULSO with a plan or an active fixed enrollment` | pass |
| C6 | `run students / ✓ student list > orders AVULSO after ATIVO and before AGUARDANDO_MATRICULA` | pass |
| C6 | `run students / ✓ student list > filters students by AVULSO` | pass |
| C6 | `run ui / ✓ StudentList > shows the Avulsa label and filter option` | pass |
| C7 | `walk - o perfil da avulsa mostra “Não informado” no nascimento, o histórico “Avulsa” e nenhum plano` | pass (Walked) |
| C8 | `run students / ✓ students services > refuses a fixed enrollment for an AVULSO` | pass |
| C9 | `run students / ✓ students services > refuses to activate without birth date or plan` | pass |
| C9 | `run ui / ✓ StudentStatusButton > hides the status action for an AVULSO` | pass |
| C10 | `run students / ✓ student actions > refuses create, update and status without an admin session` | pass |
| C11 | `run ui / ✓ BookingForm > offers the Avulsa type and the required channel select` | pass |
| C11 | `run actions / ✓ admin actions > books an avulsa with the channel` | pass |
| C12 | `run schema / ✓ aula avulsa schema > adds SINGLE to booking types and the three access channels` | pass |
| C12 | `run bookings / ✓ bookings > creates a SINGLE with channel and no credit` | pass |
| C13 | `run composition / ✓ composition (domain) > sums single bookings into occupancy and available spots` | pass |
| C13 | `run composition / ✓ occurrence composition > counts an active SINGLE and reduces the available spot` | pass |
| C14 | `run readers / ✓ participants > lists an active SINGLE as avulsa with its channel` | pass |
| C14 | `run ui / ✓ OccurrenceDetail > shows the Avulsa chip with the channel` | pass |
| C15 | `run readers / ✓ attendance options > includes an avulsa booking with its channel` | pass |
| C16 | `run readers / ✓ occurrences > counts SINGLE in the composition and summary` | pass |
| C16 | `run ui / ✓ AgendaOverview > shows the avulsas count in the summary` | pass |
| C17 | `run schema / ✓ aula avulsa schema > requires a channel for SINGLE and forbids it for other types` | pass |
| C17 | `run bookings / ✓ bookings > refuses SINGLE without a channel or with an invalid channel` | pass |
| C18 | `run bookings / ✓ bookings > refuses SINGLE for a student outside ATIVO and AVULSO` | pass |
| C19 | `run bookings / ✓ bookings > refuses SINGLE for a fixed or already booked student` | pass |
| C20 | `run bookings / ✓ bookings > rejects when full with a clear message and no partial state` | pass |
| C20 | `run bookings / ✓ bookings > refuses a booking on a cancelled occurrence` | pass |
| C20 | `run bookings / ✓ bookings > rejects a booking in an occurrence blocked by holiday or closure` | pass |
| C20 | `run bookings / ✓ bookings > rejects a past date` | pass |
| C21 | `run bookings / ✓ bookings > confirms only one of two concurrent SINGLE bookings on the last spot` | pass |
| C22 | `run bookings / ✓ bookings > leaves the student credits untouched for an avulsa` | pass |
| C23 | `run notices / ✓ booking cancellations > cancels an avulsa at 24 hours with no credit and releases the spot` | pass |
| C24 | `run notices / ✓ booking cancellations > records an avulsa absence at 23 hours 59 minutes with no credit` | pass |
| C25 | `run notices / ✓ booking cancellations > cancels an avulsa at 24 hours with no credit and releases the spot` | pass |
| C25 | `run notices / ✓ booking cancellations > records an avulsa absence at 23 hours 59 minutes with no credit` | pass |
| C26 | `run readers / ✓ participants > includes an avulsa notice with status and channel` | pass |
| C26 | `run ui / ✓ attendance actions > shows an avulsa notice with status and the no-credit consequence` | pass |
| C27 | `run notices / ✓ booking cancellations > refuses invalid or started avulsa notices without changes` | pass |
| C28 | `run notices / ✓ booking cancellations > accepts only one concurrent avulsa notice` | pass |
| C29 | `run notices / ✓ booking cancellations > withdraws an avulsa notice and restores the active booking` | pass |
| C30 | `run notices / ✓ booking cancellations > refuses avulsa withdrawals when the spot is taken, started, cancelled ` | pass |
| C31 | `run notices / ✓ studio cancellation > cancels an avulsa without generating a credit` | pass |
| C31 | `run readers / ✓ occurrences > counts a studio-cancelled avulsa without a credit` | pass |
| C32 | `run notices / ✓ booking cancellations > withdraws an avulsa notice and restores the active booking` | pass |
| C32 | `walk - retirar o aviso da avulsa devolve a participante e mostra o feedback de sucesso` | pass (Walked) |
| C33 | `run notices / ✓ booking cancellations > accepts only one concurrent avulsa withdrawal` | pass |
| C33 | `run notices / ✓ booking cancellations > serializes an avulsa withdrawal with the last spot` | pass |
| C34 | `run actions / ✓ credit actions > refuses avulsa notice and withdrawal without an admin session` | pass |
| C35 | `run policy / ✓ absence policy > resolves every supported absence combination from one function` | pass |
| C36 | `run policy / ✓ absence policy > resolves every SINGLE channel as no credit` | pass |
| C37 | `run policy / ✓ absence policy > resolves FIXED at 24 hours and 23 hours 59 minutes` | pass |
| C37 | `run notices / ✓ non attendance > grants a credit at exactly 24 hours` | pass |
| C38 | `run policy / ✓ absence policy > resolves MAKEUP at 24 hours and 23 hours 59 minutes` | pass |
| C38 | `run notices / ✓ booking cancellations > returns the same makeup credit with its original expiry at 24 hours` | pass |
| C39 | `run policy / ✓ absence policy > resolves EXPERIMENTAL as cancelled with a generated credit` | pass |
| C39 | `run notices / ✓ booking cancellations > cancels experimentals at 24 hours and 23 hours 59 minutes` | pass |
| C40 | `run policy / ✓ absence policy > covers every booking type and access channel` | pass |
| C41 | `run notices / ✓ non attendance > records the cancellation when the notice is 24 hours or more` | pass |
| C41 | `run notices / ✓ booking cancellations > restores early and late makeup notices with the original credit reserv` | pass |
| C41 | `run notices / ✓ booking cancellations > restores an experimental and deletes only its generated credit` | pass |
| Build | `npm run build` | pass |
| Build | `npm run lint` | pass |

## Output

`Run students` - exit 0

```
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > refuses to activate without birth date or plan 119ms
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > refuses AVULSO with a plan or an active fixed enrollment 189ms
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > lists AVULSO as bookable and keeps it out of the fixed list 109ms
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > orders AVULSO after ATIVO in the student list 147ms
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > includes active and experimental students in booking and credit lists 99ms
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > keeps fixed enrollment student selection active only 106ms

 Test Files  4 passed (4)
      Tests  50 passed (50)
   Start at  11:22:57
   Duration  18.66s (tests 77%, import 21%, transform 2%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run schema` - exit 0

```
 ✓ src/db/__tests__/aula-avulsa-schema.int.test.ts > aula avulsa schema > keeps existing bookings with a null channel 175ms
 ✓ src/db/__tests__/students-schema.int.test.ts > students schema > applies users, plans and the 5 student statuses on an empty postgres 196ms
 ✓ src/db/__tests__/students-schema.int.test.ts > students schema > stores the full student profile with plan and user links 209ms
 ✓ src/db/__tests__/students-schema.int.test.ts > students schema > accepts an AVULSO without birth date and stores a null plan 130ms
 ✓ src/db/__tests__/students-schema.int.test.ts > students schema > rejects a duplicate student email 109ms
 ✓ src/db/__tests__/students-schema.int.test.ts > students schema > accepts two students with the same name 158ms

 Test Files  2 passed (2)
      Tests  8 passed (8)
   Start at  11:23:19
   Duration  17.25s (tests 78%, import 22%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run ui` - exit 0

```
 ✓ src/app/__tests__/attendance-actions.test.ts > attendance actions > renders all eligible participant kinds without the public experimental 27ms
 ✓ src/app/__tests__/attendance-actions.test.ts > attendance actions > disables notice submission when no participant is eligible 5ms
 ✓ src/app/__tests__/attendance-actions.test.ts > attendance actions > shows returned cancelled and granted credit outcomes with withdraw actions 4ms
 ✓ src/app/__tests__/attendance-actions.test.ts > attendance actions > shows an avulsa notice with status and the no-credit consequence 3ms
 ✓ src/app/__tests__/attendance-actions.test.ts > attendance actions > hides the avulsa withdraw action after the occurrence starts 2ms
 ✓ src/app/__tests__/booking-form.test.ts > BookingForm > offers the Avulsa type and the required channel select 25ms

 Test Files  7 passed (7)
      Tests  34 passed (34)
   Start at  11:23:39
   Duration  3.43s (import 81%, transform 11%, tests 5%, worker 3%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run actions` - exit 0

```
 ✓ src/modules/classes/__tests__/actions.int.test.ts > admin actions > deletes a studio closure from the block action and unblocks the occurrences (FER-25) 162ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > withdraws makeup and experimental notices from admin actions 515ms
 ✓ src/modules/classes/__tests__/actions.int.test.ts > admin actions > recusa action sem sessao com redirect ao login (AUTH-01) 85ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > uses the persisted booking type for booking notices 246ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > refuses booking notice and withdrawal actions without an admin session 77ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > refuses avulsa notice and withdrawal without an admin session 979ms

 Test Files  2 passed (2)
      Tests  34 passed (34)
   Start at  11:23:46
   Duration  22.47s (tests 82%, import 17%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run bookings` - exit 0

```
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > refuses a booking on a date outside the class weekday 134ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > reserves the credit and links it to the booking 235ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > records the original credit use when booking a makeup 197ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > keeps immutable credit uses when a credit is booked again 364ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > requires a valid credit for a makeup booking 271ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > records audit data 126ms

 Test Files  1 passed (1)
      Tests  24 passed (24)
   Start at  11:24:12
   Duration  16.85s (tests 85%, import 14%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run composition` - exit 0

```
 ✓ src/modules/bookings/services/__tests__/composition.int.test.ts > occurrence composition > matricula de aluna inativa nao conta e reativacao volta a contar (STUD-06, STUD-07) 330ms
 ✓ src/modules/bookings/services/__tests__/composition.int.test.ts > occurrence composition > reserva fixa de aluna inativa nao conta e reativacao volta a contar (STUD-06, STUD-07) 408ms
 ✓ src/modules/bookings/services/__tests__/composition-experimentals.int.test.ts > composition with experimentals > aprovada ocupa a vaga e pendente nao ocupa 451ms
 ✓ src/modules/bookings/services/__tests__/composition.int.test.ts > occurrence composition > counts an active SINGLE and reduces the available spot 166ms
 ✓ src/modules/bookings/services/__tests__/composition.int.test.ts > occurrence composition > counts SINGLE separately from experimental 256ms
 ✓ src/modules/bookings/services/__tests__/composition-experimentals.int.test.ts > composition with experimentals > cancelada com direito, falta e convertida liberam a vaga 366ms

 Test Files  4 passed (4)
      Tests  13 passed (13)
   Start at  11:24:32
   Duration  23.66s (tests 83%, import 16%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run readers` - exit 0

```
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > includes participants and absence notices in each occurrence 379ms
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > includes makeup and experimental notices with credit outcomes 603ms
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > keeps studio cancellations out of student notices 411ms
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > counts SINGLE in the composition and summary with its channel 221ms
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > reads an avulsa notice with its channel and no credit 233ms
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > counts a studio-cancelled avulsa without a credit 330ms

 Test Files  3 passed (3)
      Tests  23 passed (23)
   Start at  11:24:59
   Duration  14.57s (tests 77%, import 21%, transform 2%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run notices` - exit 0

```
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > refuses invalid or started avulsa notices without changes 1181ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > accepts only one concurrent avulsa notice 200ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > withdraws an avulsa notice and restores the active booking 231ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > refuses avulsa withdrawals when the spot is taken, started, cancelled or not a student notice 560ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > accepts only one concurrent avulsa withdrawal 125ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > serializes an avulsa withdrawal with the last spot 162ms

 Test Files  3 passed (3)
      Tests  68 passed (68)
   Start at  11:25:17
   Duration  35.71s (tests 87%, import 13%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run policy` - exit 0

```
 ✓ src/modules/credits/domain/__tests__/absence-policy.test.ts > absence policy > resolves every supported absence combination from one function 4ms
 ✓ src/modules/credits/domain/__tests__/absence-policy.test.ts > absence policy > resolves every SINGLE channel as no credit 0ms
 ✓ src/modules/credits/domain/__tests__/absence-policy.test.ts > absence policy > resolves FIXED at 24 hours and 23 hours 59 minutes 0ms
 ✓ src/modules/credits/domain/__tests__/absence-policy.test.ts > absence policy > resolves MAKEUP at 24 hours and 23 hours 59 minutes 0ms
 ✓ src/modules/credits/domain/__tests__/absence-policy.test.ts > absence policy > resolves EXPERIMENTAL as cancelled with a generated credit 0ms
 ✓ src/modules/credits/domain/__tests__/absence-policy.test.ts > absence policy > covers every booking type and access channel 1ms

 Test Files  1 passed (1)
      Tests  6 passed (6)
   Start at  11:25:56
   Duration  804ms (import 89%, transform 9%, worker 1%, tests 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```
