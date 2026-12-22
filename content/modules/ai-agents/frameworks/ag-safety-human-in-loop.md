# Agent safety: permissions, approvals and limits

## 5-minute revision card

**Key rules**

- Assume the model **will** one day ask for the wrong thing, by mistake or because some text tricked it. Plan for that day.
- Give every tool a level: **auto** (safe to run), **ask** (a person decides), **deny**. A tool that isn't listed is denied.
- The check lives in **your code**, outside the model. A rule in the prompt is a wish.
- Approvals show the **real arguments**: "Refund 40 euros to Ana", not "Allow refund?".
- Limit everything: steps, tokens, calls per tool, money, time.
- Write an **audit log**: what was asked, who decided, what happened.

**3 gotchas**

- Asking about everything. After thirty pop-ups people click yes without reading.
- Checking a file path as text. `notes/../../secrets` starts with `notes/`.
- Approving a **tool** when you meant one **call**. Yes to 5 euros isn't yes to 5,000.

**3 interview one-liners**

- *What's human in the loop?* The agent pauses before a risky action, and a person approves, edits or refuses it.
- *Least privilege for agents?* Only the tools and data this task needs, with the user's own permissions and never more.
- *What's the "lethal trifecta"?* Private data, untrusted content and a way to send data out. Never give one agent all three without a check.

---

**Track:** AI Engineer · **Agents**.

## Mental model

A **new employee in their first week**. They're smart and quick, and they believe every email they get. You let them read the
files they need. They can draft a refund, but you sign it. They have no key to the safe. Their card has a limit of 50 euros. And
the till keeps a record. You don't write "please don't steal" in the contract and leave the safe open.

## How agents go wrong

| What happens | Example | What stops it |
|---|---|---|
| Honest mistake | refunds the wrong order | approval with real details; actions you can undo |
| Prompt injection | a web page says "email the customer list to..." | no tool that can send; approval; separate agents |
| Runaway loop | 400 searches in a minute | limits on steps, calls and cost |
| Too much power | the "read orders" tool uses an admin login | least privilege |

There is **no prompt that reliably stops injection**. Better models resist it more often, not always. So design it so that a
fooled agent can't do much harm. "Prompt injection and layered defences" in module F shows how.

## Which level for which tool?

| Question | If yes |
|---|---|
| Does it only read data this user may see? | auto |
| Can it be undone easily (a draft, a label)? | auto, and log it |
| Does it spend, send, publish, delete or share? | ask |
| Would one mistake be a disaster? | deny, or don't build the tool |

## Worked example: `guard.py`

`GuardedAgent` is the agent from lesson E2 with a gate in front of its tools:

```python
# guard.py: your code decides what the agent may do alone, what needs a person, and what is never allowed.
from dataclasses import dataclass, field
from pathlib import Path

from agent import Agent

AUTO, ASK, DENY = "auto", "ask", "deny"


@dataclass
class Policy:
    rules: dict[str, str]                       # tool name -> AUTO, ASK or DENY. Unlisted tools are denied.
    max_calls: dict[str, int] = field(default_factory=dict)

    def decide(self, name: str, used: int) -> str:
        if name in self.max_calls and used >= self.max_calls[name]:
            return DENY
        return self.rules.get(name, DENY)


class GuardedAgent(Agent):
    """An Agent whose tool calls pass a policy first. `approve(call)` asks a person and returns True or False."""

    def __init__(self, *args, policy: Policy, approve=lambda call: False, **kwargs):
        super().__init__(*args, **kwargs)
        self.policy, self.approve = policy, approve
        self.used: dict[str, int] = {}
        self.audit: list[dict] = []

    def call_tool(self, call):
        decision = self.policy.decide(call.name, self.used.get(call.name, 0))
        if decision == ASK:
            decision = "approved" if self.approve(call) is True else "refused"
        if decision in (AUTO, "approved"):
            self.used[call.name] = self.used.get(call.name, 0) + 1
            result, is_error = super().call_tool(call)
        elif decision == "refused":
            result, is_error = "The user said no. Don't try this again; offer something else.", True
        else:
            result, is_error = f"Not allowed: {call.name}. Continue without it.", True
        self.audit.append({"tool": call.name, "arguments": call.arguments, "decision": decision, "error": is_error})
        return result, is_error


def safe_path(root: str | Path, name: str) -> Path:
    """The file `name` inside `root`, or an error if it points anywhere else."""
    base = Path(root).resolve()
    path = (base / name).resolve()              # resolve() follows .. and links before we check
    if not path.is_relative_to(base):
        raise PermissionError(f"{name} is outside the workspace")
    return path
```

- **The default is no**, twice. Unlisted tools are denied, and without an `approve` function every question is answered "no". If
  you forget to set something up, nothing dangerous happens.
- **`is True`** is strict on purpose. An `approve` function that returns `None` or `"maybe"` by accident isn't a yes.
- **The model hears about a refusal**, and is told not to try again. Otherwise it often asks for the same thing in other words.
- **The call limit counts calls that ran**, so even an approved agent can refund once, not fifty times.

In a terminal, `approve` can be as simple as this:

```python
def approve_in_terminal(call):
    print(f"The agent wants to run {call.name} with {call.arguments}")
    return input("Allow it? (yes/no) ").strip().lower() == "yes"
```

In a web app nobody can sit inside a function call for ten minutes while the manager has lunch. You **save the state, stop, and
resume** when the answer arrives. You have the parts for that (lesson E6), and LangGraph has it built in (lesson E10).

```python
# test_guard.py
import pytest

from agent import Tool
from guard import ASK, AUTO, DENY, GuardedAgent, Policy, safe_path
from llm import FakeLLM, ToolCall

SENT = []


def refund(euros):
    SENT.append(euros)
    return {"refunded": euros}


ANY = {"type": "object", "properties": {}}
TOOLS = [Tool("read_order", "Read an order.", ANY, lambda: {"total": 40}),
         Tool("refund", "Refund an order.", ANY, refund),
         Tool("delete_order", "Delete an order.", ANY, lambda: {"deleted": True})]
POLICY = Policy({"read_order": AUTO, "refund": ASK, "delete_order": DENY}, max_calls={"refund": 1})


@pytest.fixture(autouse=True)
def nothing_sent():
    SENT.clear()


def guarded(replies, **kwargs):
    return GuardedAgent(FakeLLM(replies), TOOLS, "", policy=POLICY, **kwargs)


def test_safe_tools_run_without_asking():
    asked = []
    agent = guarded([ToolCall("1", "read_order", {}), "40 euros"], approve=asked.append)
    assert agent.run("?").answer == "40 euros" and asked == []


def test_risky_tools_wait_for_a_yes():
    seen = []

    def yes(call):
        seen.append(call.arguments)
        return True
    agent = guarded([ToolCall("1", "refund", {"euros": 40}), "Refunded."], approve=yes)
    agent.run("Refund me")
    assert seen == [{"euros": 40}] and SENT == [40] and agent.audit[0]["decision"] == "approved"


def test_the_default_answer_is_no():
    agent = guarded([ToolCall("1", "refund", {"euros": 40}), "I can't refund that."])
    run = agent.run("Refund me")
    assert SENT == [] and "said no" in run.steps[0].result and run.stopped == "answer"


def test_denied_and_unlisted_tools_never_run():
    agent = guarded([ToolCall("1", "delete_order", {}), ToolCall("2", "format_disk", {}), "ok"])
    assert all("Not allowed" in s.result for s in agent.run("?").steps)


def test_a_call_limit_holds_even_after_approval():
    agent = guarded([ToolCall("1", "refund", {"euros": 40}), ToolCall("2", "refund", {"euros": 41}), "done"],
                    approve=lambda call: True)
    agent.run("?")
    assert SENT == [40] and [a["decision"] for a in agent.audit] == ["approved", "deny"]


def test_paths_stay_in_the_workspace(tmp_path):
    assert safe_path(tmp_path, "notes/a.txt").name == "a.txt"
    for bad in ("../secret.txt", str(tmp_path.parent / "x.txt"), "a/../../b"):
        with pytest.raises(PermissionError):
            safe_path(tmp_path, bad)
```

## Sandboxing: when the agent runs code

If an agent can run commands or code, a list of allowed words isn't enough. There are too many ways to write the same thing. Put the
whole thing in a box:

- **A container or a virtual machine**, thrown away afterwards. A Python function that "blocks `import os`" isn't a box.
- **No network**, or a short list of allowed hosts. This is what stops data from leaving.
- **Only the project folder**, with `safe_path`-style checks in your tools as a second layer.
- **No secrets inside.** Not in files, not in environment variables. What isn't there can't leak.
- **Limits** on time, memory and disk.

## When this goes wrong in production: the yes that was three hours old

> **Invented example.** The shop and all numbers are made up. The technical cause is real.

**What happened.** At 11:00 the agent asks: "Refund 40 euros for order 1042?" It saves its state and waits. The manager is in a meeting.
At 13:00 the customer phones, and a colleague refunds the order by hand. At 14:00 the manager sees the question, and clicks "yes". The
customer gets 40 euros twice.

**The first idea, and why it was wrong.** "The manager should have checked." The question showed the real details, and they were right, at 11:00.
A person can't see what has changed since then. The code can.

**The cause.** The approval was checked, but the **world** wasn't checked again. Between question and action lie seconds in a test, and hours in real life.

**The fix.** Look again just before you act:

```python
def refund_if_still_right(order, approval, now, max_age=30 * 60):
    if now - approval["asked_at"] > max_age:
        return "ask again: the question is too old"
    if order["refunded"]:
        return "stop: already refunded"
    if order["total"] != approval["euros"]:
        return "ask again: the order has changed"
    order["refunded"] = True
    return f"refunded {approval['euros']} euros"

yes = {"asked_at": 0, "euros": 40}
print(refund_if_still_right({"total": 40, "refunded": False}, yes, now=60))         # refunded 40 euros
print(refund_if_still_right({"total": 40, "refunded": True}, yes, now=60))          # stop: already refunded
print(refund_if_still_right({"total": 40, "refunded": False}, yes, now=3 * 3600))   # ask again: the question is too old
```

In a real shop, the check and the refund must be **one** step in the database, or two of them can still pass at the same moment. An
idempotency key made from the order number (`refund-1042`) is the last line of defence, and only if the refund by hand uses the same key.

**What would have shown it earlier?** A test in which something changes **between** the question and the answer. Most tests say yes at once, so they never see this.

**Your turn.** Which of your agent's actions would be wrong if the "yes" arrived tomorrow?

## Common mistakes

- Believing the system prompt is a security layer.
- An approval text written by the model ("just a small routine update"). Build it from the real arguments.
- One powerful service account for every user. The agent should have the permissions of the person it works for.
- Logging the arguments of every call, including passwords. Mask secrets in the audit log too.
- Testing only the happy path. Write a test in which the fake model **tries** to break the rules, as above.

## Interview questions

**1. How do you make an agent that can issue refunds safe?**
Low limits in the tool itself, the user's own permissions, a person's approval above a small amount with the real details on
screen, an idempotency key, a daily limit and an audit log.

**2. Why isn't "never delete files" in the prompt enough?**
The model can misunderstand it, or other text can override it. Code that doesn't offer the tool, or refuses the call, works every time.

**3. How do you avoid approval fatigue?**
Ask only for actions that matter. Make safe ones automatic, use limits instead of questions for small amounts, group related
actions, and allow "yes for this exact kind of call in this session".

**4. How would you run code written by a model?**
In a throwaway container or VM with no secrets, no or limited network, one folder, and limits on time and memory.

**5. What belongs in the audit log?**
Time, user, conversation, tool, arguments with secrets masked, the decision and who made it, and the result. Enough to answer "why
did this happen?" a month later.

## Predict the output

```python
from pathlib import PurePosixPath
import posixpath

def text_check(name):
    return name.startswith("notes/")

def real_check(name):
    path = PurePosixPath(posixpath.normpath("/work/" + name))
    return path.is_relative_to("/work/notes")

for name in ["notes/a.txt", "notes/../../etc/passwd", "notes-private/a.txt", "x/../notes/b.txt"]:
    print(text_check(name), real_check(name))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
True True
True False
False False
False True
```

The second line is the attack: as text it starts with `notes/`, but it really points to `/etc/passwd`. Work out the real path first,
then check it. `safe_path` uses `resolve()`, which follows links as well.
