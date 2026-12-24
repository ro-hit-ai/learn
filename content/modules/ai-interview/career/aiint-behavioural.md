# Behavioural questions: true stories, well told

## 5-minute revision card

**Key rules**

- "Tell me about a time when..." wants **one** real event, with a day on which it happened. Not what you usually do.
- Situation, task, action, result (**STAR**), and then what you learned. The action gets more than half of the time.
- "I" for what you did, "we" for the team. Both are honest, if they're in the right place.
- Six stories with several topics each cover nearly everything. You don't need thirty answers.
- Never invent one. The third question about details finds it.

**3 gotchas**

- Two minutes of situation, ten seconds of action.
- A weakness that's really praise: "I'm too much of a perfectionist."
- A conflict in which everybody else was stupid.

**3 interview one-liners**

- *Tell me about a failure.* What happened, my part in it, what I changed, and how I know that the change works.
- *I have no such example.* "Not at work. A similar thing happened in..." Then a course, a club, another job.
- *Why do you want to work here?* One thing about their product, one about the work, one about me. All three true.

---

**Track:** AI Engineer · **Interview prep: getting the job (optional)**.

## Mental model

A **witness and not a lawyer**. A lawyer argues that you're great. A witness says what they saw: "It was Thursday, the numbers were wrong, I opened the log." People believe the witness. So don't say "I'm a team player". Tell them what you did on Thursday, and let them say it.

## Why companies ask this

The idea behind it: what somebody has really done tells you more than what they say they would do. Good interviewers ask everybody the same questions and write down the answers. So give them something they can write down: facts, an order, a result.

## The shape

| Part | Share of the time | Contains |
|---|---|---|
| Situation and task | a fifth | where, who, what had to be done |
| Action | more than half | what **you** did, in order, with one reason |
| Result | a fifth | what happened, with a number if there is one |
| Learned | one sentence | what you do differently now |

**An invented example, to show the form.** Don't use it.

> **Situation:** In my last job, at a hotel desk, two systems showed different room lists on a full weekend.
> **Action:** I printed both lists and compared them by hand with a colleague, because we didn't know which one was right. I found that changes after six o'clock were missing in one of them. I called the guests who were affected before they arrived, and I wrote down for the support team how to repeat the error.
> **Result:** Three guests got another room, and nobody stood at the desk without one. The support team fixed the export the next week.
> **Learned:** When two systems disagree, I look for the first moment at which they differ. I do the same today with a failing test.

It isn't about AI at all, and it's still a good answer for a technical job. It shows how somebody looks for an error, and that they think of the people involved.

## Six stories, many questions

The lesson "Concept questions" asked for five technical stories. Now add people to them. Each story gets **topics**, and you look at which topic is missing:

| Topic | A typical question |
|---|---|
| conflict | "When did you disagree with somebody?" |
| failure | "What went wrong because of you?" |
| learning | "When did you have to learn something fast?" |
| unclear | "When did you have to decide without enough information?" |
| pressure | "When was there too much to do?" |
| feedback | "When did somebody criticise your work?" |

Changing career? Take stories from your old job. They're often better than the ones from a course, because real people were in them.

## Questions that are special for AI jobs

- **"When did you decide against using AI?"** For example: a rule in code was enough. Say what you compared.
- **"When did a result look right and was wrong?"** Every measured project has such a case. Look in your test set.
- **"How do you explain to a manager that it will sometimes be wrong?"** With a number they can imagine, "about one of twenty", with what happens in that case, and who checks.
- **"Somebody wants to send customer data to a new tool. What do you do?"** Ask what's needed and who may decide, offer a way without the personal data, and don't simply do it or simply refuse.

## Difficult moments

- **You need time.** "Let me think for a moment." Ten seconds feel long only to you.
- **You don't have an example.** Say so, and offer the nearest one.
- **The question is private** (family, health, religion). In many countries such questions aren't allowed or needn't be answered. You can say: "I'd rather talk about the work. Is there something about the job you want to make sure of?" For the rules where you live, look at an official source.
- **Money.** Look up a range for the place and the level beforehand, or ask: "What range have you planned for this position?" Don't lie about what you earn now. You can simply not say it.
- **A rejection.** Thank them and ask for one thing to improve. Often there's no answer. Write down the questions you were asked while you still remember them.

## Worked example: check a story

```python
import re


def words(text):
    return re.findall(r"[a-z']+", text.lower())


story = {
    "situation": "Two systems showed different room lists on a full weekend.",
    "action": "We printed both lists. I compared them with a colleague and found the first change that was missing.",
    "result": "Three guests got another room and nobody was sent away.",
}
for part, text in story.items():
    print(part, len(words(text)))
print("I:", words(story["action"]).count("i"), "we:", words(story["action"]).count("we"))
```

```text
situation 10
action 18
result 10
I: 1 we: 1
```

The action is the longest part, good. But one of two sentences says "we". Who printed the lists? If it was you, say so.

## Common mistakes

- Answering in general: "I always try to communicate."
- The perfect story without any trouble. Then there's nothing to learn from it.
- Company secrets. Tell it without the names of customers.
- One story for four questions. Say "I can also give you another example" and take the next.

## Interview questions

**1. Tell me about a conflict with a colleague.**
What we disagreed about, why their view made sense from their side, what I did (asked, measured, tried something small), and how we decided. Also if it was their way in the end.

**2. What's your biggest weakness?**
A real one that isn't a danger for this job, and what I do about it. "I start building too early. Now I write ten test cases first, and I show them to somebody."

**3. When did you miss a deadline?**
When I noticed it, whom I told and how early, what I offered to leave out, and what I estimate differently today.

**4. Why are you leaving your job?**
Towards something and not away from something. Short, and without complaints.

**5. Do you have any questions for us?**
Always. "What would I have done after three months for you to say it was a good decision?" The answer tells me what the job really is.

## Predict the output

```python
stories = {
    "room lists": {"pressure", "unclear"},
    "old page": {"failure", "learning"},
    "night shift": {"conflict", "pressure"},
}
topics = ["conflict", "failure", "feedback", "learning", "pressure", "unclear"]
covered = set().union(*stories.values())
print([t for t in topics if t not in covered])
print([name for name, about in stories.items() if "pressure" in about])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
['feedback']
['room lists', 'night shift']
```

Three stories cover five of the six topics. "Feedback" is missing, so that's the next story to look for. For "pressure" there are two, so you have another one if they ask again.
