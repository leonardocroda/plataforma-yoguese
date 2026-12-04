# redesign-marca proofs

**HEAD**: 37a449c
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe
**Result**: 44 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `run brand / ✓ src/app/__tests__/brand-tokens.test.ts > brand tokens > exposes every guide token with the exact` | pass |
| C2 | `run brand / ✓ src/app/__tests__/brand-tokens.test.ts > brand tokens > serves Outfit as the only font family` | pass |
| C3 | `run brand / ✓ src/app/__tests__/brand-tokens.test.ts > brand tokens > applies the paper texture only to page a` | pass |
| C4 | `run brand / ✓ src/app/__tests__/brand-copy.test.ts > sweep > keeps zero PRD palette variables or hex literals ` | pass |
| C5 | `run brand / ✓ src/modules/ui/__tests__/kit.test.ts > Button > renders the pill with the guide focus ring and t` | pass |
| C6 | `run brand / ✓ src/app/__tests__/brand-tokens.test.ts > brand tokens > disables transitions under prefers-reduc` | pass |
| C7 | `run brand / ✓ src/modules/ui/__tests__/vacancy-ducks.test.ts > VacancyDucks > renders eight ducks for one turm` | pass |
| C8 | `run brand / ✓ src/modules/ui/__tests__/vacancy-ducks.test.ts > VacancyDucks > paints the five guide states` | pass |
| C9 | `run brand / ✓ src/app/__tests__/brand-copy.test.ts > voice > bans the vacancy shortcuts` | pass |
| C10 | `run brand / ✓ src/modules/ui/__tests__/vacancy-ducks.test.ts > VacancyDucks > announces the free-count label w` | pass |
| C11 | `run brand / ✓ src/modules/ui/__tests__/vacancy-ducks.test.ts > VacancyDucks > renders the xs, sm, md and lg si` | pass |
| C12 | `run brand / ✓ src/modules/ui/__tests__/vacancy-ducks.test.ts > VacancyDucks > paints only the person's own duc` | pass |
| C13 | `browser captures/home.running.png` | pass |
| C14 | `browser captures/home.running.png` | pass |
| C15 | `walk - click "Agendar aula experimental" on / and the browser lands on /experimental` | pass (Walked) |
| C16 | `walk - with every future occurrence cancelled the home renders the guide empty pattern and no duck row` | pass (Walked) |
| C17 | `walk - the home shell ships the guide loading text ("Respirando fundo…") before the list arrives` | pass (Walked) |
| C18 | `browser captures/home-390.running.png` | pass |
| C19 | `browser captures/experimental.running.png` | pass |
| C20 | `walk - choose an occurrence and the option shows the pressed peach background plus one own duck` | pass (Walked) |
| C21 | `browser captures/experimental.running.png` | pass |
| C22 | `browser captures/experimental-confirm.running.png` | pass |
| C23 | `walk - submit a phone with a prior request and the guide sentence appears under the phone field` | pass (Walked) |
| C24 | `walk - type "11 9123" and the guide sentence replaces the help text while the button stays disabled` | pass (Walked) |
| C25 | `walk - submit with a slow network and the button stays disabled until the confirmation arrives` | pass (Walked) |
| C26 | `browser captures/grade.running.png` | pass |
| C27 | `browser captures/admin-shell.running.png` | pass |
| C28 | `browser captures/grade-panel.running.png` | pass |
| C29 | `walk - reserve a student on /grade and the black pill names the turma and carries its duck` | pass (Walked) |
| C30 | `walk - reserve the same student twice and the failure appears as plain error text` | pass (Walked) |
| C31 | `walk - at 1280px the grade renders without horizontal overflow (the capture shows the 1440 layout)` | pass (Walked) |
| C32 | `browser captures/login.running.png` | pass |
| C33 | `browser captures/login-error.running.png` | pass |
| C34 | `walk - sign in with the seeded admin and /grade renders` | pass (Walked) |
| C35 | `run brand / ✓ src/app/__tests__/brand-copy.test.ts > voice > uses the fixed vocabulary of the guide` | pass |
| C36 | `run brand / ✓ src/app/__tests__/brand-copy.test.ts > voice > bans the forbidden vocabulary` | pass |
| C37 | `run brand / ✓ src/app/__tests__/brand-copy.test.ts > voice > keeps humor out of error and deadline copy` | pass |
| C38 | `run brand / ✓ src/app/__tests__/brand-copy.test.ts > voice > writes Brazilian Portuguese without emojis` | pass |
| C39 | `run build / ✓ Compiled successfully` | pass |
| C40 | `run brand / ✓ src/app/__tests__/brand-font.test.ts > brand font > serves Outfit as the latin subset with the g` | pass |
| C41 | `run brand / ✓ src/modules/ui/__tests__/vacancy-ducks.test.ts > VacancyDucks > keeps every kind visible when th` | pass |
| Build | `npm run build` | pass |
| Build | `npm run lint` | pass |
| Build | `npm test` | pass |

## Output

`Run brand` - exit 0

```
 ✓ src/app/__tests__/brand-copy.test.ts > voice > bans the forbidden vocabulary 185ms
 ✓ src/app/__tests__/brand-copy.test.ts > voice > bans the vacancy shortcuts 131ms
 ✓ src/app/__tests__/brand-copy.test.ts > voice > keeps humor out of error and deadline copy 2ms
 ✓ src/app/__tests__/brand-copy.test.ts > voice > writes Brazilian Portuguese without emojis 1ms
 ✓ src/app/__tests__/brand-copy.test.ts > voice > addresses the reader as voce and keeps sentence case 12ms
 ✓ src/app/__tests__/brand-copy.test.ts > sweep > keeps zero PRD palette variables or hex literals in src 202ms

 Test Files  5 passed (5)
      Tests  25 passed (25)
   Start at  05:53:52
   Duration  1.21s (tests 53%, import 32%, transform 9%, worker 7%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

`Run build` - exit 0

```
> plataforma-yoguese@0.1.0 test
> vitest run


 RUN  v5.1.0 C:/Users/leona/projects/plataforma-yoguese


 Test Files  58 passed (58)
      Tests  363 passed (363)
   Start at  05:55:05
   Duration  403.02s (tests 84%, import 16%)

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```
