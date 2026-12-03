# CSS basics: selectors, the cascade and specificity

CSS (**C**ascading **S**tyle **S**heets) controls how HTML looks. Writing CSS is easy; knowing **which rule wins**
when several rules target the same element is what makes it predictable.

## Mental model

CSS is a list of **instructions with addresses**: *"to every element matching this selector, apply these styles."*
When two instructions disagree about the same property, the browser runs a **tie-breaker**:
more specific address wins; if equally specific, the one written **later** wins.

## Adding CSS to a page

```html
<link rel="stylesheet" href="styles.css" />   <!-- external file: use this -->
<style> p { color: gray; } </style>            <!-- internal: fine for experiments -->
<p style="color: red">Hi</p>                    <!-- inline: avoid, hard to override -->
```

## Rules and selectors

```css
selector {
  property: value;
}
```

| Selector | Matches | Example |
|---|---|---|
| Type | every element of that tag | `p`, `h1` |
| Class | elements with `class="card"` | `.card` |
| ID | the one element with `id="hero"` | `#hero` |
| Universal | everything | `*` |
| Descendant | `a` anywhere inside `nav` | `nav a` |
| Child | `li` directly inside `ul` | `ul > li` |
| Grouping | both | `h1, h2` |
| Pseudo-class | an element in a state | `a:hover`, `input:focus`, `li:first-child` |
| Attribute | elements with an attribute | `input[type="email"]` |

**Use classes for almost everything.** They're reusable and easy to override. Avoid styling by ID.

## The cascade: who wins?

When two rules set the same property on the same element, the browser compares, in order:

1. **Importance.** `!important` beats normal rules (avoid it; it makes later changes painful).
2. **Specificity.** The more specific selector wins.
3. **Source order.** If specificity is equal, the rule that comes **later** wins.

### Specificity, simplified

Count three numbers: **(IDs, classes/attributes/pseudo-classes, elements)**. Compare left to right.

| Selector | Score |
|---|---|
| `p` | (0, 0, 1) |
| `.card` | (0, 1, 0) |
| `.card p` | (0, 1, 1) |
| `nav .link:hover` | (0, 2, 1) |
| `#hero` | (1, 0, 0) |
| `style="..."` (inline) | beats all of the above |

So `.card p` beats `p`, and one ID beats any number of classes.

## Inheritance

Some properties are **inherited** by children: mostly text ones like `color`, `font-family`, `font-size`, `line-height`.
That's why you set fonts once on `body`. Layout properties (`width`, `margin`, `padding`, `border`) are **not** inherited.

## Units

| Unit | Relative to | Use for |
|---|---|---|
| `px` | fixed pixels | borders, small fixed sizes |
| `rem` | the root (`html`) font size, usually 16px | font sizes, spacing (respects user settings) |
| `em` | the element's own font size | padding that scales with text |
| `%` | the parent's size | widths |
| `vw` / `vh` | 1% of the viewport width / height | full-screen sections |

## Colors

`color: #4f46e5;`, `rgb(79 70 229)`, `hsl(243 75% 59%)`, or names like `tomato`. `background-color` for backgrounds.

## DevTools: your best CSS teacher

Right-click any element and choose **Inspect**. The **Styles** panel shows every rule that applies,
with overridden ones **crossed out**. That's the cascade, explained live. You can edit values there and see the result instantly.

## Common mistakes

- **Forgetting the dot** for a class: `card { }` targets a `<card>` tag, not `class="card"`.
- **Fighting specificity with `!important`.** Lower the specificity of the other rule instead.
- **Styling with IDs**, then being unable to override them with classes.
- **Expecting `margin` or `width` to be inherited.** Only some (mostly text) properties are.
- **A typo silently ignored.** CSS doesn't throw errors; an invalid line is just skipped. DevTools shows it with a warning icon.

## Interview questions

**1. What is the cascade?**
The algorithm that decides which rule applies when several target the same property: importance, then specificity, then source order.

**2. How is specificity calculated?**
Count IDs, then classes/attributes/pseudo-classes, then element selectors; compare left to right. Inline styles beat selectors.

**3. Class vs ID selectors: which should you use?**
Classes. They're reusable and have lower specificity, so they're easy to override. IDs are for unique elements and JS hooks.

**4. What is the difference between `em` and `rem`?**
`em` is relative to the element's own font size (it compounds when nested); `rem` is relative to the root font size.

**5. Which properties are inherited?**
Mostly text-related ones like `color`, `font-*` and `line-height`. Box properties like `margin`, `padding` and `border` are not.

## Key points

- Selectors pick elements; prefer classes.
- Conflicts are settled by importance, then specificity, then order.
- Text styles inherit; box styles don't.
- Use `rem` for sizes and spacing.
- DevTools' Styles panel shows exactly which rule won and why.
