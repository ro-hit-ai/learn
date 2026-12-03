# Milestone 4: deploy and review

## 5-minute revision card

**Key rules**

- Configuration through the host's environment.
- Secure cookies over HTTPS.
- Smoke test after every deploy.
- Know how to roll back.
- Write what you would improve.

**3 gotchas**

- Cookies not set because of cross-site settings.
- Database network rules blocking the host.
- Free instances sleeping during a demo.

**3 interview one-liners**

- *Smoke test?* A short check that the critical paths work after release.
- *Rollback?* Redeploy the previous known-good version.
- *Observability minimum?* Logs, health check and an error alert.

---

**Track:** Senior · **Level:** CORE. The smoke test was run against a local reference server; **no real deployment was run** while preparing this lesson.

## Mental model

Deployment is **opening night**: the smoke test is the dress check five minutes before the doors open, every night.

## Checkpoints

1. Database and API deployed with secrets set.
2. Client deployed, same origin through rewrites.
3. Smoke test passes against the live URL.
4. A review document.

## Review template

```text
What works / what is missing
Hardest problem and how you solved it
First bottleneck at 100x traffic
Security gaps you know about
Next three changes, in order
```

## Common mistakes

- - Debug mode in production.
- - No health check.
- - Manual undocumented steps.
- - Secrets reused from development.
- - Never testing the live URL.

## Interview questions

**1. How do you deploy safely?**
Automated tests, repeatable builds, environment configuration, health checks, smoke tests, and a rollback path.

**2. What would you monitor first?**
Error rate, latency, availability and saturation.

**3. Zero downtime deploys?**
Start new instances, wait for readiness, shift traffic, drain old ones.

**4. How handle database changes?**
Backward compatible migrations in steps, so old and new code both work.

**5. What did you learn?**
A specific, honest lesson with the evidence that taught it.
