# New Machine Setup

A checklist app for tracking apps and tools as you set up a new machine. Pick your **role** and **platform** to see a tailored list; check off items as you install them.

## Features

- **Named setups** — Give your checklist a name (e.g. “Work laptop 2025”). Stored in your browser.
- **Role-based lists** — Office/everyday user, kids & family, software engineer, data analyst, mobile developer, or DevOps/platform. Items are tagged in `data.js`; untagged items (e.g. Chrome, 1Password) appear for every role.
- **Machine type** — Mac, Linux, or Windows. Platform-specific download links and Mac-only tools (e.g. Xcode, Homebrew) are filtered automatically.
- **Progress** — Overall progress bar and per-category counts based on **visible** items only. Saved in `localStorage`.
- **Export** — Text export with checkboxes, notes, and URLs; JSON export for full backup.
- **Import** — Restore setup name, role, machine type, and checkmarks from a JSON export.
- **Reset** — Clear all checkmarks and start over.

## Run locally

```bash
npx serve .                                                                                                           
```
                                                                                                                                                                                                                                                                                                                                                                                                                                
Then open the URL shown (e.g. `http://localhost:3000`). You can also open `index.html` directly in a browser if your setup allows it.

## Project structure

| File         | Purpose |
|-------------|---------|
| `index.html` | App shell, role/machine filters, progress, toolbar. |
| `app.js`     | State, filtering, render, export/import, catalog version pruning. |
| `data.js`    | **Catalog** — roles, categories, and items. Edit this to customize. |
| `styles.css` | Layout and dark theme. |

## Customizing the checklist

Edit **`data.js`**. The catalog is `window.SETUP_CATALOG` with:

- `version` — bump when you change item IDs; stale checkmarks are pruned on load.
- `roles` — `{ id, label, description? }` for the role dropdown.
- `categories` — array of:
  - `id`, `title`, `description?`
  - `items` — array of:
    - `id` — unique item id (required)
    - `name` — display name (required)
    - `url` — string, or `{ mac, linux, windows }` for platform-specific links
    - `note` — optional extra line
    - `roles` — optional array of role ids; omit to show for all roles
    - `platforms` — optional array of `mac` / `linux` / `windows`; omit for all platforms

## Tech

- Vanilla HTML, CSS, and JavaScript. No build step.
- State key in `localStorage`: `machine-setup-mvp`.

## License

[MIT](LICENSE) © Nnaemeka Anaele
