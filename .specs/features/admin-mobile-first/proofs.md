# admin-mobile-first proofs

**HEAD**: 023fe36
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe
**Result**: 69 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `walk - visits every admin route at all seven widths and asserts no horizontal overflow` | pass (Walked) |
| C2 | `walk - at 390 and 768 counts exactly four bottom destinations and each lands on its route` | pass (Walked) |
| C3 | `browser captures/agenda-desktop.running.png` | pass |
| C4 | `browser captures/more-mobile.running.png` | pass |
| C5 | `run ui / ✓ src/modules/ui/__tests__/admin-navigation.test.ts > admin navigation > marks the active destination` | pass |
| C6 | `walk - scrolls each admin route to the end at 390 and asserts the last control's bottom is above the bar` | pass (Walked) |
| C7 | `walk - opens every existing admin route and all legacy query/deep-link combinations` | pass (Walked) |
| C8 | `run services / ✓ src/modules/auth/__tests__/session.int.test.ts > session > sessao de ALUNO nao passa no guard` | pass |
| C9 | `run domain / ✓ src/modules/bookings/domain/__tests__/calendar.test.ts > grade URLs > defaults bare grade param` | pass |
| C10 | `browser captures/agenda-mobile.running.png` | pass |
| C11 | `walk - switches to Semana at 390, chooses a day and sees its vertical occurrence list` | pass (Walked) |
| C12 | `walk - switches to Mes at 390, clicks a summarized day and lands on Dia with that date` | pass (Walked) |
| C13 | `walk - at 1280 opens Semana and Mes and asserts seven visible weekday headings and month summaries` | pass (Walked) |
| C14 | `browser captures/agenda-desktop.running.png` | pass |
| C15 | `walk - opens an occurrence at 390, follows back and lands on the same view/date/selection` | pass (Walked) |
| C16 | `walk - opens /grade?view=dia&data=<today>&ocorrencia=missing and sees the explicit not-found state` | pass (Walked) |
| C17 | `run domain / ✓ src/modules/bookings/domain/__tests__/calendar.test.ts > grade URLs > builds calendar links wit` | pass |
| C18 | `walk - asserts summary, vacancies and participants before all occurrence management actions at 390` | pass (Walked) |
| C19 | `walk - submits a booking and sees the result plus the updated participant list with the same selected occurren` | pass (Walked) |
| C20 | `walk - submits a fixed enrollment and returns to the same occurrence and date` | pass (Walked) |
| C21 | `walk - triggers a notice and sees the student preselected and the 24-hour credit outcome` | pass (Walked) |
| C22 | `walk - withdraws a notice before the start and confirms the updated participant state` | pass (Walked) |
| C23 | `walk - opens cancel, sees the danger placement and consequence, cancels the dialog without mutation, then conf` | pass (Walked) |
| C24 | `walk - clicks a participant, checks the profile, and returns to the same view/date/occurrence` | pass (Walked) |
| C25 | `walk - opens a past occurrence and finds no live mutation controls` | pass (Walked) |
| C26 | `walk - at 390 shows the list/Nova aluna and asserts the create/edit forms are unmounted` | pass (Walked) |
| C27 | `walk - types name and phone searches and reloads the URL with the same result` | pass (Walked) |
| C28 | `run ui / ✓ src/modules/ui/__tests__/student-list.test.ts > StudentList > filters by name or phone and sorts pe` | pass |
| C29 | `walk - at 1280 opens Nova aluna and Editar, saves twice and sees the list refreshed beside the panel` | pass (Walked) |
| C30 | `walk - opens a student profile and finds every required section without losing the identity summary` | pass (Walked) |
| C31 | `walk - follows both profile links and lands on the selected student's edit and credit views` | pass (Walked) |
| C32 | `walk - opens a history row, verifies the matching occurrence, and returns to the profile` | pass (Walked) |
| C33 | `walk - attempts a refused status/booking and sees the server error while the allowed action succeeds` | pass (Walked) |
| C34 | `run services / ✓ src/modules/experimentals/services/__tests__/reads.int.test.ts > experimental reads > lists e` | pass |
| C35 | `run services / ✓ src/modules/experimentals/services/__tests__/reads.int.test.ts > experimental reads > lists e` | pass |
| C36 | `walk - opens a pending experimental and checks the section order from data to history` | pass (Walked) |
| C37 | `walk - runs an allowed transition twice and checks both refreshes and an invalid action's absence` | pass (Walked) |
| C38 | `run domain / ✓ src/modules/experimentals/domain/__tests__/presentation.test.ts > experimental choices > labels` | pass |
| C39 | `walk - opens a duplicate attempt and sees the read-only state and canonical request link` | pass (Walked) |
| C40 | `browser captures/credits-desktop.running.png` | pass |
| C41 | `run domain / ✓ src/modules/credits/domain/__tests__/labels.test.ts > credit labels > maps every credit status,` | pass |
| C42 | `run domain / ✓ src/modules/credits/domain/__tests__/credit-actions.test.ts > credit actions > offers actions o` | pass |
| C43 | `walk - follows a profile-to-credit link and lands on the matching student and credit detail` | pass (Walked) |
| C44 | `walk - opens two credit histories in sequence and verifies the first stays open while the second is independen` | pass (Walked) |
| C45 | `run domain / ✓ src/modules/classes/domain/__tests__/list.test.ts > class list > groups active classes before i` | pass |
| C46 | `walk - opens class edit, sees the schedule consequence, cancels, then saves a non-schedule edit` | pass (Walked) |
| C47 | `walk - opens /planos, finds the list and no form, then opens and closes the create/edit flow` | pass (Walked) |
| C48 | `run domain / ✓ src/modules/plans/domain/__tests__/presentation.test.ts > plan presentation > formats the store` | pass |
| C49 | `run domain / ✓ src/modules/classes/domain/__tests__/blocks-list.test.ts > blocks list > keeps current and futu` | pass |
| C50 | `walk - creates a holiday, edits it, cancels a removal, then confirms a removal` | pass (Walked) |
| C51 | `walk - opens the same create flow at 1280 and 390, closes/backs and lands on the original query state` | pass (Walked) |
| C52 | `run ui / ✓ src/modules/ui/__tests__/kit.test.ts > Field > links the message and marks the control invalid` | pass |
| C53 | `walk - submits with throttled network and asserts disabled/aria-disabled until resolution` | pass (Walked) |
| C54 | `walk - repeats a successful student edit and credits a second mutation, observing both refreshed values` | pass (Walked) |
| C55 | `walk - checks success above the bottom bar and an inline error while scrolling the forms at 390` | pass (Walked) |
| C56 | `run ui / ✓ src/app/__tests__/grade-page.test.ts > Agenda failure states > keeps the agenda error and retry dis` | pass |
| C57 | `walk - visits each route while logged out and checks loading/empty/error states never collapse into one blank ` | pass (Walked) |
| C58 | `walk - opens both dialogs, presses Escape, closes by button and observes focus return` | pass (Walked) |
| C59 | `walk - measures every newly added link/button at 390 and checks the minimum 44px bounding box` | pass (Walked) |
| C60 | `run brand / ✓ src/app/__tests__/brand-tokens.test.ts > brand tokens > disables transitions under prefers-reduc` | pass |
| C61 | `walk - inspects list/panel scroll containers at 390 and 1280 and finds no nested vertical scroller` | pass (Walked) |
| C62 | `walk - opens every touched route with malformed view/date/status/plan/student/credit params` | pass (Walked) |
| C63 | `run brand / ✓ src/app/__tests__/brand-tokens.test.ts > brand tokens > exposes every guide token with the exact` | pass |
| C64 | `run ui / ✓ src/app/__tests__/admin-mobile-first.test.ts > admin brand > keeps the mascot out and the ducks in` | pass |
| C65 | `run build / Compiled successfully` | pass |
| C66 | `run walk / walk: every route, gesture and 8 captures passed` | pass |
| Build | `npm run build` | pass |
| Build | `npm run lint` | pass |
| Build | `npm test` | pass |

## Output

`Run ui` - exit 0

```
 ✓ src/app/__tests__/admin-mobile-first.test.ts > admin quality > keeps visible copy free of raw enums, emoji and raw palette values 12ms
 ✓ src/app/__tests__/admin-mobile-first.test.ts > admin quality > keeps Outfit and reduced-motion support global 1ms
 ✓ src/app/__tests__/grade-page.test.ts > Agenda failure states > keeps the agenda error and retry distinct from the empty list 33ms

 Test Files  14 passed (14)
      Tests  62 passed (62)
   Start at  08:00:00
   Duration  3.50s (import 82%, transform 8%, tests 8%, worker 2%)

    Isolate  14 workers spawned · ~460ms startup each (spawn + environment, per file)
             at least ~460ms faster with isolate: false — reuses workers across files instead of one per file

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run services` - exit 0

```
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > reserves the credit and links it to the booking 385ms
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > recusa remover o plano de aluna com vinculos fixos ativos (PLIM-06) 200ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > requires a valid credit for a makeup booking 630ms
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > edita o plano livremente sem vinculos fixos ativos (PLIM-07) 719ms
 ✓ src/modules/bookings/services/__tests__/bookings.int.test.ts > bookings > records audit data 303ms
 ✓ src/modules/students/services/__tests__/students.int.test.ts > students services > perfil deixa de listar o fixo encerrado no proprio dia (FIX-06) 317ms

 Test Files  5 passed (5)
      Tests  60 passed (60)
   Start at  08:00:08
   Duration  34.91s (tests 87%, import 12%, transform 1%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run domain` - exit 0

```
 ✓ src/modules/credits/domain/__tests__/labels.test.ts > credit labels > maps every credit status, source and transaction to its label 3ms
 ✓ src/modules/credits/domain/__tests__/labels.test.ts > credit labels > labels the effective status with cancellation and use taking precedence 1ms
 ✓ src/modules/students/domain/__tests__/list.test.ts > student list > filters by name or phone and sorts pending first 18ms
 ✓ src/modules/students/domain/__tests__/list.test.ts > student list > parses canonical and legacy URL params with an active-plan allowlist 1ms
 ✓ src/modules/students/domain/__tests__/list.test.ts > student list > falls back safely for malformed status, plan and repeated params 0ms
 ✓ src/modules/credits/domain/__tests__/credit-actions.test.ts > credit actions > offers actions only for accepted states and requires confirmation for cancellation 9ms

 Test Files  10 passed (10)
      Tests  30 passed (30)
   Start at  08:00:47
   Duration  1.54s (import 83%, transform 8%, tests 5%, worker 3%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run brand` - exit 0

```
 ✓ src/app/__tests__/brand-copy.test.ts > voice > bans the forbidden vocabulary 261ms
 ✓ src/app/__tests__/brand-copy.test.ts > voice > bans the vacancy shortcuts 153ms
 ✓ src/app/__tests__/brand-copy.test.ts > voice > keeps humor out of error and deadline copy 2ms
 ✓ src/app/__tests__/brand-copy.test.ts > voice > writes Brazilian Portuguese without emojis 1ms
 ✓ src/app/__tests__/brand-copy.test.ts > voice > addresses the reader as voce and keeps sentence case 9ms
 ✓ src/app/__tests__/brand-copy.test.ts > sweep > keeps zero PRD palette variables or hex literals in src 245ms

 Test Files  4 passed (4)
      Tests  21 passed (21)
   Start at  08:00:53
   Duration  1.50s (tests 63%, import 25%, transform 7%, worker 5%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run build` - exit 0

```
> plataforma-yoguese@0.1.0 test
> vitest run


 RUN  v5.1.0 C:/Users/leona/projects/plataforma-yoguese


 Test Files  83 passed (83)
      Tests  535 passed (535)
   Start at  08:02:03
   Duration  327.52s (tests 87%, import 13%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run walk` - exit 0

```
PASS admin sem sessão redireciona para login: /feriados - http://localhost:3005/login
PASS admin sem sessão redireciona para login: /alunos/5b586da6-1111-462c-a7ec-06914995f2bb - http://localhost:3005/login
PASS admin sem sessão redireciona para login: /experimentais/22204e7a-1fd9-4c5c-a767-fb9c616269f9 - http://localhost:3005/login
PASS admin sem sessão redireciona para login: /grade - http://localhost:3005/login
PASS captura agenda-mobile existe em 390x844 - 390x844
PASS captura occurrence-mobile existe em 390x844 - 390x844
PASS captura students-mobile existe em 390x844 - 390x844
PASS captura experimentals-mobile existe em 390x844 - 390x844
PASS captura more-mobile existe em 390x844 - 390x844
PASS captura agenda-desktop existe em 1280x900 - 1280x900
PASS captura students-desktop existe em 1280x900 - 1280x900
PASS captura credits-desktop existe em 1280x900 - 1280x900
PASS shell sem pageerror
shell walk: 341/341 assertions passed
walk: every route, gesture and 8 captures passed
```
