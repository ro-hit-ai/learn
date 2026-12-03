# The DOM and events

So far your JavaScript has only printed to the console. The **DOM** is how JavaScript reads and changes the page,
and **events** are how it reacts to the user. You'll use both for the Week 1 todo project, and they're what React does for you underneath.

## Mental model

When the browser reads your HTML, it builds a **family tree of objects**: `document` at the top, then `html`, `body`,
and every element as a child node. That tree is the **DOM** (Document Object Model). JavaScript can **find** a node,
**change** it, **add** or **remove** nodes, and the browser redraws the page to match.
Events are the **doorbells** on those nodes: you attach a listener ("when this rings, run my function"), and a ring
**bubbles up** the tree from the clicked element through every ancestor.

## Loading your script

```html
<script src="app.js" defer></script>
```

`defer` runs the script after the HTML is parsed, so the elements exist. (You can also put the script at the end of `<body>`,
or use `type="module"`, which defers automatically.)

## Finding elements

```js
const title = document.querySelector('h1');            // first match (any CSS selector)
const form = document.querySelector('#todo-form');
const items = document.querySelectorAll('.todo');      // all matches (a NodeList: use for...of or forEach)
const input = document.getElementById('todo-input');
```

`querySelector` returns `null` if nothing matches. Most "Cannot read properties of null" errors come from a wrong selector
or a script that ran before the HTML existed.

## Changing elements

```js
title.textContent = 'My todos';            // set text (safe)
input.value = '';                          // a form field's value
link.setAttribute('href', '/about');
card.classList.add('done');                // add / remove / toggle CSS classes
card.classList.toggle('hidden');
box.style.backgroundColor = 'tomato';      // inline style (prefer classes)
```

**`textContent` vs `innerHTML`:** `innerHTML` parses a string as HTML. Never put user input into it: a "todo" like
`<img src=x onerror=alert(1)>` would run code. That's a cross-site scripting (**XSS**) attack. Use `textContent` for text.

## Creating and removing elements

```js
const li = document.createElement('li');
li.textContent = 'Learn the DOM';
li.classList.add('todo');
list.append(li);          // add as the last child

li.remove();              // remove it from the page
```

## Events

```js
button.addEventListener('click', (event) => {
  console.log('clicked', event.target);
});

form.addEventListener('submit', (event) => {
  event.preventDefault();          // stop the browser reloading the page
  const text = input.value.trim();
  if (!text) return;
  addTodo(text);
  form.reset();
});
```

Common events: `click`, `submit`, `input` (every keystroke), `change`, `keydown`, `DOMContentLoaded`.
The **event object** tells you what happened: `event.target` (the element that was clicked), `event.key` (which key), and more.

## Bubbling and event delegation

A click on a `<button>` inside an `<li>` inside a `<ul>` fires on the button, then the `li`, then the `ul`, up to `document`.
That lets **one listener on the parent** handle clicks on many children, even children added later:

```js
list.addEventListener('click', (event) => {
  const button = event.target.closest('button.delete');
  if (!button) return;                     // the click wasn't on a delete button
  button.closest('li').remove();
});
```

This is **event delegation**. It's simpler and faster than adding a listener to every item.

## Rendering from data

A clean pattern, and exactly what React automates: keep your data in an array and redraw the list from it.

```js
let todos = [];

function render() {
  list.replaceChildren();                  // clear the list
  for (const todo of todos) {
    const li = document.createElement('li');
    li.textContent = todo.text;
    list.append(li);
  }
}
```

## Common mistakes

- **Running the script before the HTML exists** (no `defer`), so `querySelector` returns `null`.
- **Wrong selector:** `querySelector('todo')` instead of `'.todo'` or `'#todo'`.
- **Forgetting `event.preventDefault()`** on form submit, so the page reloads and your changes vanish.
- **`innerHTML` with user input**, which opens an XSS hole.
- **Adding a listener to every item** (including items that don't exist yet) instead of delegating.
- **Calling the handler instead of passing it:** `addEventListener('click', handleClick())`.

## Interview questions

**1. What is the DOM?**
The browser's tree of objects representing the page, which JavaScript can read and change.

**2. What is the difference between `textContent` and `innerHTML`?**
`textContent` sets plain text safely; `innerHTML` parses HTML, which is dangerous with user input (XSS).

**3. What is event bubbling?**
After an event fires on an element, it travels up through each ancestor, triggering their listeners for that event too.

**4. What is event delegation and why use it?**
Handling events for many children with one listener on their parent, using `event.target`. It needs fewer listeners and works for elements added later.

**5. What do `preventDefault` and `stopPropagation` do?**
`preventDefault` cancels the browser's default action (a form submitting, a link navigating); `stopPropagation` stops the event from bubbling further.

## Key points

- The DOM is a tree of objects; `querySelector` finds nodes.
- Change text with `textContent`, classes with `classList`; build nodes with `createElement` and `append`.
- `addEventListener` plus the event object; `preventDefault` on form submits.
- Events bubble, so delegate from a parent.
- Keep data in an array and re-render from it: that's the idea React is built on.
