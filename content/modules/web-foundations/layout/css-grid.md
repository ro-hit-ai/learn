# CSS Grid

Flexbox lays things out in **one** direction. **Grid** lays them out in **two**: rows *and* columns at the same time.
It's the tool for page layouts, dashboards and card galleries.

## Mental model

Grid is **graph paper**. On the parent you draw the lines (how many columns and rows, and how big).
The children then drop into the cells automatically, or you tell a child exactly which cells to cover.

## Turn it on and define columns

```css
.gallery {
  display: grid;
  grid-template-columns: 200px 1fr 1fr; /* 3 columns */
  gap: 1rem;                            /* space between cells */
}
```

- **`fr`** means "a fraction of the free space". `1fr 1fr` = two equal columns; `2fr 1fr` = two-thirds and one-third.
- `gap` (or `row-gap` / `column-gap`) adds space between cells, never on the outer edges.

## repeat() and minmax()

```css
grid-template-columns: repeat(3, 1fr);                      /* 3 equal columns */
grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); /* as many 220px+ columns as fit */
```

The second line is one of the most useful in CSS: a **responsive card grid with no media queries**.
On a phone you get 1 column, on a laptop 4 or 5, and the columns stretch to fill the row.

## Rows

Rows are created automatically as items fill the columns. You can size them:

```css
grid-template-rows: auto 1fr auto;   /* header, content that grows, footer */
grid-auto-rows: 150px;               /* height of automatically created rows */
```

## Placing items

Grid lines are numbered from 1. A 3-column grid has column lines 1, 2, 3 and 4.

```css
.featured {
  grid-column: 1 / 3;   /* from line 1 to line 3: spans 2 columns */
  grid-row: span 2;     /* covers 2 rows */
}
.full-width { grid-column: 1 / -1; } /* -1 is the last line */
```

## Named areas: a whole page layout

```css
.page {
  display: grid;
  grid-template-columns: 220px 1fr;
  grid-template-rows: auto 1fr auto;
  grid-template-areas:
    "header  header"
    "sidebar main"
    "footer  footer";
  min-height: 100vh;
}
header { grid-area: header; }
aside  { grid-area: sidebar; }
main   { grid-area: main; }
footer { grid-area: footer; }
```

The text in `grid-template-areas` *is* the layout. Each string is a row, each word a cell.

## Alignment

- Inside each cell: `justify-items` (horizontal), `align-items` (vertical); on one item: `justify-self`, `align-self`.
- `place-items: center` centers every item in its cell (a two-word shorthand for both).

## Flexbox or Grid?

| Use **Flexbox** when... | Use **Grid** when... |
|---|---|
| items sit in a single row or column | you need rows and columns together |
| content decides the size (a navbar, a row of buttons) | the layout decides the size (a page, a dashboard, a gallery) |

They work together: a Grid page layout whose header uses Flexbox inside.

## Common mistakes

- **Putting `display: grid` on the items** instead of the container.
- **Counting cells instead of lines.** `grid-column: 1 / 3` spans **two** columns.
- **Using percentages plus `gap`.** `25% 25% 25% 25%` plus gaps overflows; `repeat(4, 1fr)` accounts for the gap.
- **Strings in `grid-template-areas` with different lengths**, or a non-rectangular area. The whole property is then ignored.
- **Using Grid for a simple row of items** that Flexbox handles more simply.

## Interview questions

**1. What is the difference between Flexbox and Grid?**
Flexbox is one-dimensional (a row or a column); Grid is two-dimensional (rows and columns together).

**2. What does the `fr` unit mean?**
A fraction of the free space left in the grid container after fixed sizes and gaps.

**3. What does `repeat(auto-fit, minmax(200px, 1fr))` do?**
It creates as many columns as fit, each at least 200px wide, stretching them to fill the row. That's a responsive grid without media queries.

**4. How do you make an item span two columns?**
`grid-column: span 2;` or `grid-column: 1 / 3;` (from line 1 to line 3).

**5. What are grid template areas?**
Named regions defined with `grid-template-areas`; children are placed with `grid-area: name`. It's a readable way to build page layouts.

## Key points

- `display: grid` + `grid-template-columns` on the parent; children fill the cells.
- `fr` shares free space; `gap` spaces cells.
- `repeat(auto-fit, minmax(X, 1fr))` = instant responsive grid.
- Place items by **line numbers** or **named areas**.
- Grid for 2D layouts, Flexbox for 1D; mix them freely.
