# aula-avulsa proofs

**HEAD**: 7690581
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
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > refuses to activate without birth date or plan 52ms
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > refuses AVULSO with a plan or an active fixed enrollment 97ms
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > lists AVULSO as bookable and keeps it out of the fixed list 62ms
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > orders AVULSO after ATIVO in the student list 75ms
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > includes active and experimental students in booking and credit lists 58ms
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > keeps fixed enrollment student selection active only 56ms

 Test Files  4 passed (4)
      Tests  50 passed (50)
   Start at  11:18:19
   Duration  19.99s (tests 74%, import 24%, transform 2%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run schema` - exit 0

```
 ✓ src/db/__tests__/students-schema.int.test.ts > students schema > accepts an AVULSO without birth date and stores a null plan 109ms
 ✓ src/db/__tests__/students-schema.int.test.ts > students schema > rejects a duplicate student email 97ms
 ✓ src/db/__tests__/students-schema.int.test.ts > students schema > accepts two students with the same name 98ms
 ✓ src/db/__tests__/aula-avulsa-schema.int.test.ts > aula avulsa schema > adds SINGLE to booking types and the three access channels 79ms
 ✓ src/db/__tests__/aula-avulsa-schema.int.test.ts > aula avulsa schema > requires a channel for SINGLE and forbids it for other types 122ms
 ✓ src/db/__tests__/aula-avulsa-schema.int.test.ts > aula avulsa schema > keeps existing bookings with a null channel 74ms

 Test Files  2 passed (2)
      Tests  8 passed (8)
   Start at  11:18:43
   Duration  15.23s (tests 85%, import 14%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run ui` - exit 0

```
 ✓ src/app/__tests__/attendance-actions.test.ts > attendance actions > renders all eligible participant kinds without the public experimental 26ms
 ✓ src/app/__tests__/attendance-actions.test.ts > attendance actions > disables notice submission when no participant is eligible 4ms
 ✓ src/app/__tests__/attendance-actions.test.ts > attendance actions > shows returned cancelled and granted credit outcomes with withdraw actions 6ms
 ✓ src/app/__tests__/attendance-actions.test.ts > attendance actions > shows an avulsa notice with status and the no-credit consequence 3ms
 ✓ src/app/__tests__/attendance-actions.test.ts > attendance actions > hides the avulsa withdraw action after the occurrence starts 3ms
 ✓ src/app/__tests__/booking-form.test.ts > BookingForm > offers the Avulsa type and the required channel select 27ms

 Test Files  7 passed (7)
      Tests  34 passed (34)
   Start at  11:19:02
   Duration  2.13s (import 84%, transform 10%, tests 5%, worker 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run actions` - exit 0

```
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > a transacao registra o nome da admin logada, nao um rotulo fixo (AD-016) 139ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > registers makeup and experimental non attendance from admin actions 518ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > withdraws makeup and experimental notices from admin actions 472ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > uses the persisted booking type for booking notices 231ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > refuses booking notice and withdrawal actions without an admin session 82ms
 ✓ src/modules/credits/__tests__/actions.int.test.ts > credit actions > refuses avulsa notice and withdrawal without an admin session 210ms

 Test Files  2 passed (2)
      Tests  34 passed (34)
   Start at  11:19:08
   Duration  20.88s (tests 80%, import 18%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run bookings` - exit 0

```
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > refuses a booking on a date outside the class weekday 128ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > reserves the credit and links it to the booking 148ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > records the original credit use when booking a makeup 107ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > keeps immutable credit uses when a credit is booked again 293ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > requires a valid credit for a makeup booking 210ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > records audit data 101ms

 Test Files  1 passed (1)
      Tests  24 passed (24)
   Start at  11:19:32
   Duration  16.60s (tests 81%, import 18%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run composition` - exit 0

```
 ✓ src/modules/bookings/services/__tests__/composition.int.test.ts > occurrence composition > the single composition service feeds the booking and the reading paths 783ms
 ✓ src/modules/bookings/services/__tests__/composition.int.test.ts > occurrence composition > matricula de aluna inativa nao conta e reativacao volta a contar (STUD-06, STUD-07) 281ms
 ✓ src/modules/bookings/services/__tests__/composition.int.test.ts > occurrence composition > reserva fixa de aluna inativa nao conta e reativacao volta a contar (STUD-06, STUD-07) 398ms
 ✓ src/modules/bookings/services/__tests__/composition.int.test.ts > occurrence composition > counts an active SINGLE and reduces the available spot 224ms
 ✓ src/modules/bookings/services/__tests__/composition-credit.int.test.ts > composition > drops the fixed student who cancelled or missed the occurrence 787ms
 ✓ src/modules/bookings/services/__tests__/composition.int.test.ts > occurrence composition > counts SINGLE separately from experimental 246ms

 Test Files  4 passed (4)
      Tests  13 passed (13)
   Start at  11:19:53
   Duration  22.40s (tests 86%, import 13%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run readers` - exit 0

```
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > includes participants and absence notices in each occurrence 365ms
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > includes makeup and experimental notices with credit outcomes 509ms
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > keeps studio cancellations out of student notices 298ms
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > counts SINGLE in the composition and summary with its channel 221ms
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > reads an avulsa notice with its channel and no credit 263ms
 ✓ src/modules/bookings/services/__tests__/occurrences.int.test.ts > occurrences > counts a studio-cancelled avulsa without a credit 256ms

 Test Files  3 passed (3)
      Tests  23 passed (23)
   Start at  11:20:18
   Duration  14.00s (tests 77%, import 21%, transform 2%, worker 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run notices` - exit 0

```
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > refuses invalid or started avulsa notices without changes 730ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > accepts only one concurrent avulsa notice 210ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > withdraws an avulsa notice and restores the active booking 235ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > refuses avulsa withdrawals when the spot is taken, started, cancelled or not a student notice 717ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > accepts only one concurrent avulsa withdrawal 235ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > serializes an avulsa withdrawal with the last spot 260ms

 Test Files  3 passed (3)
      Tests  68 passed (68)
   Start at  11:20:36
   Duration  33.96s (tests 89%, import 11%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run policy` - exit 0

```
 ✓ src/modules/credits/domain/__tests__/absence-policy.test.ts > absence policy > resolves every supported absence combination from one function 6ms
 ✓ src/modules/credits/domain/__tests__/absence-policy.test.ts > absence policy > resolves every SINGLE channel as no credit 1ms
 ✓ src/modules/credits/domain/__tests__/absence-policy.test.ts > absence policy > resolves FIXED at 24 hours and 23 hours 59 minutes 0ms
 ✓ src/modules/credits/domain/__tests__/absence-policy.test.ts > absence policy > resolves MAKEUP at 24 hours and 23 hours 59 minutes 0ms
 ✓ src/modules/credits/domain/__tests__/absence-policy.test.ts > absence policy > resolves EXPERIMENTAL as cancelled with a generated credit 1ms
 ✓ src/modules/credits/domain/__tests__/absence-policy.test.ts > absence policy > covers every booking type and access channel 2ms

 Test Files  1 passed (1)
      Tests  6 passed (6)
   Start at  11:21:13
   Duration  1.68s (import 89%, transform 9%, tests 1%, worker 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```
