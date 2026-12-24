# How the avatar was really built

## 5-minute revision card

**Key rules**

- Build a **thin line through everything** first: page, server, something that moves. Then make each part better.
- **Look at the result.** Tests say whether it works. Only a picture says whether it looks right.
- Taking something back quickly is **cheap learning**, not failure.
- Write down **why** and **what isn't right yet**, in the commit, on the same day.
- Decide early what you **won't** do. It saves weeks.

**3 gotchas**

- Waiting for the perfect plan. The first version shows you questions no plan has.
- Turning two knobs at once. Then you don't know which one helped.
- Trusting a merge because Git didn't complain.

**3 interview one-liners**

- *What is a walking skeleton?* The smallest version that goes through all layers and really runs.
- *What belongs in a decision record?* The situation, the choice, what you gave up, and when to look again.
- *How do you tell the story of a project?* One problem, what you tried first, why it failed, and what you know now.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **travel diary**, not a map. A map shows the finished roads. The diary says where you turned round, and that's what helps the next traveller. For software, `git log` is the diary.

## The journey in one table

Everything here comes from the repo's own history: 214 commits without the merges, 16 to 24 December 2026.

| Days | What was there afterwards |
|---|---|
| 16 Dec | A stage, a simple figure, photo upload with checks, a face from the photo, **and it spoke**. All on the first day |
| 17–19 Dec | A realistic body. Then mostly likeness: skin, eyes, mouth, beard, hair, glasses. Recording to video |
| 21–22 Dec | Light, pores, movement. The first pictures made on GitHub. A 3D head and a talking photo as optional extras |
| 23 Dec | The busiest day, with 76 commits: a woman's body, conversation, moods, mirror, live rooms, AI chat, new layout |
| 24 Dec | The living stage, the presenter, a clean microphone, matching and dates |

Two things stand out. The first day ends with something **rough that goes all the way through**. And after that, a lot of the work went into one question: *does it look like the person?*

## Four turns in the road

**1. "No graphics card" (16 Dec, `02d086d`).** Making a whole 3D person from one photo needed a strong graphics card. There was a study and even a plan for a trial. Then the owner decided: everything runs on the laptop, for free. The plan was parked, not deleted, and a ready-made body with a free licence took its place. That one decision shaped everything after it.

**2. Eyes 30 % larger, for four minutes (17 Dec).** `64cc5f5` made the eyes larger. The next comparison put photo and avatar side by side **at the same eye distance**, and the eyes had already been right. `81e2f17` took most of it back. The mistake was in the comparison, not in the code.

**3. 120 milliseconds, then 20 (17 Dec).** The lips ran ahead of the voice. A sensible estimate said 120 ms. On the owner's laptop 20 ms was right (`f678ead`, 14 minutes later). There's a slider, because every computer is different. **An estimate is a starting point. The ear decides.**

**4. A sharper face that nobody could see (17 Dec).** Textures with twice the width were tried and taken back, and the reasons were written down: "+1% fine detail", but 0.9 MB more per file. Four hours later the larger size came back, only for large, sharp photos and with an off switch (`ffaf01f`). Its note says "No visible gain in the render" again. The first note had already described exactly this small change and when to look again.

## Who did what?

Every one of the 214 commits names an AI assistant as co-author. The rules it worked under are in the repo's `CLAUDE.md`: no paid services, ask before every download, stop after each milestone, and mark everything that wasn't checked.

You can see the split in the history. The assistant had a part in every commit. The owner set the limits, decided what to build, and had the last word on what was right: "the value the owner found right" is a commit message. Day 98 of this course is about working this way.

**In an interview, say it openly.** "I built it with a coding agent" is a good sentence if you can explain every decision. It's a bad one if you can't.

## Worked example: how long did it live?

Commit times can come from different time zones. Python handles that when the offset is included:

```python
from datetime import datetime
eyes = [datetime.fromisoformat(t) for t in ("2026-12-17T16:34:08+05:30", "2026-12-17T16:38:20+05:30")]
ears = [datetime.fromisoformat(t) for t in ("2026-12-21T11:12:48+00:00", "2026-12-21T11:24:58+00:00")]
print("larger eyes: ", round((eyes[1] - eyes[0]).total_seconds() / 60), "minutes")
print("glowing ears:", round((ears[1] - ears[0]).total_seconds() / 60), "minutes")
print("apart:", (ears[0] - eyes[0]).days, "days")
```

```text
larger eyes:  4 minutes
glowing ears: 12 minutes
apart: 4 days
```

The time between two commits isn't the working time. It's only the time from saving one to saving the other.

## What to copy, and what to change

**Copy:** one thin version first. A picture before and after each change to the look. Notes that say "not heard with real audio". Fakes in every test.

**Change:** 76 commits in one day are hard to review, and two branches that touched the same panel cost 47 lines. Smaller steps and fewer open branches would have been calmer. And pictures of drawn test faces came on day six. They'd have helped with the likeness work before that.

## Common mistakes

- Telling a project as a list of features. People remember one problem and its solution.
- Commit messages such as "fix". In three weeks they tell you nothing.
- Deleting a failed attempt without a trace. Then someone tries it again.
- Leaving out the AI's share. It comes out at the first detailed question.

## Interview questions

**1. Tell me about a decision you took back.**
Situation, choice, what you saw, what you changed, and what you do differently since. The eyes are a good example, because the reason was a wrong comparison.

**2. How do you decide what comes first?**
The part that could stop everything. Here: does a face from a photo work at all without a graphics card? The menu could wait.

**3. How do you work with a coding agent without losing the overview?**
Small tasks, clear limits, tests, and looking at the result yourself. The rules are in a file, so they don't have to be repeated.

**4. What would you do next?**
Choose from the open points in the notes, not from new ideas. For example, very dark hair is still slightly too light.
