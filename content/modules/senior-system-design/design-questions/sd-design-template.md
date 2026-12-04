# The design template and how to use it

## 5-minute revision card

**Key rules**

- Clarify scope and scale first.
- Estimate before choosing components.
- Agree the API and data model early.
- Draw simple, then deepen where it hurts.
- Name the trade-off behind each choice.

**3 gotchas**

- Drawing boxes before knowing the requirements.
- Listing technologies without reasons.
- Running out of time before the hard part.

**3 interview one-liners**

- *First five minutes?* Requirements, scale and what is out of scope.
- *Where to go deep?* The component that carries the main risk.
- *How to finish?* Bottlenecks, failure cases and what you would do next.

---

**Track:** Senior · **Level:** CORE. Use this for every question that follows.

## Mental model

You are a **consultant**, not a contestant: ask, measure, propose, then stress-test your own proposal.

## The template

```text
1. Requirements        functional, non-functional, out of scope     5 min
2. Estimates           traffic, storage, bandwidth                  4 min
3. API and data        main calls, main entities                    6 min
4. High-level design   boxes and arrows, one request traced        10 min
5. Deep dives          the two hardest parts                       15 min
6. Failure and growth  bottlenecks, outages, next steps             5 min
```

## A first diagram almost always looks like

```text
client -> CDN / LB -> stateless services -> cache -> database
                            |
                          queue -> workers
```

Every box you add must answer a requirement.

## Saying trade-offs

"I choose X because requirement R matters more than S. It costs Y. If S became more important I would switch to Z."

```js
const minutes = [5, 4, 6, 10, 15, 5];
console.log(minutes.reduce((a, b) => a + b));   // -> 45
```

## Common mistakes

- - Silence while thinking.
- - Perfect detail in one box, nothing elsewhere.
- - Ignoring non-functional requirements.
- - Defending a choice instead of weighing it.
- - No numbers.

## Interview questions

**1. What are non-functional requirements?**
Qualities such as latency, availability, consistency, durability, security and cost.

**2. What if the interviewer gives no numbers?**
Propose reasonable ones, say they are assumptions and continue.

**3. How do you pick the deep dive?**
Choose the part where requirements and scale conflict, and check the interviewer's interest.

**4. What if you do not know a technology?**
Describe the property you need and how it could be built.

**5. How do you show seniority?**
Scoping, trade-offs, failure thinking, operability and a migration path.
