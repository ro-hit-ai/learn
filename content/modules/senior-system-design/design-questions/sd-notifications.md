# Design: notification service

## 5-minute revision card

**Key rules**

- Accept quickly, deliver asynchronously.
- Check preferences and quiet hours.
- Deduplicate by event and recipient.
- Separate queues per channel and priority.
- Handle provider limits and failures.

**3 gotchas**

- One slow provider blocking all channels.
- Sending twice after a retry.
- Marketing traffic delaying security codes.

**3 interview one-liners**

- *Why per-channel queues?* Isolation.
- *Digest?* Grouping many events into one message.
- *Provider fallback?* A second sender when the first fails.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **mailroom**: sorts requests by urgency and type, checks who asked not to be disturbed, hands each to the right courier and tracks failures.

## Requirements

Services request notifications; channels email, SMS, push; preferences; templates; retries; status.

## Estimates

```js
const daily = 30_000_000;
console.log(Math.round(daily / 86400), Math.round((daily / 86400) * 10));   // -> 347 3472
```

About 350 a second on average; campaigns can be ten times that.

## Architecture

```text
services -> API -> validate, dedupe -> preference check -> template
                                            |
               +----------------------------+------------------+
               v                  v                            v
        queue: push        queue: email                 queue: sms (high/low)
               v                  v                            v
           workers -> provider (retry, rate limit) -> status store
```

## Delivery

At least once, with a key (event, user, channel) to avoid duplicates. Provider webhooks update delivered or bounced.

## Fatigue

Per-user limits, quiet hours, digests; security messages bypass marketing rules.

## Common mistakes

- - Rendering templates with unescaped user data.
- - No unsubscribe.
- - Retrying permanent failures.
- - Ignoring time zones.
- - No visibility into drops.

## Interview questions

**1. How do you prevent duplicates?**
An idempotency record per event, user and channel, set before sending, with provider idempotency where offered.

**2. How prioritise one-time codes?**
Separate high-priority queues and capacity.

**3. A provider is down: what happens?**
Retry with backoff, open a breaker, switch provider for critical channels, queue the rest.

**4. Where are preferences applied?**
Centrally before enqueueing to channels, and re-checked for delayed sends.

**5. What do you measure?**
Send latency by priority, failures, bounces and opt-outs.
