# HTML semantics and forms

**HTML** describes the *structure and meaning* of a page: this is a heading, this is navigation,
this is a form. CSS (next lessons) decides how it looks.


## Mental model

HTML is the **skeleton and the labels** of a page. A semantic tag is a labelled box ("this is navigation",
"this is the main content") that people *and* machines (screen readers, search engines) can read.
A **form** is an envelope: each field's `name` is the label on what you put inside, and
`action` and `method` say where and how to send it.

## The page skeleton

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>My landing page</title>
    <link rel="stylesheet" href="styles.css" />
  </head>
  <body>
    <!-- everything you see goes here -->
  </body>
</html>
```

In VS Code, type `!` in an empty `.html` file and press **Tab** to get this skeleton.

## Semantic elements

"Semantic" means the tag says what the content **is**, not how it looks.

| Element | Use it for |
|---|---|
| `<header>` | the top of the page (logo, title, navigation) |
| `<nav>` | a block of main navigation links |
| `<main>` | the main content; only **one** per page |
| `<section>` | a themed group of content, usually with its own heading |
| `<article>` | a self-contained item (a blog post, a product card) |
| `<aside>` | side content (related links, an ad) |
| `<footer>` | the bottom of the page or of a section |
| `<h1>` to `<h6>` | headings: one `<h1>` per page, and don't skip levels |

Why bother, when a `<div>` looks the same?

- **Accessibility:** screen readers let users jump straight to `<nav>` or `<main>`.
- **SEO:** search engines understand the page better.
- **Readability:** your code explains itself.

Use `<div>` and `<span>` only when no semantic element fits (for example, a wrapper just for styling).

## Forms

```html
<form action="/subscribe" method="post">
  <label for="email">Email</label>
  <input id="email" name="email" type="email" required />

  <label for="message">Message</label>
  <textarea id="message" name="message" minlength="10"></textarea>

  <button type="submit">Send</button>
</form>
```

- **`<label for="x">`** is linked to the input with `id="x"`. Clicking the label focuses the input,
  and screen readers read the label aloud. A `placeholder` is **not** a replacement for a label.
- **`name`** is the key the value is sent under (`email=asha@example.com`). No `name`, no data.
- **`type`** picks the right keyboard on phones and adds checks: `email`, `password`, `number`, `tel`, `url`, `date`, `checkbox`, `radio`.
- **Built-in validation:** `required`, `minlength`, `maxlength`, `min`, `max`, `pattern`.
  The browser refuses to submit and shows a message, with no JavaScript needed.
- Other fields: `<textarea>` for long text, `<select>` with `<option>`s for a dropdown.
- Group related radio buttons or checkboxes in a `<fieldset>` with a `<legend>`.

Browser validation is for convenience. A server must **always** validate again, because anyone can bypass the browser.

## Common mistakes

- **"Div soup"**: every block is a `<div>`. Use the semantic element that fits.
- **Choosing headings by size.** Use `<h3>` because it's a sub-sub-heading, not because it looks smaller. Style size with CSS.
- **Placeholder instead of label.** The placeholder disappears when you type and many screen readers skip it.
- **`for` not matching `id`.** The label is no longer connected to its input.
- **Missing `name`.** The field's value is never sent.
- **A `<button>` inside a form with no `type`.** It defaults to `submit` and submits the form unexpectedly. Use `type="button"` for other buttons.

## Interview questions

**1. What is semantic HTML and why does it matter?**
Using elements that describe meaning (`nav`, `main`, `article`). It improves accessibility, SEO and readability.

**2. When do you use `section`, `article` and `div`?**
`article` for self-contained content, `section` for a themed group with a heading, `div` only as a meaningless wrapper for styling.

**3. How do you connect a label to an input, and why?**
`<label for="email">` with `<input id="email">` (or wrap the input in the label). Clicking the label focuses the input and screen readers announce it.

**4. What is the difference between `method="get"` and `method="post"`?**
GET puts the data in the URL query string (fine for searches). POST sends it in the request body (for creating data or sensitive values).

**5. What is the difference between `id` and `name` on an input?**
`id` identifies the element in the page (labels, CSS, JS). `name` is the key used when the form data is sent.

## Key points

- HTML is structure and meaning; CSS is looks.
- Prefer `header`, `nav`, `main`, `section`, `article`, `footer` over plain `div`s.
- One `<h1>`, then headings in order.
- Every input gets a `<label for>` that matches its `id`, and a `name`.
- Use the right `type` and validation attributes; validate again on the server.
