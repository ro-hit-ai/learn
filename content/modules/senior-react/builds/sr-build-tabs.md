# Build: tabs

## 5-minute revision card

**Key rules**

- Only the selected tab is in the Tab order.
- Arrows move between tabs.
- Each panel is labelled by its tab.
- Selected state is announced.
- Decide whether hidden panels stay mounted.

**3 gotchas**

- Unmounting a panel loses typed input.
- Automatic activation can be costly when panels load data.
- Links that change pages are navigation, not tabs.

**3 interview one-liners**

- *Roving tabindex?* One item has 0, the others -1.
- *Keep state?* Hide panels instead of removing them.
- *Deep link?* Put the selected tab in the URL.

---

**Track:** Senior · **Level:** BUILD.

## Mental model

**Dividers in a binder**: one section faces you; flipping does not empty the others.

## Structure

```text
tablist > tab[aria-selected][aria-controls][tabindex 0 or -1]
tabpanel[aria-labelledby]
```

## Activation

```text
automatic: focus selects          (cheap panels)
manual:    Enter or Space selects (expensive panels)
```

## Roving index

```js
const tabIndexes = (n, selected) => Array.from({ length: n }, (_, i) => (i === selected ? 0 : -1));
console.log(tabIndexes(3, 1).join());   // -> -1,0,-1
```

## Common mistakes

- - Every tab in the Tab order.
- - Panels without labels.
- - Losing form input on switch.
- - Tabs used for page navigation.
- - Selection lost on refresh when it matters.

## Interview questions

**1. What is roving tabindex?**
Keeping a single item tabbable and moving focus with arrows inside a composite widget.

**2. Automatic versus manual activation?**
Whether focusing a tab selects it or a key press is needed.

**3. How keep panel state?**
Keep panels mounted and hidden, or lift state up.

**4. How lazy-load panels?**
Mount on first selection and then keep them.

**5. Which roles?**
tablist, tab and tabpanel.

## Predict the output

This component is rendered once, **without** Strict Mode. Write down the console output **before** scrolling to the end.

```jsx
import { useState, useEffect } from 'react';

function Panel({ name }) {
  useEffect(() => { console.log('mount', name); return () => console.log('unmount', name); }, [name]);
  return null;
}

export default function App() {
  const [tab, setTab] = useState('a');
  useEffect(() => { setTab('b'); }, []);
  return tab === 'a' ? <Panel key="a" name="a" /> : <Panel key="b" name="b" />;
}
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
mount a
unmount a
mount b
```

A different key means a different instance, so the first is removed before the second is set up.
