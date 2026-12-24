# Reviewing code that an AI wrote

## 5-minute revision card

**Key rules**

- You put your name on it, so you answer for it. "The AI wrote that" isn't an explanation.
- Read in this order: **tests, borders, what's missing, style**. Most people begin with style and never get further.
- Generated code looks tidy, also when it's wrong. Tidy is no sign of right.
- Ask about each change: what would break if this line weren't there? If nobody knows, it goes.
- Small changes get reviewed. Changes with 900 lines get waved through.

**3 gotchas**

- An `except Exception: return []`. The error is gone, and so is the information.
- A test that repeats the calculation of the code. It has the same mistake and passes.
- A package that doesn't exist, or one with nearly the right name. Look it up before you install it.

**3 interview one-liners**

- *What do you check first?* The tests: do they fail if the code is wrong?
- *Typical mistakes of generated code?* Borders, swallowed errors, invented functions, and more than was asked for.
- *Do you review it differently?* The same questions, but I trust the surface less.

---

**Track:** AI Engineer · **Working as an AI engineer (optional)**.

## Mental model

A **proofreader for a brilliant liar**. The text has no spelling mistakes, the tone is right, and in chapter three the train arrives before it leaves. If you look for spelling mistakes, you find nothing and are satisfied. So look for trains: take a real value and follow it through the text with your finger.

## The order

1. **What was asked for?** Read the task again, not the description of the change.
2. **Which files?** Anything outside the task? A new package? A changed test?
3. **The tests.** Take one away in your head: which mistake would now pass?
4. **The borders.** Nothing, one, many. Zero, negative. Exactly at the limit. The same thing twice. Text with an accent.
5. **What's missing?** Errors, time limits, closing files, rights. You can't see missing things in the green lines, so you have to ask for them.
6. **Only then** names and form.

## Six findings that you'll meet often

| Looks good | The problem |
|---|---|
| `except Exception: return None` | hides every error, also your own typing mistakes |
| `def add(item, items=[])` | the list is shared by all calls |
| `if score > 0.8` for "at least 0.8" | exactly 0.8 is missing |
| `requests.get(url)` | no time limit, it can hang for ever |
| `f"SELECT ... WHERE name = '{name}'"` | SQL injection |
| `price * 0.19` with `float` | cents get lost |

And three that aren't in the code itself:

- **It solves more than the task.** A cache, an option, a base class. Every extra line has to be read and maintained.
- **It repeats what already exists.** Your repository has a function for dates, and now there are two.
- **It uses an old way.** The model learned from many years of code. Look at the current documentation for the version you use.

## Worked example: read with your finger

The task was: "The last page must also be shown. Page numbers begin at 1."

```python
def page_v1(items, number, size=3):
    """Returns one page."""
    pages = len(items) // size
    if number > pages:
        return []
    return items[(number - 1) * size:number * size]


def page_v2(items, number, size=3):
    if number < 1:
        raise ValueError("page numbers begin at 1")
    return items[(number - 1) * size:number * size]


letters = list("abcdefg")
for n in (1, 2, 3, 4):
    print(n, page_v1(letters, n), page_v2(letters, n))
print(page_v1(letters, 0))
```

```text
1 ['a', 'b', 'c'] ['a', 'b', 'c']
2 ['d', 'e', 'f'] ['d', 'e', 'f']
3 [] ['g']
4 [] []
[]
```

- With **six** letters, both versions are the same. The mistake only shows with seven. A test with a "nice" number finds nothing.
- `//` rounds down, so the incomplete last page is missing.
- Page 0 returns an empty list and no error. That looks like "no results", and somebody will search for a long time.
- The better version is **shorter**. That happens often.

## Questions that you can ask the author

The author may be a colleague or the agent itself. Ask questions that can't be answered with yes:

- "Which input gives a wrong result here?"
- "Why is this `try` here, and which error have you seen?"
- "Show me the test that fails if I remove this line."

A second agent with a **fresh** conversation is a good extra reader. It doesn't know the reasons of the first one, so it isn't convinced by them. It replaces your own look only for things that don't matter much.

## Common mistakes

- Repairing generated code for an hour. A clearer task and a new try are often faster.
- "Tests are green" as the whole review.
- Twenty comments about names, and none about the missing time limit.
- Copying customer data or keys into a chat, so that it can "find the bug faster".

## Interview questions

**1. You get a change with 900 lines from an agent. What do you do?**
I ask for smaller ones. If that isn't possible, I look at the borders of the change first: data, rights, money, public functions. And I say openly which part I haven't checked.

**2. How do you notice that a test is worthless?**
I break the code on purpose. If the test stays green, it doesn't test that. The next lesson turns this into a tool.

**3. The code works, but you don't understand it. Do you accept it?**
No. If it breaks at night, somebody has to understand it. Either it gets simpler, or it's explained and has tests that show what it promises.

**4. How do you deal with invented packages?**
I look at the name, the source, the age and the number of users before I install. Attackers register names that models like to invent.

**5. Is less code review needed now?**
More code is written, so there's more to check. What gets less important are formal things that a tool can check. What gets more important is the question whether it's the right thing at all.

## Predict the output

```python
def add_tag(tag, tags=[]):
    tags.append(tag)
    return tags


first = add_tag("new")
second = add_tag("sale")
print(first, second, first is second)
print(add_tag("x", []))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
['new', 'sale'] ['new', 'sale'] True
['x']
```

The default list is made once, when Python reads the function. Both calls write into the same one. The right way: `tags=None`, and make a new list inside. In a server, this mistake would show one customer's tags to the next.
