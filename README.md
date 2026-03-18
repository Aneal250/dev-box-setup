# New Machine Setup

A simple checklist app for tracking apps and tools as you set up a new machine (Mac, Linux, or Windows). Check off items as you install them; each entry links to the official download or install page.

## Features

- **Named setups** — Give your checklist a name (e.g. “Work laptop 2025”). Stored in your browser.
- **Machine type** — Choose Mac, Linux, or Windows (default labels update accordingly).
- **Progress** — Overall progress bar and per-category counts. Progress and name are saved in `localStorage`.
- **Export** — Export the checklist as a `.txt` file (markdown-style checkboxes).
- **Reset** — Clear all checkmarks and start over.

## Run locally

Open the app with a local server (recommended so paths resolve correctly):

```bash
npx serve .
```

Then open the URL shown (e.g. `http://localhost:3000`). You can also open `index.html` directly in a browser if your setup allows it.

## Project structure

| File        | Purpose |
|------------|---------|
| `index.html` | Single-page app shell, header, progress, toolbar. |
| `app.js`     | Logic: load/save state from `localStorage`, render categories, toggle checkboxes, export, reset. |
| `data.js`    | **Catalog** — categories and items (id, name, url, optional note). Edit this to customize your checklist. |
| `styles.css` | Layout and theme (dark UI, DM Sans + JetBrains Mono). |

## Customizing the checklist

Edit **`data.js`**. The catalog is a single object `window.SETUP_CATALOG` with:

- `version` — optional, for future use
- `categories` — array of:
  - `id` — unique category id
  - `title` — section heading
  - `description` — optional short text
  - `items` — array of:
    - `id` — unique item id
    - `name` — display name
    - `url` — link for the “Get →” button (install/download page)
    - `note` — optional extra line (e.g. “Mac App Store”)

Add or remove categories and items to match your own setup workflow.

## Tech

- Vanilla HTML, CSS, and JavaScript. No build step.
- State key in `localStorage`: `machine-setup-mvp`.
