# Private profiles: sign-up done carefully

## 5-minute revision card

**Key rules**

- **Everything stays on this computer**: the profiles are in the same SQLite file as the avatars. No photo is stored in a profile; it only **links the avatar** by its id.
- **Validate in one place** and answer with **every problem by field** (`{"birth_date": "...", "age_range": "..."}`), so the page shows each next to its question.
- Age is worked out from the birth date on the server, and **under 18** gets its own error code (`under_18`).
- No accounts yet: sign-up returns a **random key** once; the server stores only its **sha256 hash** and compares in **constant time** (`hmac.compare_digest`).
- Others see only the **public part** (name, age, gender, city, intent, languages, interests, avatar), built from an **allow-list**. Sensitive fields are **off** unless the person turns them on. No field rates looks.

**3 gotchas**

- `today.year - birth.year` alone: wrong for everyone whose birthday is later this year.
- `==` to compare secrets: the time it takes leaks how many characters matched.
- Removing private fields from a full record (a deny-list): the next field someone adds leaks.

**3 interview one-liners**

- *Why store a hash of the key?* A stolen database does not give working keys.
- *Why constant-time comparison?* So response times do not reveal a secret one character at a time.
- *Allow-list or deny-list for what others see?* Allow-list: new fields are private by default.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **cloakroom ticket**. You get a ticket (the key) when you leave your coat; the cloakroom keeps only a stub (the hash) that matches it. Anyone can see the coats on the rail from a distance (the public part); only the ticket gets you the pockets.

## How THREE-DIMENSION does it

PR #43 (24 Dec, `8ce9bb6` "Dating profiles: local sign-up and profile screens, step 1 of avatar-first dating") and PR #46 (show the Dealbreaker note when picked, start a new sign-up at question 1, keep the saved message in view). The README is clear about scope: *for a test with friends on this computer... Nothing goes online.*

```text
backend/app/dating.py          ProfileIn and SignUp (Pydantic), validate(p, today), POST /api/dating/profiles (consent first),
                               GET/PUT/DELETE /api/dating/profiles/{id} with the x-profile-key header
backend/app/dating_options.py  genders, intents, values and lifestyle questions with their answers, interests, cities, limits
backend/app/db.py              DATING_SCHEMA: users (key_hash, consent_at, birth_date), dating_profiles, profile_answers (sensitive flag)
frontend/src/dating/           the sign-up steps and the profile screen
backend/tests/test_dating.py   every rule, with a fixed "today"
```

Each values question stores the person's answer, **the answers they accept from a partner**, and **how much it matters**, kept in their own table so a later matching step can read them without the rest of the profile.

Notice `validate(p, today)`: **today is a parameter**. The tests pass a fixed date, so "18 tomorrow" is a test that never starts failing next year.

## The order of checks at sign-up

```text
consent ticked?            no  -> 400 consent_required (nothing else is looked at)
validate(...)              problems -> 422 under_18 (only that) or 422 invalid_profile with every field
avatar id given?           must exist, or "That avatar does not exist (any more)."
store                      users row with key_hash and consent_at; profile; answers
answer                     {"key": "...", "profile": {...}}   the key is shown once and never again
```

## Worked example: age on a leap day

```text
born 29 Feb 2008, today 28 Feb 2026
2026 - 2008 = 18, but (2, 28) < (2, 29), so subtract 1 -> 17   refused: under 18
today 1 Mar 2026: (3, 1) < (2, 29) is false -> 18               allowed
```

Comparing `(month, day)` tuples handles every case, leap days included, without date arithmetic.

## Common mistakes

- Validating on the page only. The page helps people; the server protects data.
- One error message for everything ("Invalid profile"). People give up.
- Logging the key, or returning it again on reads.
- Keeping profiles after "delete". THREE-DIMENSION's DELETE removes the user, the profile and the answers.

## Interview questions

**1. How would you protect profiles before there are accounts?**
A random per-profile key handed to the browser once; only its hash stored; required for changes and full reads; constant-time comparison; distinct 401 and 403 errors.

**2. Why is a fast hash fine here but not for passwords?**
The key has 256 bits of randomness, so guessing is hopeless anyway. Passwords are short and chosen by people; a slow, salted hash makes guessing expensive.

**3. How do you design the data for matching later?**
Keep each answer with the accepted answers and an importance level in its own table, so matching reads only that.

**4. What makes a dating feature safe to test with friends?**
Local only, consent first, 18 and over, no photo stored, sensitive fields off by default, delete that really deletes, and a clear note that it is a test.
