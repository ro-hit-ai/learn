# Brief and proposal: your capstone

## 5-minute revision card

**Key rules**

- Pick a problem you understand.
- Ship a thin end-to-end slice first.
- One core resource with ownership.
- Write down what you will not build.
- Every milestone ends deployable.

**3 gotchas**

- A scope that needs months.
- Starting with the hardest optional feature.
- No definition of done.

**3 interview one-liners**

- *What makes a good capstone?* Small scope, real use, and decisions you can defend.
- *MVP?* The smallest version that delivers the value.
- *Why list non-goals?* To protect the deadline.

---

**Track:** Senior · **Level:** CORE. The project is yours; the standard is fixed.

## Mental model

Treat it as a **product launch with one tester: the interviewer**. They will ask why, not just what.

## Proposal template

```text
Problem:          who has it and when
Core resource:    e.g. applications, expenses, bookings
Must have:        auth, CRUD, search, tests, deployment
Nice to have:     two items at most
Not building:     three items
Data model:       entities and relations
API:              table of routes and codes
Risks:            two, each with a mitigation
Done when:        the four milestone checks pass
```

## The contract the checks assume

Auth as in Project 1; `GET /api/health` returning `{status:'ok', db:'up'}`; your resource with list (`{items}`), create (`201 {<key>}`), `PATCH`, `DELETE 204`; other users get 404. Describe it in `capstone.config.json`.

## Ideas

Job application tracker, expense splitter, habit tracker with streaks, appointment booking.

## Do this yourself first

Write the proposal before opening your editor. Show it to someone and cut one feature.

## Common errors

| Symptom | Cause |
|---|---|
| never finished | scope too large |
| unclear in interview | no recorded decisions |
| last-week deploy panic | deploying only at the end |
| tests skipped | no time reserved |

## Common mistakes

- - Copying a tutorial project.
- - Many half features.
- - No users or use case.
- - No README.
- - Hiding what is unfinished.

## Interview questions

**1. Walk me through a project you built.**
The problem, your scope decisions, architecture, the hardest bug or trade-off, and what you would change.

**2. What did you cut and why?**
Name specific features and the constraint that drove the decision.

**3. How did you know it worked?**
Tests, monitoring, and checks against a running deployment.

**4. What would break first under load?**
Identify the likely bottleneck and how you would measure it.

**5. What security measures did you take?**
Hashing, cookies, validation, ownership checks, rate limits, secrets handling.
