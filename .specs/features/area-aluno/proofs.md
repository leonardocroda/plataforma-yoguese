# area-aluno proofs

**HEAD**: 02aed97
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe
**Result**: 157 pass, 4 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `run auth / ✓ student access > creates an ALUNO user with normalized email and links it to the student` | pass |
| C2 | `run auth / ✓ student access > returns a generated temporary password once on release` | pass |
| C2 | `run ui / ✓ student access ui > shows the temporary password once with a success confirmation` | pass |
| C3 | `run auth / ✓ student access > refuses release when access exists or email belongs to another user` | pass |
| C4 | `run auth / ✓ student access > replaces the password on regeneration and marks the change as required` | pass |
| C4 | `run auth / ✓ student access > keeps only the newest temporary password working after regeneration` | pass |
| C5 | `run auth / ✓ student access actions > refuses release and regeneration without an admin session` | pass |
| C6 | `run auth / ✓ student access > stores only the password hash and never the plain temporary password` | pass |
| C7 | `run ui / ✓ student access ui > hides the temporary password on a fresh render and never persists it` | pass |
| C7 | `walk - recarregar o detalhe depois de liberar acesso não exibe a senha temporária` | pass (Walked) |
| C8 | `run ui / ✓ student access ui > shows the access state with login email and the right action for each state` | pass |
| C8 | `run ui / ✓ student access ui > passes login email and available action from the detail page` | pass |
| C9 | `run auth / ✓ auth actions > logs in a temporary-password ALUNO and redirects to /nova-senha` | pass |
| C9 | `run student-session / ✓ student session > blocks student area while password change is pending` | pass |
| C9 | `run ui / ✓ student shell > sends a pending student from the student layout to /nova-senha` | pass |
| C10 | `run auth / ✓ student password > stores a valid new password hashed and clears the required change` | pass |
| C10 | `run auth / ✓ student password actions > changes the password and opens the student home with a cleared claim` | pass |
| C10 | `run ui / ✓ student password ui > renders the new password form with confirmation and a save action` | pass |
| C11 | `run auth-unit / ✓ password > validates length difference and confirmation` | pass |
| C11 | `run auth / ✓ student password > refuses short, repeated and mismatched passwords without clearing the change` | pass |
| C11 | `run auth / ✓ student password actions > keeps the pending session when a new password is refused` | pass |
| C12 | `run schema / ✓ student access schema > enforces one linked student per access account and allows multiple null` | pass |
| C12 | `run auth / ✓ student access > keeps one access account per student under concurrent release` | pass |
| C13 | `run students / ✓ student email sync > updates the linked login email when the student email changes` | pass |
| C13 | `run students / ✓ student email sync > refuses a new email that belongs to another user and keeps the old login` | pass |
| C14 | `run auth / ✓ student access > leaves enrollments, bookings, credits and experimentals untouched on access chan` | pass |
| C15 | `run auth / ✓ student access > creates access only by explicit release and never on student creation or experim` | pass |
| C16 | `run auth / ✓ auth actions > login valido inicia a sessao e redireciona a /grade (AUTH-02)` | pass |
| C17 | `run auth / ✓ auth actions > logs in an ALUNO and redirects to /aluno` | pass |
| C17 | `run auth / ✓ auth actions > logs in a temporary-password ALUNO and redirects to /nova-senha` | pass |
| C18 | `run auth / ✓ auth actions > logs in students with EXPERIMENTAL AVULSO and INATIVO status` | pass |
| C19 | `run ui / ✓ student login > shows neutral copy for both roles without feminine student noun` | pass |
| C19 | `run copy / ✓ voice > addresses the reader as voce and keeps sentence case` | pass |
| C20 | `run auth / ✓ auth actions > credencial invalida devolve exatamente a mensagem generica, sem sessao (AUTH-03)` | pass |
| C20 | `run auth / ✓ credentials > e-mail desconhecido e senha errada falham com o mesmo erro generico` | pass |
| C21 | `run student-session / ✓ student session > sends an authenticated student from login to /aluno or /nova-senha w` | pass |
| C21 | `run ui / ✓ student login > redirects an authenticated student from /login to /aluno or /nova-senha while pendi` | pass |
| C22 | `run ui / ✓ student shell > sends anonymous visitors from the student layout to /login without student data` | pass |
| C23 | `run ui / ✓ student shell > sends an ADMIN session from the student layout to /grade without student data` | pass |
| C24 | `run auth / ✓ auth actions > Sair limpa o cookie e volta ao /login (AUTH-06)` | pass |
| C24 | `run ui / ✓ student shell > renders navigation and the Sair action wired to logout` | pass |
| C25 | `run student-session / ✓ student session > derives the student actor only from the session link and ignores a s` | pass |
| C25 | `run student-writes / ✓ student actions > ignores a forged student id sent by the browser` | pass |
| C26 | `run student-session / ✓ student session > returns no student access for an unlinked ALUNO session` | pass |
| C26 | `run ui / ✓ student shell > shows the denied state and Sair for an ALUNO without a linked student` | pass |
| C26 | `run student-writes / ✓ student actions > refuses every student action for an unlinked ALUNO` | pass |
| C27 | `run student-session / ✓ student session > refuses action actors without session, with pending password or with` | pass |
| C27 | `run student-writes / ✓ student actions > refuses notice, booking and cancellation without an ALUNO session` | pass |
| C27 | `run auth / ✓ student password actions > refuses password change without an ALUNO pending session` | pass |
| C28 | `run auth / ✓ session > sessao de ALUNO nao passa no guard do admin` | pass |
| C28 | `run auth / ✓ student access actions > refuses admin access actions with an ALUNO session` | pass |
| C29 | `run auth-unit / ✓ session-token > keeps the ALUNO role and optional password change claim in the signed payloa` | pass |
| C29 | `run auth / ✓ session > writes and reads the pending password change claim only when true` | pass |
| C30 | `run ui / ✓ student shell > renders navigation and the Sair action wired to logout` | pass |
| C31 | `walk - todas as telas do aluno em 390px e 1440px sem overflow horizontal` | pass (Walked) |
| C32 | `run ui / ✓ student shell > renders the loading text Respirando fundo…` | pass |
| C33 | `browser captures/guide-home-aluno.running.png` | **not judged** (screens.md) |
| C33 | `run ui / ✓ student home page > renders the greeting, credit card, fixed classes and marked makeups composition` | pass |
| C34 | `run student-domain / ✓ student presentation > formats the credit expiry hint for far, near and today` | pass |
| C34 | `run student-reads / ✓ student home > shows the credit count and oldest expiry hint` | pass |
| C34 | `run ui / ✓ student home page > renders available credit count and expiry hint` | pass |
| C35 | `run student-reads / ✓ student home > keeps Repor available while at least one unexpired credit exists` | pass |
| C35 | `run ui / ✓ student home page > shows Repor with available credits` | pass |
| C36 | `run student-reads / ✓ student home > shows zero credits without expiry hint or Repor when none available` | pass |
| C36 | `run ui / ✓ student home page > omits expiry text and Repor with zero credits` | pass |
| C37 | `run student-domain / ✓ student presentation > formats relative future time in days hours and minutes` | pass |
| C37 | `run student-reads / ✓ student home > lists upcoming fixed classes chronologically with time modality and relat` | pass |
| C37 | `run ui / ✓ student home page > renders fixed classes with day, time, modality, relative time, ducks and notice` | pass |
| C38 | `run student-reads / ✓ student home > lists upcoming active makeups chronologically with date time and modality` | pass |
| C38 | `run ui / ✓ student home page > renders marked makeups with date, time, modality and cancel action` | pass |
| C39 | `run ui / ✓ student home page > shows the empty marked makeups state with exact copy and duck` | pass |
| C39 | `browser captures/guide-home-aluno.running.png` | **not judged** (screens.md) |
| C40 | `run student-reads / ✓ student home > returns no fixed classes when none are upcoming` | pass |
| C40 | `run ui / ✓ student home page > shows the fixed classes empty state without notice button` | pass |
| C41 | `run student-domain / ✓ student presentation > formats studio weekday and long dates in America/Sao_Paulo` | pass |
| C42 | `run ui / ✓ student home page > asks for the exact notice confirmation before registering` | pass |
| C43 | `run student-writes / ✓ student notice > records a notice at 24 hours or more as CANCELADA and releases the spo` | pass |
| C44 | `run student-writes / ✓ student notice > grants one CANCELAMENTO_AULA_FIXA credit expiring at the end of the 30` | pass |
| C45 | `browser captures/guide-home-aviso.running.png` | **not judged** (screens.md) |
| C45 | `run student-reads / ✓ student home > shows the registered notice state and computed credit expiry message` | pass |
| C46 | `run student-writes / ✓ student notice > records a notice under 24 hours as FALTA and releases the spot` | pass |
| C47 | `run student-writes / ✓ student notice > generates no credit for a notice under 24 hours` | pass |
| C48 | `browser captures/guide-home-aviso.running.png` | **not judged** (screens.md) |
| C48 | `run student-reads / ✓ student home > shows the registered notice state and no-credit message under 24 hours` | pass |
| C49 | `run student-writes / ✓ student notice > treats a notice at exactly 24 hours as CANCELADA with a credit` | pass |
| C50 | `run ui / ✓ student home page > keeps the notice form unsubmitted when the dialog is dismissed` | pass |
| C51 | `run student-writes / ✓ student notice > refuses started cancelled blocked unlinked and duplicate notices witho` | pass |
| C52 | `run cancellations / ✓ non attendance > accepts only one concurrent fixed notice with one credit` | pass |
| C52 | `run student-writes / ✓ student notice > accepts at most one of two concurrent notices with one credit` | pass |
| C53 | `run ui / ✓ student home page > never offers a withdrawal control for the student notice` | pass |
| C54 | `run student-writes / ✓ student notice > records adminLabel aluno on the booking and credit transactions` | pass |
| C55 | `run student-reads / ✓ student home > hides the notice action after a notice is registered` | pass |
| C55 | `run ui / ✓ student home page > hides the notice action once a notice is registered` | pass |
| C56 | `run student-writes / ✓ student makeup > lists only future AGENDADA occurrences with a free spot and eligibilit` | pass |
| C56 | `run ui / ✓ student makeup ui > shows eligible classes with date time modality and spots` | pass |
| C57 | `run student-writes / ✓ student makeup > offers only classes starting before at least one available credit expi` | pass |
| C58 | `run student-writes / ✓ student makeup > creates a MAKEUP booking and occupies the spot` | pass |
| C59 | `run student-domain / ✓ student makeup domain > selects the available valid credit that expires first` | pass |
| C59 | `run student-writes / ✓ student makeup > reserves the available credit that expires first` | pass |
| C60 | `run student-domain / ✓ student makeup domain > builds the booking confirmation with date time and modality` | pass |
| C60 | `run student-writes / ✓ student makeup > exposes a new booking in home and calendar on next render` | pass |
| C60 | `walk - agendar reposição mostra data hora e modalidade e aparece na Home e no calendário` | pass (Walked) |
| C61 | `run makeups / ✓ makeups > blocks the third makeup of the week for the student self service` | pass |
| C61 | `run student-writes / ✓ student makeup > refuses a makeup in a week with two active makeups even with a credit` | pass |
| C62 | `run makeups / ✓ makeups > counts only the makeups of the occurrence week` | pass |
| C62 | `run student-writes / ✓ student makeup > allows a makeup in a week after two makeups in another week` | pass |
| C63 | `run makeups / ✓ student makeup rules > refuses self-service on a date with an active fixed class or active boo` | pass |
| C63 | `run student-writes / ✓ student makeup > refuses a makeup on a date with an active fixed class or booking` | pass |
| C64 | `run makeups / ✓ student makeup rules > frees a date when the fixed class is cancelled or absent or the occurre` | pass |
| C65 | `run makeups / ✓ makeups > lets the admin book a makeup beyond the weekly limit and on a day with another class` | pass |
| C66 | `run student-domain / ✓ student makeup domain > maps raw makeup errors to clear student messages` | pass |
| C66 | `run student-writes / ✓ student makeup > refuses each ineligible booking with a clear reason and no side effect` | pass |
| C67 | `run student-writes / ✓ student actions > refuses forged credit and class without changing booking spot or cred` | pass |
| C68 | `run makeups / ✓ makeups > confirms one of two concurrent bookings with the same credit` | pass |
| C68 | `run makeups / ✓ student makeup rules > confirms at most one booking for the last spot or same-day duplicate` | pass |
| C69 | `run student-domain / ✓ student makeup domain > returns the empty makeups reason for each blocking flag` | pass |
| C69 | `run student-writes / ✓ student makeup > returns an empty flow with the blocking reason when no class is eligib` | pass |
| C69 | `run ui / ✓ student makeup ui > shows the blocking reason without a confirmation control when no class is eligi` | pass |
| C70 | `run ui / ✓ student home page > asks for confirmation before cancelling a makeup` | pass |
| C71 | `run student-writes / ✓ student makeup > cancels a makeup at 24 hours or more and frees the spot` | pass |
| C72 | `run student-writes / ✓ student makeup > returns the same credit with its original expiry after a 24h cancellat` | pass |
| C73 | `run student-writes / ✓ student makeup > records FALTA and frees the spot when cancelling under 24 hours` | pass |
| C74 | `run student-writes / ✓ student makeup > cancels the same credit with no new credit under 24 hours` | pass |
| C75 | `run student-writes / ✓ student makeup > returns the credit at exactly 24 hours` | pass |
| C76 | `run student-domain / ✓ student presentation > describes the returned and cancelled credit consequences` | pass |
| C76 | `walk - cancelar reposição mostra a consequência do crédito e atualiza Home calendário e créditos` | pass (Walked) |
| C77 | `run ui / ✓ student home page > keeps the makeup unchanged when the cancel dialog is dismissed` | pass |
| C78 | `run makeups / ✓ booking cancellations > refuses cancellation when the booking belongs to another student` | pass |
| C78 | `run makeups / ✓ booking cancellations > refuses cancellation when the booking is not a makeup` | pass |
| C78 | `run student-writes / ✓ student makeup > refuses foreign fixed inactive and started cancellations without chang` | pass |
| C79 | `run student-writes / ✓ student makeup > accepts only one of two concurrent student cancellations` | pass |
| C79 | `run makeups / ✓ student makeup rules > applies at most one effect to two concurrent makeup cancellations` | pass |
| C80 | `run ui / ✓ student home page > offers cancel only for makeup bookings` | pass |
| C81 | `run student-domain / ✓ student calendar domain > orders upcoming ascending and history descending with labels` | pass |
| C81 | `run student-reads / ✓ student calendar > lists only the student's classes with labels and chronological order` | pass |
| C81 | `run ui / ✓ student calendar page > renders upcoming and history with date, time, modality, type and status` | pass |
| C82 | `run student-reads / ✓ student calendar > reflects notice booking and cancellation statuses on next render` | pass |
| C83 | `run student-domain / ✓ student calendar domain > resolves cancelled, absent, presence and scheduled statuses` | pass |
| C83 | `run student-reads / ✓ student calendar > shows past classes without absence or cancellation as presence` | pass |
| C84 | `run student-reads / ✓ student calendar > shows studio-cancelled classes as cancelled` | pass |
| C85 | `run student-domain / ✓ student calendar domain > caps history at the 20 most recent past classes` | pass |
| C85 | `run student-reads / ✓ student calendar > returns at most 20 past classes newest first` | pass |
| C86 | `run student-reads / ✓ student calendar > returns empty lists when the student has no classes` | pass |
| C86 | `run ui / ✓ student calendar page > shows the empty calendar state` | pass |
| C87 | `run student-reads / ✓ student credits > lists only own credits with effective status` | pass |
| C87 | `run ui / ✓ student credits page > renders only own credits with every status label` | pass |
| C88 | `run student-reads / ✓ student credits > shows a reserved credit whose makeup ended as Utilizado` | pass |
| C89 | `run student-reads / ✓ student credits > marks an expired credit as Vencido and excludes it from available` | pass |
| C90 | `run student-reads / ✓ student credits > shows available credit count and earliest expiry` | pass |
| C90 | `run ui / ✓ student credits page > shows available count and earliest expiry` | pass |
| C91 | `run credits / ✓ credit usage > returns the used occurrence date time and modality for a used credit` | pass |
| C91 | `run ui / ✓ student credits page > shows the used class date and time` | pass |
| C92 | `run credits / ✓ credit usage > returns source generation expiry and transaction history` | pass |
| C92 | `run ui / ✓ student credits page > renders source, generation date, expiry date and transaction history` | pass |
| C93 | `run ui / ✓ student credits page > shows the credits empty state` | pass |
| C94 | `run student-reads / ✓ student credits > refreshes credits after a credited notice, a makeup return and a studi` | pass |
| C95 | `run ui / ✓ student profile page > renders only the student's own name, phone, email, birth date, plan, enrollm` | pass |
| C96 | `run ui / ✓ student profile page > has no editing controls or data-changing actions` | pass |
| C97 | `run ui / ✓ student profile page > shows nao informado or the matching empty state for missing data` | pass |
| Build | `npm run build` | pass |
| Build | `npm run lint` | pass |

## Output

`Run auth` - exit 0

```
 ✓ src/modules/auth/__tests__/actions.int.test.ts > auth actions > e-mail chega normalizado ao servico (trim e lowercase) 482ms
 ✓ src/modules/auth/__tests__/student-access.int.test.ts > student access > keeps only the newest temporary password working after regeneration 1208ms
 ✓ src/modules/auth/__tests__/student-access.int.test.ts > student access > stores only the password hash and never the plain temporary password 773ms
 ✓ src/modules/auth/__tests__/student-access.int.test.ts > student access > keeps one access account per student under concurrent release 367ms
 ✓ src/modules/auth/__tests__/student-access.int.test.ts > student access > leaves enrollments, bookings, credits and experimentals untouched on access changes 362ms
 ✓ src/modules/auth/__tests__/student-access.int.test.ts > student access > creates access only by explicit release and never on student creation or experimental conversion 187ms

 Test Files  7 passed (7)
      Tests  40 passed (40)
   Start at  06:05:04
   Duration  39.22s (tests 86%, import 14%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run ui` - exit 0

```
 ✓ src/app/__tests__/student-shell.test.ts > student shell > student layout > shows the denied state and Sair for an ALUNO without a linked student 3ms
 ✓ src/app/__tests__/student-shell.test.ts > student shell > student layout > renders the StudentShell with the linked student name and content 8ms
 ✓ src/app/__tests__/student-shell.test.ts > student shell > renders the loading text Respirando fundo… 2ms
 ✓ src/app/__tests__/student-login.test.ts > student login > shows neutral copy for both roles without feminine student noun 32ms
 ✓ src/app/__tests__/student-login.test.ts > student login > redirects an authenticated admin from /login to /grade 3ms
 ✓ src/app/__tests__/student-login.test.ts > student login > redirects an authenticated student from /login to /aluno or /nova-senha while pending 2ms

 Test Files  9 passed (9)
      Tests  71 passed (71)
   Start at  06:05:47
   Duration  2.84s (import 79%, tests 11%, transform 9%, worker 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run student-session` - exit 0

```
 ✓ src/modules/student-area/services/__tests__/session.int.test.ts > student session > sends an authenticated student from login to /aluno or /nova-senha while pending 171ms
 ✓ src/modules/student-area/services/__tests__/session.int.test.ts > student session > derives the student actor only from the session link and ignores a supplied student id 607ms
 ✓ src/modules/student-area/services/__tests__/session.int.test.ts > student session > does not block the actor by student status 454ms
 ✓ src/modules/student-area/services/__tests__/session.int.test.ts > student session > returns no student access for an unlinked ALUNO session 156ms
 ✓ src/modules/student-area/services/__tests__/session.int.test.ts > student session > refuses action actors without session, with pending password or without linked student 273ms
 ✓ src/modules/student-area/services/__tests__/session.int.test.ts > student session > requires a student page actor and redirects unauthenticated admin and pending sessions 288ms

 Test Files  1 passed (1)
      Tests  9 passed (9)
   Start at  06:05:54
   Duration  13.80s (tests 76%, import 22%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run auth-unit` - exit 0

```
 ✓ src/modules/auth/domain/__tests__/password.test.ts > password > duas hashes da mesma senha diferem (salt aleatorio) 149ms
 ✓ src/modules/auth/domain/__tests__/password.test.ts > password > verify aceita a senha certa 150ms
 ✓ src/modules/auth/domain/__tests__/password.test.ts > password > verify falha com senha errada 155ms
 ✓ src/modules/auth/domain/__tests__/password.test.ts > password > verify falha com hash malformado 1ms
 ✓ src/modules/auth/domain/__tests__/password.test.ts > password > generates temporary passwords with length and variety without ambiguous characters 38ms
 ✓ src/modules/auth/domain/__tests__/password.test.ts > password > validates length difference and confirmation 1ms

 Test Files  2 passed (2)
      Tests  15 passed (15)
   Start at  06:06:11
   Duration  1.15s (tests 75%, import 14%, transform 6%, worker 5%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run schema` - exit 0

```
RUN  v5.1.0 C:/Users/leona/projects/plataforma-yoguese

 ✓ src/db/__tests__/student-access-schema.int.test.ts > student access schema > defaults the password change flag to false 226ms
 ✓ src/db/__tests__/student-access-schema.int.test.ts > student access schema > enforces one linked student per access account and allows multiple null links 174ms

 Test Files  1 passed (1)
      Tests  2 passed (2)
   Start at  06:06:15
   Duration  10.28s (tests 70%, import 29%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run students` - exit 0

```
RUN  v5.1.0 C:/Users/leona/projects/plataforma-yoguese

 ✓ src/modules/students/services/__tests__/student-email-sync.int.test.ts > student email sync > updates the linked login email when the student email changes 403ms
 ✓ src/modules/students/services/__tests__/student-email-sync.int.test.ts > student email sync > refuses a new email that belongs to another user and keeps the old login working 462ms
 ✓ src/modules/students/services/__tests__/student-email-sync.int.test.ts > student email sync > rolls back the student email when the login update hits a concurrent conflict 296ms
 ✓ src/modules/students/services/__tests__/student-email-sync.int.test.ts > student email sync > keeps the current behavior for a student without an access account 63ms

 Test Files  1 passed (1)
      Tests  4 passed (4)
   Start at  06:06:29
   Duration  10.31s (tests 74%, import 24%, transform 2%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run copy` - exit 0

```
 ✓ src/app/__tests__/brand-copy.test.ts > voice > bans the forbidden vocabulary 100ms
 ✓ src/app/__tests__/brand-copy.test.ts > voice > bans the vacancy shortcuts 76ms
 ✓ src/app/__tests__/brand-copy.test.ts > voice > keeps humor out of error and deadline copy 1ms
 ✓ src/app/__tests__/brand-copy.test.ts > voice > writes Brazilian Portuguese without emojis 1ms
 ✓ src/app/__tests__/brand-copy.test.ts > voice > addresses the reader as voce and keeps sentence case 4ms
 ✓ src/app/__tests__/brand-copy.test.ts > sweep > keeps zero PRD palette variables or hex literals in src 135ms

 Test Files  1 passed (1)
      Tests  7 passed (7)
   Start at  06:06:43
   Duration  848ms (tests 75%, import 18%, transform 3%, worker 3%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run student-writes` - exit 0

```
 ✓ src/modules/student-area/services/__tests__/makeups.int.test.ts > student makeup > records FALTA and frees the spot when cancelling under 24 hours 254ms
 ✓ src/modules/student-area/services/__tests__/makeups.int.test.ts > student makeup > cancels the same credit with no new credit under 24 hours 251ms
 ✓ src/modules/student-area/services/__tests__/makeups.int.test.ts > student makeup > returns the credit at exactly 24 hours 246ms
 ✓ src/modules/student-area/services/__tests__/makeups.int.test.ts > student makeup > refuses foreign fixed inactive and started cancellations without changes 806ms
 ✓ src/modules/student-area/services/__tests__/makeups.int.test.ts > student makeup > accepts only one of two concurrent student cancellations 176ms
 ✓ src/modules/student-area/services/__tests__/makeups.int.test.ts > student makeup > confirms only one of two concurrent student bookings with the same credit 164ms

 Test Files  3 passed (3)
      Tests  33 passed (33)
   Start at  06:06:47
   Duration  28.19s (tests 84%, import 15%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run student-domain` - exit 0

```
 ✓ src/modules/student-area/domain/__tests__/calendar.test.ts > student calendar domain > resolves cancelled, absent, presence and scheduled statuses 13ms
 ✓ src/modules/student-area/domain/__tests__/calendar.test.ts > student calendar domain > caps history at the 20 most recent past classes 48ms
 ✓ src/modules/student-area/domain/__tests__/makeup.test.ts > student makeup domain > selects the available valid credit that expires first 16ms
 ✓ src/modules/student-area/domain/__tests__/makeup.test.ts > student makeup domain > builds the booking confirmation with date time and modality 2ms
 ✓ src/modules/student-area/domain/__tests__/makeup.test.ts > student makeup domain > maps raw makeup errors to clear student messages 7ms
 ✓ src/modules/student-area/domain/__tests__/makeup.test.ts > student makeup domain > returns the empty makeups reason for each blocking flag 3ms

 Test Files  3 passed (3)
      Tests  13 passed (13)
   Start at  06:07:18
   Duration  779ms (import 53%, tests 23%, transform 18%, worker 6%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run student-reads` - exit 0

```
 ✓ src/modules/student-area/services/__tests__/calendar.int.test.ts > student calendar > returns at most 20 past classes newest first 426ms
 ✓ src/modules/student-area/services/__tests__/home.int.test.ts > student home > returns no fixed classes when none are upcoming 189ms
 ✓ src/modules/student-area/services/__tests__/calendar.int.test.ts > student calendar > returns empty lists when the student has no classes 75ms
 ✓ src/modules/student-area/services/__tests__/home.int.test.ts > student home > shows the registered notice state and computed credit expiry message 209ms
 ✓ src/modules/student-area/services/__tests__/home.int.test.ts > student home > shows the registered notice state and no-credit message under 24 hours 125ms
 ✓ src/modules/student-area/services/__tests__/home.int.test.ts > student home > hides the notice action after a notice is registered 244ms

 Test Files  3 passed (3)
      Tests  21 passed (21)
   Start at  06:07:22
   Duration  24.40s (tests 84%, import 15%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run cancellations` - exit 0

```
 ✓ src/modules/credits/services/__tests__/cancellations.int.test.ts > non attendance > refuses to withdraw a reserved or used credit 316ms
 ✓ src/modules/credits/services/__tests__/cancellations.int.test.ts > non attendance > refuses to withdraw after the class starts 219ms
 ✓ src/modules/credits/services/__tests__/cancellations.int.test.ts > non attendance > refuses to withdraw a studio cancellation or a non-notice 310ms
 ✓ src/modules/credits/services/__tests__/cancellations.int.test.ts > non attendance > keeps the notice and credit intact when the withdrawal is refused 374ms
 ✓ src/modules/credits/services/__tests__/cancellations.int.test.ts > non attendance > grants a new credit when the notice is registered again after a withdrawal 306ms
 ✓ src/modules/credits/services/__tests__/cancellations.int.test.ts > non attendance > accepts only one concurrent fixed notice with one credit 252ms

 Test Files  1 passed (1)
      Tests  23 passed (23)
   Start at  06:07:50
   Duration  14.23s (tests 76%, import 22%, transform 2%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run makeups` - exit 0

```
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > refuses invalid or started avulsa notices without changes 905ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > accepts only one concurrent avulsa notice 203ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > withdraws an avulsa notice and restores the active booking 239ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > refuses avulsa withdrawals when the spot is taken, started, cancelled or not a student notice 711ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > accepts only one concurrent avulsa withdrawal 224ms
 ✓ src/modules/credits/services/__tests__/booking-cancellations.int.test.ts > booking cancellations > serializes an avulsa withdrawal with the last spot 244ms

 Test Files  3 passed (3)
      Tests  56 passed (56)
   Start at  06:08:08
   Duration  31.28s (tests 87%, import 13%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run credits` - exit 0

```
 ✓ src/modules/credits/services/__tests__/credits.int.test.ts > credits > refuses to return an available credit without changing its ledger 178ms
 ✓ src/modules/credits/services/__tests__/credit-usage.int.test.ts > credit usage > returns source generation expiry and transaction history 198ms
 ✓ src/modules/credits/services/__tests__/credits.int.test.ts > credits > cancels a credit and keeps the history 167ms
 ✓ src/modules/credits/services/__tests__/credits.int.test.ts > credits > lists the credits of a student with their transactions 179ms
 ✓ src/modules/credits/services/__tests__/credits.int.test.ts > credits > lists the available credits expiring in the next 7 days 397ms
 ✓ src/modules/credits/services/__tests__/credits.int.test.ts > credits > settles a reserved credit as UTILIZADO after the class ends 600ms

 Test Files  2 passed (2)
      Tests  12 passed (12)
   Start at  06:08:43
   Duration  14.76s (tests 79%, import 20%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```
