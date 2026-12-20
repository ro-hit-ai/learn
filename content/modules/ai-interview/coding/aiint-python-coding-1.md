# Python coding round 1: hash maps, windows and two pointers

## 5-minute revision card

**Key rules**

- Repeat the task, ask about odd input, say the simple solution, then the better one. **Then** type.
- "Have I seen this before?" means a `dict` or a `set`.
- "The longest or shortest piece in a row" means a **sliding window**.
- "Pairs in sorted data" means **two pointers**.
- Say the time and memory cost without being asked, and test with a small example aloud.

**3 gotchas**

- `x in some_list` inside a loop. That's O(n²) in disguise.
- The same element used twice: `two_sum([5], 10)`.
- Silence. The interviewer can't give points for what you only think.

**3 interview one-liners**

- *Why is a dict fast?* The hash of the key leads directly to the place, so a lookup is O(1) on average.
- *When do you sort first?* When order removes a loop, and n log n is cheap enough.
- *What does a sliding window save?* Each element enters once and leaves once, so it's O(n) and not O(n²).

---

**Track:** AI Engineer · **Interview prep (stretch)**.

## Mental model

A coding round is like **cooking in front of guests**. They want to see how you work: do you ask about allergies, do you taste, do you clean up? A good dish that appears from a closed kitchen is worth less than you think.

## The 35 minutes

| Minutes | Do |
|---|---|
| 0 to 5 | Say the task in your own words. Ask: can it be empty? Duplicates? How big? What do I return if there's nothing? |
| 5 to 10 | The simple way and its cost. Then the idea that makes it faster |
| 10 to 25 | Type, and say why for each block |
| 25 to 32 | Walk through a small example by hand. Then the odd inputs |
| 32 to 35 | Cost, and what you'd change for a million rows |

If you're stuck for two minutes, say what you're thinking: "I need to know quickly if I've seen the missing number." Often that sentence is the answer.

## Pattern 1: remember what you saw

*Two numbers that add up to the target.* Two loops check every pair: O(n²). Instead, ask at each number: which one would I need, and have I seen it?

```python
# two_sum.py
def two_sum(nums, target):
    seen = {}                               # number -> position
    for j, n in enumerate(nums):
        if target - n in seen:
            return seen[target - n], j
        seen.setdefault(n, j)               # store it after the check, so no number is paired with itself
    return None
```

One pass, O(n) time, O(n) memory. Grouping is the same pattern: find a **key** that's equal for all that belong together. For anagrams that's the sorted letters.

## Pattern 2: the window

*The longest piece without a repeated character.* Move the right end one step at a time. If the new character is already inside, move the left end behind its last place.

```text
a b c a b     window "abc", next is "a" -> window "bca"
```

The trap is `abba`. At the last `a`, its old place is **before** the window. So the left end may only move forward: `start = max(start, last[c] + 1)`.

## Pattern 3: two pointers

*Three numbers with the sum 0.* Sort, fix the first, and search the other two from both ends. Sum too small: move the left pointer. Too big: move the right one. Equal neighbours are skipped, so there are no duplicates. O(n²) and not O(n³).

## Worked example: how it sounds

> "I return positions, and `None` if there's no pair. May numbers repeat? Yes. The simple way compares all pairs, n squared. But at each number I know which partner I need, so I keep the numbers I've seen in a dict. That's one pass. I check before I store, so `[5]` with target 10 doesn't use the 5 twice. With `[3, 3]` and 6: at the second 3, the first is in the dict, so I return 0 and 1."

That's under a minute, and it shows four things: questions, cost, a trap, a test.

## Python that helps

| Need | Use |
|---|---|
| count things | `collections.Counter` |
| list for each key | `defaultdict(list)` or `setdefault` |
| index and value | `enumerate` |
| neighbours | `zip(nums, nums[1:])` |
| sort by two things | `key=lambda x: (-x.score, x.name)` |

Use them, and be ready to explain what's inside.

## Common mistakes

- Typing after 20 seconds, and solving another task than the one asked.
- `s += char` in a long loop. Collect in a list and `"".join` it.
- Changing a list while you loop over it.
- Saying "done" without a test.

## Interview questions

**1. What's the cost of your `group_anagrams`?**
With n words of length k: n times k log k for sorting the letters, and memory for all words. Counting letters instead would be n times k.

**2. Can you do two_sum without extra memory?**
Sort, then two pointers: O(n log n) time. But sorting loses the positions, so I'd keep pairs of number and position.

**3. What if the numbers don't fit into memory?**
Split them by hash into files, so that partners land in related files, and work file by file. Or sort on disk and use two pointers.

**4. Average or worst case for a dict?**
O(1) on average. In the worst case, with many equal hashes, O(n). Python makes the hashes of strings random at each start, so nobody can easily force that.

**5. You found a bug while testing aloud. What do you do?**
Say it, explain the cause, fix it, and test that case again. Finding your own bug is a plus.

## Predict the output

```python
last, start = {}, 0
for i, c in enumerate("abba"):
    start = max(start, last.get(c, -1) + 1)
    last[c] = i
    print(c, start, i - start + 1)

print(sorted(["bb", "a", "cc"], key=lambda w: (-len(w), w)))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
a 0 1
b 0 2
b 2 1
a 2 2
['bb', 'cc', 'a']
```

Without `max`, the last `a` would pull the start back to 1, and the window would contain `b` twice.
