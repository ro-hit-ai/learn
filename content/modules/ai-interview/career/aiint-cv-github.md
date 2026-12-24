# Your CV and GitHub: claims that somebody can check

## 5-minute revision card

**Key rules**

- A CV line says **what you did, how, and what came out**. And there's a place where somebody can check it.
- A project is experience, if you call it a project. Never call it a job.
- For each job advert: which words can you prove, which can't you, and which are missing?
- Three good repositories beat twenty empty ones. The README is what people read, often the only thing.
- Every line on the CV is a question in the interview. Don't write what you can't explain for five minutes.

**3 gotchas**

- Bars and stars for skills: "Python ●●●●○". Four out of what?
- A percentage without the number behind it. "90% accuracy" from ten questions is nine questions.
- An API key in an old commit. Deleting the file doesn't remove it from the history.

**3 interview one-liners**

- *You have no job experience in AI. Why should we take you?* I've built and measured these projects, and you can run them in five minutes.
- *What does this number mean?* It's from my own test set of 40 questions, and here's the file.
- *Did you do this alone?* I name my part, and also what came from a course or an AI assistant.

---

**Track:** AI Engineer · **Interview prep: getting the job (optional)**.

## Mental model

A **price tag with a receipt**. Anybody can write a price on something. The receipt makes it believable. Your CV is the tag: short and easy to read. GitHub is the receipt: it's there for the person who doubts, and it has to match. A tag without a receipt makes people careful. One wrong receipt, and they doubt all the others too.

## A line, before and after

| Before | After |
|---|---|
| Passionate about AI and various modern frameworks | *(leave it out)* |
| Built a RAG chatbot | Built a document assistant (Python, FastAPI, pgvector) that cites its sources; right page found for 36 of 40 test questions |
| Responsible for testing | Wrote 57 tests for an agent, with nine attacks that it has to survive; they run on every push without a paid model |
| Improved performance | Cut the cost of a question from 0.9 to 0.4 cents by sending 3 passages in place of 8, with the same test result |

The numbers here are **examples**. Yours come from your own test runs. If you have no number, measure one this week. That's an hour of work, and it's worth more than a new font.

**The pattern:** verb, thing, tools in brackets, then the result with its size.

## One page, in this order

1. **Name, place, email, GitHub.** What else is usual (a photo, for example) depends on the country. Look at local advice.
2. **Two sentences**: what you do and what you're looking for.
3. **Projects**, two or three, each with two or three lines and a link. If you have no AI job yet, they go above your work history.
4. **Work**, also outside IT. "Trained six new colleagues at the desk" says something about you.
5. **Skills**: only words that also appear in a project above.
6. **Education and courses**, short. A course is a course and not a degree.

Use plain text in one column. Many companies read CVs with software first, and tables or pictures get lost there. Save it as a PDF, copy its text into an editor, and look at what's left.

## Reading a job advert

Adverts are often wish lists. Sort the words into three groups:

- **You can prove it:** put it where it's seen first, in the advert's own words.
- **You know it but have nothing to show:** build something small, or be ready to explain it honestly.
- **You don't know it:** is it a must? Then learn the basics before the interview and say so. "I haven't used Azure. I've deployed with Docker, and I read up on how it works there."

Don't copy words you can't talk about. A machine may let you through, and the person after it won't.

## GitHub: what somebody sees in one minute

1. Your profile with **pinned** repositories. Choose three. Everything else may stay unpinned.
2. The README of the first one. Four parts are enough:
   - **What it does**, in two sentences and one picture or a piece of output
   - **Run it**: commands that work on a fresh computer, with the fake model and without a key
   - **Results**: your numbers, with how many cases, and the date
   - **Limits**: what it can't do yet
3. Perhaps one file of code and the tests. A small and tidy file near the top helps.

**Before you make a repository public:**

```text
git log --all --oneline -- .env          # was the file ever in there? No output is good
git grep -nE "sk-[A-Za-z0-9_-]{8,}"      # keys in the current files? No output is good
```

The second command looks only at the current files. If a key was **ever** in a commit, make it invalid at the provider **first**. Then clean up. Also check that no real customer data, and nothing from an employer, is in there.

## Say what isn't yours

"Based on a guided project, extended with my own attacks and an evaluation" is a good sentence. Interviewers know the usual course projects. If you hide it, that's the only thing they'll remember. If you say it, they ask about the part that's yours. So make sure that there is one.

The same holds for code that an AI assistant wrote. Saying so is fine. Not being able to explain it isn't.

## Worked example: a strict reader

```python
import re

VAGUE = {"passionate", "various", "responsible", "helped", "several"}


def check_line(line):
    words = re.findall(r"[a-z]+", line.lower())
    problems = [f"vague: {w}" for w in words if w in VAGUE]
    if not re.search(r"\d", line):
        problems.append("no number")
    return problems


for line in ["Responsible for various AI projects",
             "Built a document assistant that finds the right page for 36 of 40 test questions"]:
    print(check_line(line))
```

```text
['vague: responsible', 'vague: various', 'no number']
[]
```

A tool like this finds weak lines. It can't see whether a line is **true**. Only you can.

## Common mistakes

- The same CV for every job. Changing the order and two lines takes ten minutes.
- "Fluent in 14 frameworks."
- A README that begins with the installation. First say what it's for.
- A link that doesn't work. Open each one in a private browser window.
- Waiting until everything is perfect. Send five applications, see what comes back, and then improve.

## Interview questions

**1. Walk me through your CV.**
Ninety seconds: what I did before, why I moved to AI, the project that fits this job best, and why I'm here. Not every line in order.

**2. You write 36 of 40. What about the other four?**
That's the question I hope for. Two were tables that my parser broke, one page was out of date, and one question was unclear. (Use your own four. Look them up **before** the interview.)

**3. There's a gap of a year here. What happened?**
One honest sentence, without details that are private, and then what I did to get back in. I don't have to explain my health or my family.

**4. The advert asks for three years of experience. You have none.**
I say so. Then I show what I can do that these years are supposed to prove: tests, evaluation, something that runs. The company decides.

**5. Which project are you least happy with?**
A real one, with the reason, and what I'd do differently today.

## Predict the output

```python
def share(right, total):
    return f"{right} of {total} ({right / total:.0%})"


print(share(9, 10))
print(share(36, 40))
print(share(8, 10))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
9 of 10 (90%)
36 of 40 (90%)
8 of 10 (80%)
```

The first two have the same percentage, but not the same weight. With ten questions, a single one moves the result by ten points. So always write the numbers behind the percentage.
