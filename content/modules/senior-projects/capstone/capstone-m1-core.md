# Milestone 1: build the core

## 5-minute revision card

**Key rules**

- End-to-end slice before breadth.
- Contract first.
- Ownership on every query.
- Validate everything.
- Demo it at the end.

**3 gotchas**

- Polishing UI before the API works.
- Resource ids not matching the response key in config.
- Skipping error states.

**3 interview one-liners**

- *First slice?* Create and list one item as a logged-in user.
- *How is the contract checked?* By the config-driven acceptance test.
- *When refactor?* After tests exist.

---

**Track:** Senior · **Level:** CORE.

## Mental model

Build a **thin pipe all the way through** before widening any part of it.

## Checkpoints

1. Health and auth.
2. Core resource CRUD with validation.
3. Ownership.
4. A minimal client for the main action.

## Common mistakes

- - Horizontal layers with nothing usable.
- - No seed data.
- - Ignoring empty states.
- - Large uncommitted changes.
- - Leaving secrets in code.

## Interview questions

**1. Why build vertically?**
It exposes integration problems early and always leaves something demonstrable.

**2. How did you structure the server?**
Routes, handlers, services and models, with central validation and errors.

**3. What was the hardest modelling decision?**
Explain the alternatives and why you chose.

**4. How do you handle errors in the client?**
Consistent states with retry and messages from the API.

**5. What would you refactor?**
Name a concrete weakness and a plan.
