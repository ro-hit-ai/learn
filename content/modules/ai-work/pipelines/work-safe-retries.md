# Safe retries: twice is the same as once

## 5-minute revision card

**Key rules**

- After a timeout you **don't know** whether it worked. That's the whole problem.
- **Idempotent** means: doing it twice has the same effect as doing it once.
- Give each action a key that comes from the matter itself, `invoice-1042`, and not from chance or from the clock.
- Retry only what can get better: timeouts, "too many requests", server errors. Wrong input stays wrong.
- Data and message belong together: write both in one transaction, and send later (*outbox*).

**3 gotchas**

- A new random key for each attempt. Then there's no protection at all.
- Retries on three levels: 3 × 3 × 3 are 27 calls to a service that's already on its knees.
- First "remember that it's done", then do it. A crash in between, and it never happens.

**3 interview one-liners**

- *What is idempotency good for?* It lets me repeat things without thinking, and repeating is the simplest way to deal with failures.
- *Exactly once?* The delivery is at least once. The effect is once, because the receiver recognises repeats.
- *What's an outbox?* A table with messages still to be sent, filled in the same transaction as the data.

---

**Track:** AI Engineer · **Working as an AI engineer (optional)**.

## Mental model

The **button for the lift**. You press it, nothing happens, you press again. Nobody has ever got two lifts because of that. Now think of a button that orders a pizza. The display hangs, you press again, and two pizzas arrive. Your job is to turn pizza buttons into lift buttons.

## You don't know what happened

```text
you ──"pay 27 euros"──> bank      1. the request got lost            -> not paid
you <────"done"──────── bank      2. the answer got lost             -> paid!
                                  3. the bank is just slow           -> will be paid in a moment
```

From your side, all three look the same: a timeout. If you don't repeat, it's wrong in the first case. If you do, it's wrong in the other two, unless the bank recognises the second request.

## Three ways to make something repeatable

1. **Set, don't add.** "Set the stock to 7" can run ten times. "Take one away" can't.
2. **Write with a key.** `INSERT ... ON CONFLICT DO NOTHING`: the second time, nothing happens.
3. **Give the key to the other side.** Many payment services accept an *idempotency key* and return the first result for a second request.

**A good key** describes the matter: `refund-order-1042`. A bad one: a new `uuid4()` inside the retry loop, or the time.

With AI there's a special trap: a model gives a different text in the second attempt. So don't build the key from the model's text. Store the first answer under the key of the job, and use it again. That also saves the money for the second call.

## Which errors, and how long to wait?

| Error | Repeat? |
|---|---|
| timeout, connection lost, 500, 503 | yes, if it's idempotent |
| 429, too many requests | yes, and wait as long as `Retry-After` says |
| 400, 401, 403, 404, 422 | no. It'll be the same the next time |
| the model returned broken JSON | once or twice, with the error in the prompt |

The waiting time doubles with each attempt, with some chance in it, as in "Errors, limits and retries" in the LLM module. For jobs in a queue, the pauses may be long: 1 minute, 5 minutes, 1 hour. No user is watching.

## Worked example: data and message together

An order is stored and a mail has to go out. Two systems, and a crash may come at any point.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE orders (id INTEGER PRIMARY KEY, item TEXT);
CREATE TABLE outbox (key TEXT PRIMARY KEY, text TEXT, sent INTEGER DEFAULT 0);
""")


def place_order(order_id, item, crash=False):
    with db:                                    # both rows, or none
        db.execute("INSERT INTO orders VALUES (?, ?)", (order_id, item))
        if crash:
            raise RuntimeError("power cut")
        db.execute("INSERT INTO outbox (key, text) VALUES (?, ?)", (f"order-{order_id}", f"Your {item} is on its way."))


def send_waiting(mail_service, crash_before_note=False):
    for key, text in db.execute("SELECT key, text FROM outbox WHERE sent = 0 ORDER BY key").fetchall():
        mail_service(key, text)
        if crash_before_note:
            return                              # sent, but not noted
        with db:
            db.execute("UPDATE outbox SET sent = 1 WHERE key = ?", (key,))


delivered = {}


def mail_service(key, text):
    """The receiver knows the key, so a second try changes nothing."""
    print("  asked to send", key, "| new" if key not in delivered else "| already sent, ignored")
    delivered.setdefault(key, text)


try:
    place_order(1, "bell", crash=True)
except RuntimeError:
    pass
place_order(2, "lamp")
print("orders:", db.execute("SELECT id FROM orders").fetchall())
send_waiting(mail_service, crash_before_note=True)
send_waiting(mail_service)
send_waiting(mail_service)
print("mails:", list(delivered))
```

```text
orders: [(2,)]
  asked to send order-2 | new
  asked to send order-2 | already sent, ignored
mails: ['order-2']
```

- **Order 1 doesn't exist at all**, not even half of it. Without the transaction there'd be an order that nobody hears about.
- **Order 2 was sent twice and arrived once.** That's what "at least once, with an effect of once" looks like.
- **First send, then note it.** The other way round, a crash would lose the mail without anybody noticing. Doubled is something you can recognise. Lost isn't.

If the mail service doesn't know keys, a small gap remains: in rare cases a mail goes out twice. For a mail that's acceptable. For money, choose a service that knows keys.

## Several steps in one job

Reading, splitting, embedding, storing: if step 4 fails, you don't want to pay for step 3 again. So save the result of each expensive step under a key such as `embed:<hash of the text>`. On the second run it finds what's there. This is also called a *checkpoint*.

## Common mistakes

- Retrying everything, also a wrong password.
- Repeating inside the library, in your code and in the queue. Choose **one** level.
- Testing only the way without errors. Build a fake service that takes the request and then "loses" the answer.
- Keeping keys for only a day, although jobs may be repeated after a week.

## Interview questions

**1. A payment ran into a timeout. What do you do?**
I repeat it with the same key. If the service doesn't support that, I first ask for the state of the payment. I never simply send it again.

**2. Is DELETE idempotent?**
In its effect, yes: afterwards it's gone. The second answer may be 404, and my code should treat that as success.

**3. What's wrong with "check whether it exists, then insert"?**
Two workers can check at the same time, and both see nothing. A unique key in the database decides it safely.

**4. How do you test this?**
I run each job twice and compare the state. And I let it crash after every step, once each, and start it again.

**5. An agent calls tools. What does this mean for it?**
Every tool that changes something needs a key made by my code. The model repeats calls, and after a crash the loop may start again from an earlier point.

## Predict the output

```python
import hashlib


def key(*parts):
    return hashlib.sha256("|".join(map(str, parts)).encode()).hexdigest()[:8]


print(key("refund", 1042) == key("refund", "1042"))
print(key("a", "b|c") == key("a|b", "c"))
state = {"stock": 8}
for _ in range(3):
    state["stock"] = 7
print(state["stock"])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
True
True
7
```

The first line is what you want: number or text, it's the same matter. The second is a trap: two different matters get the same key, because the separator is in the data. `json.dumps(parts)` avoids that. And "set to 7" gives 7, however often it runs.
