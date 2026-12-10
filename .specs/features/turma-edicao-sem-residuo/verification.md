# Turma Edição Sem Resíduo verification

**Verdict**: PASS
**Proofs**: `proofs.md` at 0ab0031
**Verifier**: independent sub-agent (author != verifier)

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `sessions.int.test.ts` `schedule edit deletes the empty future occurrence of the old schedule` (line 239, integration) | yes - asserts the slot has zero `class_sessions` rows, `removedOccurrences = 2` and `cancelledOccurrences = 0` |
| C2 | `sessions.int.test.ts` `schedule edit keeps the old occurrence that has a booking` (line 265, integration) | yes - asserts the same session id survives as `CANCELADA`, the booking row survives as `CANCELADA`, `removedOccurrences = 0` and `cancelledOccurrences = 1` |
| C3 | `sessions.int.test.ts` `schedule edit keeps the old occurrence that has a studio credit` (line 301, integration) | yes - asserts the session survives as `CANCELADA`, both studio credits survive and point at its id, `removedOccurrences = 0` |
| C4 | `sessions.int.test.ts` `schedule edit keeps the old occurrence of an approved experimental` (line 340, integration) | yes - asserts the session survives as `CANCELADA`, the experimental row survives with its `classSessionId`, `removedOccurrences = 0` |
| C5 | `sessions.int.test.ts` `schedule edit keeps the old occurrence referenced by a reschedule` (line 370, integration) | yes - asserts both old sessions survive as `CANCELADA`, the reschedule row survives, `removedOccurrences = 0` |
| C6 | `sessions.int.test.ts` `schedule edit cleaning never deletes bookings, credits, experimentals or reschedules` (line 409, integration) | yes - one date per link kind plus one empty date: asserts all four record kinds survive, the four linked dates remain and only the empty date is removed |
| C7 | `sessions.int.test.ts` `schedule edit never deletes a past occurrence of the old schedule` (line 495, integration) | yes - past `CANCELADA` and past `AGENDADA` dates both survive, `removedOccurrences = 0` and `cancelledOccurrences = 0` |
| C8 | `sessions.int.test.ts` `schedule edit deletes the empty blocked occurrence without studio credits` (line 527, integration) | yes - asserts zero session rows, zero credit rows, `removedOccurrences = 1` and `grantedCredits = 0` |
| C9 | `sessions.int.test.ts` `schedule edit keeps a cancelled occurrence from a previous edit` (line 552, integration) | yes - residual `CANCELADA` keeps its id and status, `removedOccurrences = 0` |
| C10 | `classes.int.test.ts` `a time-only edit keeps the empty old occurrences scheduled with the new time` (line 940, integration) | yes - after the edit the next `listOccurrences` read returns the same date `AGENDADA` at `07:00:00`, with `removedOccurrences = 1` |
| C11 | `classes.int.test.ts` `editing the weekday back recreates the deleted dates as scheduled` (line 966, integration) | yes - reading the original date after weekday 3 -> 4 -> 3 returns `AGENDADA` |
| C12 | `classes.int.test.ts` `schedule edit summary counts the removed and the kept old occurrences` (line 987, integration) | yes - a fixed student on the first date and none on the second yields `removedOccurrences = 1`, `cancelledOccurrences = 1` and `grantedCredits = 1` |
| C13 | `schedule-edit-message.test.ts` `reports removed, kept and granted credits` (line 6, unit) | yes - asserts the exact approved sentence for 2/1/3; the other two tests assert exact text for 1/1/1 and 0/0/0, so singular and plural-with-zero are fixed per number |

## Findings

None - probed an empty schedule (0 removed), six empty future occurrences (6 removed), a time-only edit recreating three dates at the new time, weekday-back recreating two dates, a session whose only history is a cancelled booking, and the message at 4/7/12 and 0/1/21; all held at HEAD.
