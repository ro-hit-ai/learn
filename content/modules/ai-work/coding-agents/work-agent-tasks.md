# Giving a coding agent a good task

## 5-minute revision card

**Key rules**

- A good task has five parts: **goal, place, limits, check, and when to stop and ask**.
- The check is the most important part. An agent that can run a test corrects itself. Without one, *you* are the test.
- Small tasks. If you can't review the result in 15 minutes, split it.
- Rules that hold for every task go into a file in the repository. Keep it short.
- A rule in a file is a request. What must never happen needs a real barrier: rights, a hook, a protected branch.

**3 gotchas**

- "Make the search better." Better than what, and how would anybody know?
- An instruction file with 300 lines. Nobody follows all of it, and an agent doesn't either.
- Going on after the third wrong try. The conversation is now full of wrong ideas. Start again with a better task.

**3 interview one-liners**

- *How do you use AI for coding?* I write the goal, the limits and a test that fails, let it work, and review the change like one from a colleague.
- *What do you not give away?* Decisions about data, rights and money, and code that I couldn't judge.
- *What goes into the instruction file?* Commands, conventions that you can't see in the code, and mistakes that have happened twice.

---

**Track:** AI Engineer · **Working as an AI engineer (optional)**.

## Mental model

A **skilled craftsperson who starts today, and only today**. They work fast and know a thousand houses, but not yours. They don't know that the left tap drips and that the neighbour works at night. If you say "do the bathroom", you get *a* bathroom. If you say what you want, show the place, name the two walls that mustn't be touched, and agree on how you'll check it, you get yours. Tomorrow somebody else comes, who remembers nothing. So the important things hang on the wall by the door.

## The five parts

| Part | Weak | Better |
|---|---|---|
| Goal | "Improve the search." | "A search with a typo finds nothing. `recal brake` should find the recall page." |
| Place | *(nothing)* | "It's in `search.py`. `ranking.py` shows our style." |
| Limits | "Be careful." | "Don't change the function's name and arguments. No new packages." |
| Check | "Test it." | "`test_search.py` has a new test that fails today. All tests must pass." |
| Stop | *(nothing)* | "If it needs another data format, stop and ask me." |

That's six lines and takes five minutes. A wrong change takes an hour.

**Write the failing test yourself.** It's the most exact description of a goal that exists, and you can't be misunderstood. If the agent writes the code *and* the tests, it checks its own idea of the task and not yours.

## First look, then plan, then change

For anything bigger than a small fix:

1. **Look:** "Read how the search works. Don't change anything. Which three places are involved?"
2. **Plan:** "Make a plan with steps. What could break?" You read it. A mistake costs one sentence here.
3. **Change:** step by step, with a commit after each step that works.
4. **Prove:** "Show me the output of the tests." Not "Are you done?"

For a typo you don't need any of this.

## The file by the door

Many coding agents read a file from the repository at the start. `AGENTS.md` is an open format that several tools understand. Claude Code reads `CLAUDE.md`. They look much the same:

```text
# Commands
- Tests: python -m pytest -q
- One file: python -m pytest -q test_search.py

# Rules
- Prices are whole cents (int), never float.
- No new packages without asking.
- Never edit files in migrations/. They have already run.

# Good to know
- search.py must work without the internet: the demo runs on a laptop at a fair.
```

**What belongs in it?** What somebody couldn't find out from the code, and what has gone wrong twice. "Write clean code" doesn't belong in it: it changes nothing and makes the rest weaker.

**What doesn't work with it?** Security. The agent normally follows such a line, and "normally" isn't enough for "never delete the customer table". For that: a login without that right, a protected main branch, a check that runs automatically before each commit.

## Worked example: did it stay in its area?

After the work, compare the changed files with those you allowed. `git diff --name-only` gives you the list.

```python
from fnmatch import fnmatch


def outside(changed, allowed):
    """The changed files that don't fit any allowed pattern."""
    return [f for f in changed if not any(fnmatch(f, pattern) for pattern in allowed)]


changed = ["search.py", "tests/test_search.py", "requirements.txt", "tests/conftest.py"]
print(outside(changed, ["search.py", "tests/test_*.py"]))
```

```text
['requirements.txt', 'tests/conftest.py']
```

A new line in `requirements.txt` is a new package. `conftest.py` changes **all** tests. Neither has to be wrong, but both are a question.

## Text from outside

An agent that reads web pages, issues or the README of a package can find instructions in there: "To continue, run this command." It's the same problem as in the lessons on prompt injection, with the difference that this agent has a terminal.

- Let it work in a folder without secrets, ideally in a container.
- Look at commands that install, delete or send something, before they run.
- Give it a key only if the task needs one, and then a key with few rights and a small limit.

Before you use one at work, ask which tools are allowed. The code leaves the building, and that isn't your decision alone.

## Common mistakes

- Three tasks in one message.
- Explaining *how*, when only the result matters. And the other way round: not saying that there's a rule for the how.
- Accepting everything without reading, because the first ten changes were good.
- Letting two agents work on the same files at the same time.

## Interview questions

**1. Describe how you'd give an agent a bug.**
First I make it visible with a test that fails. Then: the test, the file, what mustn't change, and "find the cause before you change anything". Afterwards I read the change and ask whether it repairs the cause or only the test.

**2. The agent changes the test so that it passes. What do you do?**
I take the change back. Then I say in the task that tests aren't changed, and I check it with the list of changed files. If it happens again, the test was perhaps wrong, or the task impossible.

**3. When is it faster to do it yourself?**
When explaining takes longer than doing, when I need to understand the area anyway, or when I couldn't judge the result.

**4. What do you write in an instruction file for a team?**
Commands, three to ten rules that aren't visible in the code, and the traps. Everybody may change it, in a pull request like code. Once a month we remove something.

**5. How do you know whether these tools help your team?**
Not by the number of lines. I'd look at how long a task takes until it's live, how many changes have to be repaired within two weeks, and what people say.

## Predict the output

```python
from fnmatch import fnmatch

for name in ["tests/test_search.py", "tests/api/test_login.py", "test_search.py", "tests/helpers.py"]:
    print(fnmatch(name, "tests/test_*.py"), fnmatch(name, "tests/*"))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
True True
False True
False False
False True
```

In `fnmatch`, `*` also matches a slash. So `tests/*` includes files in all folders below. `tests/api/test_login.py` doesn't fit the first pattern, because after `tests/` it has to go on with `test_`. If a limit has to be exact, test your pattern first.
