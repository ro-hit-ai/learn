# Controlled vs uncontrolled inputs

An input can keep its own value (the DOM's way) or have React hold it. Knowing the difference prevents most form bugs.

## Mental model

A **controlled** input is a **puppet**: React holds the strings, and the box shows exactly what React says. An **uncontrolled** input is a **notebook** the user writes in; you open it and read it only when you need to.

## Controlled

```jsx
const [name, setName] = useState('');
<input value={name} onChange={(e) => setName(e.target.value)} />
```

`value` + `onChange`. The state always matches the screen, so you can validate as you type, disable buttons and format input.

## Other controls

```jsx
<textarea value={bio} onChange={(e) => setBio(e.target.value)} />
<input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
<select value={plan} onChange={(e) => setPlan(e.target.value)}>...</select>
```

## One state object for many fields

```jsx
const [form, setForm] = useState({ name: '', email: '' });
const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });
```

## Uncontrolled

```jsx
function Subscribe() {
  function handleSubmit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    console.log(data.email);
  }
  return (
    <form onSubmit={handleSubmit}>
      <input name="email" type="email" defaultValue="" />
      <button>Subscribe</button>
    </form>
  );
}
```

Use `defaultValue` for the starting value. A `ref` can also read a single input. File inputs are **always** uncontrolled.

## Submit

Handle `onSubmit` on the form (so Enter works), and call `preventDefault()`.

## Common mistakes

- `value` without `onChange`: the field becomes read-only.
- Starting with `undefined` then setting a string: "changing an uncontrolled input to be controlled". Start with `''`.
- Using `value` for checkboxes instead of `checked`.
- Handling the button's click instead of the form's submit.
- Forgetting `preventDefault()`, so the page reloads.

## Interview questions

**1. What is a controlled component?**
A form element whose value is driven by React state and updated through onChange.

**2. What is an uncontrolled component?**
One where the DOM keeps the value and you read it with a ref or FormData when needed.

**3. When would you choose uncontrolled?**
Simple forms read only on submit, file inputs, or integrating non-React code.

**4. Why does React warn about switching from uncontrolled to controlled?**
The value started as undefined and later became defined, changing who owns the input.

**5. Why use onSubmit on the form rather than onClick on the button?**
It also fires when the user presses Enter and respects native validation.

## Key points

- Controlled: `value`/`checked` + `onChange`.
- Uncontrolled: `defaultValue`, read with FormData or a ref.
- Initialise controlled values with `''` or `false`.
- Submit via `onSubmit` + `preventDefault`.
