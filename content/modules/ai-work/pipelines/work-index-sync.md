# Keeping a search index up to date

## 5-minute revision card

**Key rules**

- The index is a **copy**. The source is right, and you must be able to build the index again at any time.
- Compare by **hash**, so that only changed texts are embedded again. That saves nearly all the money.
- Deleting is a change too. A deleted page that's still found is worse than a missing one.
- A new embedding model or a new way of splitting means: **everything** again, into a second index. Then switch.
- Measure how old the index is, and show it.

**3 gotchas**

- Only looking for "changed since yesterday". Deleted rows have no date of change.
- Mixing vectors of two models in one index. There's no error, only nonsense.
- The access rights of a page change, and the index keeps the old ones.

**3 interview one-liners**

- *How do you keep the index fresh?* Small updates every few minutes by hash, and a full comparison each night that also finds deletions.
- *How do you change the embedding model?* Build a second index beside the first, compare both on the golden set, switch, keep the old one for a week.
- *What does it cost?* Only the changed texts. I count them with every run.

---

**Track:** AI Engineer · **Working as an AI engineer (optional)**.

## Mental model

The **map at the entrance of a zoo**. The zoo is the truth, and the map is a copy that people use to find their way. If the lions move, somebody has to change the map. If the penguin house closes, its picture has to go, or families stand in front of a locked door. And if you want a completely new design, you don't paint over the map while people are looking at it. You print a new one, check it, and hang it up at night.

## Finding out what has changed

| Way | Finds | Misses |
|---|---|---|
| message for each change | everything, within seconds | whatever got lost while something was down |
| "changed since" with a date | new and changed | deleted, and changes with the same or a late timestamp |
| compare everything by hash | everything | nothing, but it has to read everything |

In practice you use two of them: a quick one all day, and the complete comparison at night as a safety net. If the nightly run finds a lot, the quick way has a hole. That's a good alarm.

## Worked example: the plan first, then the work

```python
import hashlib


def digest(text, model):
    """The same text with another embedding model is something else, so the model is part of it."""
    return hashlib.sha256(f"{model}\n{text}".encode()).hexdigest()[:12]


def plan(pages, index, model):
    """pages: {id: text}. index: {id: digest}. Returns what has to be done."""
    want = {pid: digest(text, model) for pid, text in pages.items()}
    return {
        "embed": sorted(pid for pid, d in want.items() if index.get(pid) != d),
        "delete": sorted(set(index) - set(want)),
        "keep": sum(index.get(pid) == d for pid, d in want.items()),
    }


pages = {"hours": "Open from 9 to 18.", "prices": "City bike 12 euros.", "recall": "LB-200 can fail."}
index = {pid: digest(text, "embed-1") for pid, text in pages.items()}

pages["prices"] = "City bike 14 euros."
pages["winter"] = "Closed in January."
del pages["recall"]
print(plan(pages, index, "embed-1"))
print(plan(pages, index, "embed-2"))
print(plan({}, index, "embed-1"))
```

```text
{'embed': ['prices', 'winter'], 'delete': ['recall'], 'keep': 1}
{'embed': ['hours', 'prices', 'winter'], 'delete': ['recall'], 'keep': 0}
{'embed': [], 'delete': ['hours', 'prices', 'recall'], 'keep': 0}
```

- **One changed and one new page**, so two texts are embedded and not all of them.
- **Another model: everything again.** Because the model is part of the hash, you can't forget it.
- **The last line is dangerous.** The source was empty, perhaps because of a wrong password, and the plan is: delete everything. That's why every such job needs a brake.

## The brake

Before it deletes: is it more than, say, 20% of the index? Then stop and tell somebody. Such a rule is annoying twice a year, and once it saves you. The same goes for "embed": if suddenly all pages have changed, it's more often an error than a very busy author, and it costs money.

## Building a new index while people are searching

1. Create `pages_v2`, with the new model or the new way of splitting.
2. Fill it. Changes during this time go into **both**.
3. Compare: number of pages, and the golden set on both.
4. Switch the name that the app uses (*alias*) from `v1` to `v2`. That's one short step.
5. Keep `v1` for some days. If something is wrong, switch back.

The question also has to be embedded with the model of the index it's looking in. So store the name of the model **with the index**, and read it from there.

## Chunks and rights

- When a page changes, its chunks change too, and often their number. The simplest way: replace all chunks of the page, in one transaction. Otherwise the old chunk 7 stays behind when the page now has only five.
- Take a hash per **chunk** if pages are long and change often in one place.
- The rights are part of the page. If only the rights change, the text needn't be embedded again, but the entry has to be updated. At once, and not at night.

## How fresh is it?

Say it as a promise: "A change is searchable after 15 minutes at the latest." Then measure it: change a test page every hour, and look for it. For users, "as of 10:15" under the answer is a small line with a large effect.

## Common mistakes

- Deleting the index and filling it again while people are searching.
- An `INSERT` without a key. After the second run every page is there twice.
- Trusting the time of the source. Clocks differ, and long transactions appear late.
- No number for "kept, embedded, deleted" in the log.

## Interview questions

**1. A user says the bot uses an old price. How do you search?**
Is the source right? What does the index say, with which date? When did the last run finish, and what did its log say? Often the page was changed, and the run failed since Tuesday.

**2. Ten million pages, 1% change per day. What do you do?**
100,000 texts a day, so messages or "changed since", with several workers. The complete comparison runs over the hashes and not the texts, and spread over the week.

**3. How do you handle somebody's right to be deleted?**
It has to disappear from the source, the index, the caches and the logs. I keep a list of the places, and a test that looks for a deleted test person.

**4. Why not simply embed everything every night?**
With 500 pages that's fine, and it's the simplest way. With a million it costs time and money each night for texts that haven't changed.

**5. What do you do when the job crashes halfway?**
Start again. It compares again and does only what's missing. That's the advantage of a comparison over a list of changes.

## Predict the output

```python
index = {"p1": ["a", "b", "c"], "p2": ["d"]}
new_chunks = {"p1": ["a", "x"]}

careless = dict(enumerate(index["p1"]))
careless.update(enumerate(new_chunks["p1"]))
print(list(careless.values()))
index.update(new_chunks)
print(index)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
['a', 'x', 'c']
{'p1': ['a', 'x'], 'p2': ['d']}
```

The careless way overwrites chunks 0 and 1, and the old `c` stays. The search will still find text that's no longer on the page. Replacing all chunks of a page together leaves nothing behind.
