# Presenting a project: two minutes, one decision, one honest number

## 5-minute revision card

**Key rules**

- Four parts: the **problem** and who has it, one **decision**, one **number**, one **limit**. Then stop.
- Tell the decision with its alternative. "I chose X" is a fact. "I chose X over Y, because" is engineering.
- A number needs three things: how many cases, where from, and compared with what.
- Name the limit yourself. If they find it, it's a weakness. If you name it, it's judgement.
- Prepare three depths: 20 seconds, 2 minutes, 10 minutes.

**3 gotchas**

- Beginning with the tools: "I used LangGraph, pgvector and..." Nobody knows yet what for.
- A live demo that needs the internet, a key and luck.
- Six minutes without a pause. They stop listening after two, and they're too polite to say so.

**3 interview one-liners**

- *Tell me about a project.* "People at a bike shop couldn't find the answer in their own documents. So I built..."
- *Why not simply use ChatGPT?* It doesn't know these documents, it can't show the source, and I couldn't test it.
- *What would you do next?* The error that my test set shows most often, and I know which one that is.

---

**Track:** AI Engineer · **Interview prep: getting the job (optional)**.

## Mental model

A **guide with a torch in a big house**. You could walk through all forty rooms. Nobody would remember one. A good guide shows the front door, goes to one interesting room, tells why the wall was moved, and says: "There are more rooms. Where would you like to go?" Then the visitor chooses, and now it's a conversation.

## The four parts

| Part | About | Weak | Better |
|---|---|---|---|
| Problem | 20 s | "It's a RAG app." | "Staff at a bike shop look up recalls in five places. One missed page can hurt somebody." |
| Decision | 45 s | "I used a check." | "The model can name a source that it never opened. I could have asked a second model to judge. I chose code, because it's free and gives the same result every time." |
| Number | 25 s | "It works well." | "Nine attacks with a model that obeys every trick, and none reached the user. Without the walls, all nine did." |
| Limit | 20 s | *(silence)* | "The check compares numbers and names, not meaning. A false sentence with the right names still passes. I'd show the source text beside it next." |

That's project P6. The first column fits every project, also one from your last job.

## Three depths

- **20 seconds** (at a meeting, in a first call): problem, what it does, one number.
- **2 minutes** (the usual "tell me about it"): the four parts.
- **10 minutes** (technical round): the diagram, the path of **one** real request, the decision, and an error that took you long. Draw while you speak: boxes from left to right, then the arrows of this one request.

For each part, think about the next question. "Why a copy of the database?" "What does one question cost?" "What happens with a thousand users?" Write down five and practise them. Without those answers, the two minutes are only a speech.

## Honest numbers

- **"9 of 9", not "100%".** With few cases, give the count.
- **Say what it was measured on.** "With a scripted fake model, so this tests my code and not a real model" is a strong sentence. It shows that you know the difference.
- **Compare with something.** "Right page found for 36 of 40, and for 31 with plain keyword search." Without the 31, nobody knows whether 36 is good.
- **Know the misses.** Have two of the wrong cases ready.

## The demo

1. Record it in advance: 90 seconds, large letters. If the live demo fails, play the recording and go on.
2. Run it live with the fake model or with fixed data. Say so.
3. Show **one normal question, one that it refuses, one number.** Refusing impresses engineers more than the third correct answer.
4. Close mail and chat before you share your screen. Check that no key is visible in the terminal.

## Worked example: does it fit in two minutes?

People often speak at about 130 words per minute in a presentation. Measure your own speed once.

```python
def seconds(text, words_per_minute=130):
    return round(len(text.split()) / words_per_minute * 60)


part = ("Staff at a bike shop look up recalls in five places. One missed page can hurt somebody. "
        "I built a research desk that answers only what it can prove.")
print(len(part.split()), "words,", seconds(part), "seconds")
print("two minutes are about", 130 * 2, "words")
```

```text
29 words, 13 seconds
two minutes are about 260 words
```

260 words are less than one page. That's why there's only room for **one** decision.

## Practise so that it's not a speech

1. Write the four parts as key words, not as sentences.
2. Speak aloud and record it. Listen once, even though it's unpleasant.
3. Cut whatever you were bored by.
4. Tell it to somebody who doesn't write code. If they can repeat the problem, it's good.

## Common mistakes

- "We" when you mean "I", and "I" when it was the course.
- Defending the project. "Good point, I'd measure that" is a better answer than a reason why it doesn't matter.
- Showing the code first. The problem comes first.
- Learning it by heart. The first question in between breaks it.

## Interview questions

**1. Which decision would you make differently today?**
Prepare a real one. What I knew then, what I know now, and how I noticed.

**2. Was that your idea or part of a course?**
"The base is a guided project. The three attacks here and the evaluation with real questions are mine." Then I show my part.

**3. How would it work with 10,000 users?**
First what would break: the limits of the provider, then the single process, then the cost. I give an estimate with a calculation and say which value I don't know.

**4. Why didn't you use a framework?**
The loop is about a hundred lines, and I wanted to see every step in the trace. With several people and long-running jobs I'd compare again.

**5. Your number is small. What does it tell us?**
Not how it does in general. It shows that these cases work and stay working. For a statement about users I'd need their real questions.

## Predict the output

```python
talk = {"problem": 40, "decision": 100, "number": 55, "limit": 45}
total = sum(talk.values())
print(total, round(total / 130 * 60))
print(max(talk, key=talk.get), f"{talk['decision'] / total:.0%}")
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
240 111
decision 42%
```

240 words take 111 seconds at this speed, so there are a few seconds left to breathe. The decision takes the most time, and that's right: it's the part that only you can tell.
