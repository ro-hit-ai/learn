# Concept questions and the mock interview

## 5-minute revision card

**Key rules**

- Answer in three steps: **one sentence, why it matters, an example from your project.** Then stop.
- "It depends" is only a good answer if you say on what.
- Use numbers you measured yourself, and say how.
- If you don't know: say it, say what you'd guess, and how you'd find out.
- Have five stories ready. Nearly every question fits one of them.

**3 gotchas**

- A lecture of four minutes for a question of one line.
- Names of tools in place of reasons.
- Saying "we" for everything. They want to know what **you** did.

**3 interview one-liners**

- *What's an agent?* A model in a loop that chooses its next tool itself, until a goal or a limit is reached.
- *Why do models hallucinate?* They predict likely text. A likely sentence isn't always a true one.
- *What do you do first with a new AI feature?* Write 20 examples of good and bad results.

---

**Track:** AI Engineer · **Interview prep (stretch)**.

## Mental model

A **conversation at a workbench**, not an exam at a desk. Somebody points at a thing, and you say what it's for, when you used it, and what went wrong. People who worked with a tool talk differently from people who read about it. You've built these things. Talk like that.

## The shape of an answer

> **Question:** When would you use RAG and when fine-tuning?
>
> **Sentence:** RAG for knowledge, fine-tuning for behaviour.
> **Why:** Facts change, and a source can be shown and corrected. Style and format are the same every day.
> **Example:** In my document project the prices changed, so I used RAG. Removing one outdated page helped more than a better search.

Thirty seconds. If they want more, they ask. And the last sentence gives them something good to ask about.

## The questions that come most often

### Models

- **What's a token, and why should I care?** A piece of text, often part of a word. Price, speed and the context limit are all counted in tokens.
- **Temperature?** It controls how often less likely tokens are picked. Low for extraction. But low doesn't mean always identical, or right. Some newer models don't offer it.
- **Why is a long context not always better?** Cost and time grow, and important details in the middle can get less attention. Give what's needed.

### Hallucination

- **How do you reduce it?** Give sources, allow "I don't know", demand citations and check them in code, ask for less at once, and measure with questions that have no answer. "To zero" isn't possible, so plan for mistakes: a person approves what's expensive.

### RAG

- **The answer is wrong. Where do you look?** Was the right text found? If not: search, chunks, data. If yes: prompt, order, contradictions, model. Two numbers, recall and faithfulness, tell me which half.
- **Is RAG dead because contexts are so large?** No. Rights, freshness, sources and cost per question are still there.

### Agents

- **When not an agent?** If I can draw the steps, I write them as code. It's cheaper, faster and testable.
- **How do you keep one under control?** Few tools with checked arguments, limits for steps and money, approval for actions that can't be undone, and a trace of everything.
- **What's MCP?** An open standard that lets any AI app use tools and data of any server in the same way. It doesn't make them safe: you still decide what to connect.

### Evaluation

- **How do you know your app is good?** A set of real cases, checks in code, a judge that I compared with people, and after the release ratings and samples.

### Safety

- **What's prompt injection?** Text from outside that the model takes for an order. Filters help a little. What really helps is that the model can't do much harm: no secrets in the context, few rights, a person approves.
- **What do you never send to a provider?** What I'm not allowed to. I check the contract, where the data is stored and for how long, and remove personal data that isn't needed.

## Worked example: your five stories

Write each in five lines: situation, what I did, what went wrong, the number, what I learned.

| Story | From your course |
|---|---|
| a bug that was hard to find | a lost paragraph in the summariser, found by comparing all words |
| a decision with a price | hybrid search that didn't win, so I kept the simple one |
| something you measured | one old page cost more right answers than the choice of search |
| a safety problem | a document with instructions inside, and why it couldn't do harm |
| something you'd do differently | your own, and an honest one |

Use **your** version of these. If you didn't do it, don't tell it. The second question shows it.

## The mock interview, 45 minutes

Find a friend, or record yourself. Speak aloud, also when you're alone.

| Minutes | Part |
|---|---|
| 0 to 3 | "Tell me about yourself": now, before, why this job |
| 3 to 13 | Your capstone: person, problem, one decision, one number, questions |
| 13 to 28 | One coding task from Days 79 to 81, from an empty file |
| 28 to 38 | One system design question from Days 82 and 83, with numbers |
| 38 to 43 | Five concept questions from this page, at random, 30 seconds each |
| 43 to 45 | Your questions for them |

Good questions from you: "How do you decide that a prompt change may go live?" "What went wrong with your last AI feature?" "Who looks at bad answers, and how often?" You learn more from these answers than from the job advert.

Afterwards write down only **three** things to improve. Repeat after two days.

## Common mistakes

- Learning sentences by heart. Learn the order: sentence, why, example.
- Talking badly about a tool or a company.
- Faking knowledge. "I haven't used it. I'd compare it with what I know, like this..." is a strong answer.
- No questions at the end.

## Interview questions

**1. Explain an LLM to my grandmother.**
It has read a huge number of texts and learned which word usually comes next. So it writes very well, and it can still be wrong, because it knows what sounds right and not what is right.

**2. A manager wants "an AI" in two weeks. What do you say?**
I ask which task hurts most, collect 20 real examples, and build the simplest version for that, with a person who checks. After two weeks we have numbers and not a promise.

**3. How do you choose a model?**
My own test cases on two or three candidates. Then quality, time and cost together, the smallest that's good enough, and a look at where the data goes.

**4. How do you keep up with such a fast field?**
I read the change logs of what I use, try one new thing a week on my golden set, and ignore most announcements. The basics change slowly: evaluation, good data, limits.

**5. What was your biggest mistake with AI code?**
Tell a real one, what it cost, and the test or rule that prevents it today.

## Predict the output

```python
import random

questions = ["RAG or fine-tuning?", "What's an agent?", "Why evals?", "Prompt injection?", "Which model?"]
random.seed(7)
first = random.sample(questions, 3)
random.seed(7)
print(first == random.sample(questions, 3), len(set(first)))
print(sum([3, 10, 15, 10, 5, 2]))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
True 3
45
```

The same seed gives the same choice, and `sample` never takes a question twice. The parts of the mock interview add up to 45 minutes.
