# Access in the cloud: small rights, no keys

## 5-minute revision card

**Key rules**

- At the beginning **nothing** is allowed. Every right is a sentence: who may do what, with which thing.
- Give the program a **role**, and not a key in a file. The cloud then gives it short-lived access by itself.
- One role for each program. The website doesn't need the rights of the nightly job.
- `*` means: also everything that will be invented next year.
- In AWS an explicit "deny" beats every "allow". In Azure, rights from several assignments add up.

**3 gotchas**

- "Only for testing" with administrator rights. It stays that way for two years.
- A key in the repository. Programs look for these all day long, and need minutes.
- A role that may give itself more rights. Then all the other limits mean nothing.

**3 interview one-liners**

- *How does your app log in to the cloud?* With a role that belongs to the service. There's no key in the code and none in the settings.
- *Least privilege, in practice?* I start with nothing, look at which call is refused, and allow exactly that.
- *A key was published. What now?* Make it invalid, look at the logs for what it was used for, then find out how it got there.

---

**Track:** AI Engineer · **Working as an AI engineer (optional)**.

> **No account needed.** The exercises run in your browser. Names and rules were checked in the official documentation in December 2026.

## Mental model

A **hotel key card**. It opens room 214 and the gym, until Sunday at noon. It doesn't open the safe, and nobody at the desk would say: "Take the master key, it's less work." If you lose the card, they block it, and the damage is one room for a few hours. An API key in a file is a master key without a date, with the address of the hotel on it.

## A right is a sentence

In AWS it looks like this, in a *policy*:

```text
{ "Effect": "Allow",
  "Action": ["bedrock:InvokeModel"],
  "Resource": "arn:aws:bedrock:eu-central-1::foundation-model/THE-MODEL-I-USE" }
```

Read it aloud: "Allowed: to call a model. Only this one." The three questions are the same in every cloud: **who, what, on what**.

In Azure you assign a ready-made or your own **role** (what) to an **identity** (who) for a **scope** (on what): a single resource, a group or everything. Always choose the smallest scope that works.

## Worked example: who may do what?

A small model of the rule in AWS, for rights that are attached to a role. The real one has more parts, but this is the core.

```python
from fnmatch import fnmatchcase


def allowed(policy, action, resource):
    """No sentence fits: no. A deny fits: no. Otherwise yes."""
    effects = {s["effect"] for s in policy
               if any(fnmatchcase(action, a) for a in s["actions"]) and fnmatchcase(resource, s["resource"])}
    return "allow" in effects and "deny" not in effects


website = [
    {"effect": "allow", "actions": ["files:Read*"], "resource": "uploads/*"},
    {"effect": "allow", "actions": ["model:Call"], "resource": "small-model"},
    {"effect": "deny", "actions": ["*"], "resource": "uploads/private/*"},
]
for action, resource in [("files:Read", "uploads/a.pdf"), ("files:Read", "uploads/private/b.pdf"),
                         ("files:Delete", "uploads/a.pdf"), ("model:Call", "big-model")]:
    print(allowed(website, action, resource), action, resource)
```

```text
True files:Read uploads/a.pdf
False files:Read uploads/private/b.pdf
False files:Delete uploads/a.pdf
False model:Call big-model
```

- **Deleting isn't forbidden anywhere, and still it doesn't work.** What isn't allowed isn't possible.
- **The deny wins**, although the first sentence fits as well. In which order they stand doesn't matter.
- **The big model is refused.** So a mistake in the code can't suddenly become twenty times as expensive.

## A role in place of a key

| | Key in a file | Role of the service |
|---|---|---|
| Valid | until somebody thinks of it | often minutes to hours, renewed by itself |
| Can end up in Git | yes | no, there's nothing to copy into it |
| If somebody leaves | who still has it? | nothing to do |
| On your laptop | simple | log in once with your own account |

How it's called: *IAM role* in AWS, *managed identity* in Azure. The official libraries find the login by themselves. That's why there's no key in the example of the last lesson.

**For GitHub Actions** there's the same idea, called *OpenID Connect*: the cloud trusts this one repository, and gives each run a short-lived token. So there's no cloud key in the GitHub settings either.

**And keys that you can't avoid**, for a service outside? They belong in a secret store of the cloud. The role may read exactly this one.

## For an AI app: the list of rights

| Program | Needs | Doesn't need |
|---|---|---|
| website | call one model, read the index, write a job | read all uploads, delete anything |
| worker | read uploads, write the index | users and rights |
| you, during the day | read logs | the customers' texts, normally |
| the agent's tools | exactly what the tool does | the rights of the worker that it runs in |

The last line is easily forgotten. A tool runs with the rights of its program. If the worker may delete, then in the worst case so can a text that fools the model. A separate small program with its own role solves that.

## Finding the smallest right

1. Start with nothing.
2. Run the program in a test account. Read the error: it names the missing right.
3. Allow this one, for this one resource. Again.
4. After a few weeks, look at which rights were never used, and take them away. The clouds have reports for this.

It takes an hour. With `*` it takes a minute, and you pay for the rest later.

## Common mistakes

- One account for test and production. Separate accounts are the strongest wall there is.
- Working every day as the main administrator. Protect that login with a second factor and put it away.
- Sharing a login within the team. Then nobody knows who it was.
- Rights that only one person understands. Keep them as files in the repository, with a review.

## Interview questions

**1. What's the difference between authentication and authorisation?**
The first asks who you are, the second what you may do. An app can know exactly who somebody is and still have to say no.

**2. Your app gets "access denied". What do you do?**
I read which action on which resource is missing, and ask whether it's right that the app wants that. Then I allow exactly this one. I don't try it with administrator rights "to see if it's that".

**3. Why isn't a secret in an environment variable enough?**
It's better than in the code. But it's long-lived, appears in error reports and in the settings page, and many people can read it. A role has nothing to steal that lasts.

**4. How do you limit what a stolen access can do?**
Small rights, separate accounts, short validity, limits for costs, and an alarm for unusual use. So one stolen card opens one room.

**5. How would you check the rights of an existing app?**
First search for `*`. Then: who may change rights, who may delete, who may read secrets? Then the rights that haven't been used for 90 days.

## Predict the output

```python
from fnmatch import fnmatchcase

for pattern in ["files:Read*", "files:*", "*"]:
    print([a for a in ["files:Read", "files:ReadSecret", "files:Delete", "rights:Change"] if fnmatchcase(a, pattern)])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
['files:Read', 'files:ReadSecret']
['files:Read', 'files:ReadSecret', 'files:Delete']
['files:Read', 'files:ReadSecret', 'files:Delete', 'rights:Change']
```

`files:Read*` was meant to be careful, and it also allows `files:ReadSecret`. The last pattern even allows changing the rights themselves. Look at every star and ask what else fits it.
