# Agentic retrieval: search, look, search again

## 5-minute revision card

**Key rules**

- Classic RAG searches **once**, before the model sees anything. In agentic retrieval, **search is a tool**, and the model decides what to look for next.
- It pays off when the second question depends on the first answer: "Which supplier made the brake that was recalled?"
- Your code decides when it ends: an answer, a repeated query, nothing new, or the limit.
- Remember all sources that were found, and check the citations against that list.
- Measure it against simple RAG. For simple questions it's slower, dearer and no better.

**3 gotchas**

- The same query in other words, five times. Compare the **results**, not only the text of the query.
- The model answers from memory after an empty search. No source means no answer.
- Access rules in the prompt. The filter belongs in the search tool, with the login of the user.

**3 interview one-liners**

- *When agentic?* When one search can't know what the next one needs.
- *How does it stop?* Enough found, nothing new, a repeat, or a limit. The last three are code.
- *What does it cost?* About one model call for each search, with a context that grows each time.

---

**Track:** AI Engineer · **Advanced AI engineering (optional)**.

## Mental model

**Two people in a library.** The first one hands in a slip at the counter and works with the five books that come back, whatever they are. That's classic RAG. The second one walks to the shelf, reads a page, finds a name in it, and goes to another shelf with that name. That's slower, and for "When do you open?" it's silly. For "Who made the part that failed?" it's the only way.

## One search isn't always enough

"Is the bike with the recalled brake still for hire?"

| Search | Finds |
|---|---|
| recalled brake | "Recall: brake model **LB-200**" |
| LB-200 | "Bikes with LB-200: **B3**, B7" |
| B3 B7 for hire | "B3 is in the workshop. B7 is for hire." |

The word LB-200 isn't in the question. No embedding model and no reranker can find page three with the first query, because the link is only written on page one. This is called a **multi-hop** question.

## Worked example: a search loop with four endings

`decide` is the model's part. Here a small function plays the model, so everything is free and repeatable.

```python
# research.py: the model chooses the searches, and the code decides when it's over.
PAGES = {
    "recall": "Recall in May: brake model LB-200 can fail.",
    "parts": "Bikes with LB-200: B3 and B7.",
    "status": "B3 is in the workshop. B7 is for hire.",
    "hours": "We are open from 9 to 18.",
}


def search(query, k=2):
    """A stand-in for your real search: it counts shared words."""
    words = set(query.lower().split())
    scored = [(len(words & set(text.lower().replace(".", "").replace(":", "").split())), pid) for pid, text in PAGES.items()]
    return [pid for score, pid in sorted(scored, key=lambda s: (-s[0], s[1])) if score][:k]


def research(question, decide, max_searches=4):
    found, queries = {}, []
    while True:
        action, value = decide(question, found, queries)
        if action == "answer":
            return {"answer": value, "sources": list(found), "queries": queries, "stopped": "answer"}
        if value in queries:
            stopped = "repeat"
        elif len(queries) == max_searches:
            stopped = "limit"
        else:
            queries.append(value)
            new = [pid for pid in search(value) if pid not in found]
            found.update((pid, PAGES[pid]) for pid in new)
            if new:
                continue
            stopped = "nothing new"
        return {"answer": None, "sources": list(found), "queries": queries, "stopped": stopped}


def fake_model(question, found, queries):
    if "recall" not in found:
        return "search", "recall brake"
    if "parts" not in found:
        return "search", "bikes with LB-200"
    if "status" not in found:
        return "search", "B3 B7 hire"
    return "answer", "B7 has the recalled brake and is still for hire [parts][status]."


result = research("Is a bike with the recalled brake for hire?", fake_model)
print(result["queries"])
print(result["stopped"], "|", result["answer"])
print(research("Do you sell helmets?", lambda q, f, qs: ("search", "helmets")))
```

```text
['recall brake', 'bikes with LB-200', 'B3 B7 hire']
answer | B7 has the recalled brake and is still for hire [parts][status].
{'answer': None, 'sources': [], 'queries': ['helmets'], 'stopped': 'nothing new'}
```

- **"Nothing new" is the most useful ending.** If a search brings only pages you already have, or none, the next one rarely helps. In a real app you can allow one more try with other words.
- **`answer` is `None` when the search failed.** Your app then says what it looked for, and offers a person. It doesn't let the model guess.
- **`queries` is your best debugging tool.** Read them for twenty bad answers, and you'll know what's missing in your pages.

## The tool the model sees

- Return **short pieces with an id and a title**, and add a second tool, `open_page(id)`, for the full text. Ten full pages for each search fill the desk (lesson "Context engineering").
- Say in the description **how** to search: "Finds words and codes. Use short queries of 2 to 5 words. If nothing is found, try a synonym."
- If nothing is found, say so, and suggest something: "No page contains 'helmets'. The sections are: hire, repair, prices."
- The user's rights are applied **inside** the tool. The model can't change them, whatever it asks for.

## Is it worth it?

Say one model call takes 2 seconds. Simple RAG: one call, about 2 seconds. Three searches: four calls, about 8 seconds, and each has a longer context than the one before.

A good middle way is **routing**: try the simple way first. If the answer is "not found", or the question has two parts, start the loop. Measure on your golden set, separately for simple and multi-hop questions. If you only look at the average, you won't see that you've made 90% of the questions slower for the sake of 10%.

## Common mistakes

- Agentic retrieval for an FAQ.
- No multi-hop questions in the test set, so nobody can say whether the loop helps.
- Checking only the final answer. Two lucky guesses look like a good search.
- Letting the search tool take a raw filter such as `access="staff"` from the model.

## Interview questions

**1. What's the difference between classic RAG and agentic retrieval?**
In classic RAG my code searches once and gives the result to the model. In agentic retrieval the model gets search as a tool, reads, and decides on the next query.

**2. Give an example that simple RAG can't answer.**
Any question where the second search needs a word from the first result, such as the model number of a recalled part.

**3. How do you keep it from running for ever?**
A limit for searches and tokens, a check for repeated queries, and a stop when a search brings no new page.

**4. How do you evaluate it?**
For each question I write down the pages that are needed. Then I measure whether all of them were found, how many searches it took, and whether the answer cites them.

**5. How do you control cost?**
Route simple questions to one search, return short pieces, limit the searches, and use a small model for choosing queries if the tests allow it.

## Predict the output

```python
found = []
for query, pages in [("brake", ["a", "b"]), ("brakes", ["b", "a"]), ("wheel", ["c"])]:
    new = [p for p in pages if p not in found]
    print(query, new)
    if not new:
        break
    found += new
print(found)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
brake ['a', 'b']
brakes []
['a', 'b']
```

The second query has a different text and the same pages. A check on the query alone wouldn't notice. The stop also means that `wheel` is never tried, and that's the price: allow one empty search if your questions need it.
