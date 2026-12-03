# Tailwind CSS basics

**Tailwind** is a CSS framework of small, single-purpose **utility classes** that you combine in your HTML:
`p-4` is padding, `text-center` centers text, `bg-indigo-600` sets a background. This app itself is styled with Tailwind,
and so will your React projects be.

## Mental model

Plain CSS is like **writing a recipe card** for each dish (a `.card` rule) and then pointing to it.
Tailwind is like a **spice rack**: dozens of labelled jars (utilities) you combine right where you cook (in the HTML).
You stop inventing class names and jumping between files; the design system (spacing scale, colors) is built into the jar labels.

## Same card, two ways

Plain CSS:

```html
<div class="card">Hello</div>
<style>
  .card { padding: 1rem; border-radius: 0.75rem; background: white; box-shadow: 0 1px 3px rgb(0 0 0 / 0.1); }
</style>
```

Tailwind:

```html
<div class="p-4 rounded-xl bg-white shadow">Hello</div>
```

## Trying it with no setup

For practice, the Tailwind Play CDN script compiles classes in the browser:

```html
<script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
```

That's for learning only. Real projects install Tailwind with npm (this app uses the `@tailwindcss/vite` plugin),
so only the classes you use end up in a small CSS file.

## The class vocabulary

| You want | Classes |
|---|---|
| Spacing (1 unit = 0.25rem = 4px) | `p-4` padding, `px-6` left+right, `mt-2` margin-top, `gap-3` |
| Size | `w-full`, `max-w-md`, `h-12`, `min-h-screen` |
| Text | `text-sm`, `text-2xl`, `font-bold`, `text-slate-600`, `text-center` |
| Color and background | `bg-indigo-600`, `text-white`, `border-slate-200` (shades 50 to 950) |
| Borders and corners | `border`, `border-2`, `rounded`, `rounded-xl`, `rounded-full` |
| Flexbox | `flex`, `flex-col`, `items-center`, `justify-between`, `flex-1`, `flex-wrap` |
| Grid | `grid`, `grid-cols-3`, `col-span-2` |
| Effects | `shadow`, `opacity-50`, `transition` |

## States and breakpoints are prefixes

```html
<button class="bg-indigo-600 hover:bg-indigo-500 focus-visible:outline-2 disabled:opacity-50">Save</button>

<!-- mobile first: 1 column, 2 from the md breakpoint (768px), 3 from lg (1024px) -->
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"></div>

<!-- dark mode -->
<div class="bg-white text-slate-900 dark:bg-slate-900 dark:text-white"></div>
```

`md:` means "from the md breakpoint **and up**". It's mobile first, exactly like `min-width` media queries.

## Avoiding repetition

Long class lists repeated everywhere get messy. The fixes, in order of preference:

1. **Make a component** (in React: a `<Button>` component). The classes live in one place.
2. **Loop** over data instead of copy-pasting markup.
3. As a last resort, define your own class with `@apply` in CSS (this app does that for `.btn` and `.card`).

## Is it "just inline styles"?

No. Inline styles can't do hover states, breakpoints or dark mode, and they don't follow a design scale.
Tailwind's classes are constrained to a consistent spacing and color system, which is why designs stay tidy.

## Common mistakes

- **Building class names dynamically**, like `` `bg-${color}-500` ``. Tailwind only generates classes it can find written
  in full in your files. Write full names: `color === 'red' ? 'bg-red-500' : 'bg-blue-500'`.
- **Forgetting that breakpoints are min-width.** `md:hidden` hides on medium screens *and larger*, not only medium.
- **Using the Play CDN in production.** Install Tailwind properly.
- **Copy-pasting the same 15 classes** instead of extracting a component.
- **Learning Tailwind instead of CSS.** Tailwind is CSS with short names; you still need the box model, flexbox and grid.

## Interview questions

**1. What is utility-first CSS?**
Styling by composing small single-purpose classes (like `p-4` or `flex`) in the markup instead of writing a custom class per component.

**2. What are the pros and cons of Tailwind?**
Pros: fast, consistent design scale, no naming, small final CSS. Cons: long class lists in markup, a learning curve for the names.

**3. How does Tailwind handle responsive design?**
Breakpoint prefixes like `md:` and `lg:` apply a utility from that width and up (mobile first).

**4. Why can't you build class names with string interpolation?**
Tailwind scans your source files for complete class names at build time; a name assembled at runtime is never found, so its CSS is never generated.

**5. How do you avoid repeating the same long class lists?**
Extract a component (or loop over data). `@apply` in a CSS file is a fallback.

## Key points

- Tailwind = small utility classes composed in HTML.
- Spacing scale: 1 unit = 4px (`p-4` = 16px).
- Prefixes for states (`hover:`), breakpoints (`md:`) and dark mode (`dark:`).
- Breakpoint prefixes are mobile first (min-width).
- Write full class names, and extract components to avoid repetition.
