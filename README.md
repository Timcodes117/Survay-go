# Survay Go

An AI-assisted visual form and survey builder. Build multi-page forms on a canvas, edit every field in an inspector, reorder pages and fields with drag and drop, and leave comments on fields.

> **Status:** this repository is the **frontend only**. There is no backend yet, so forms live in memory (a sample form loads on start), the AI assistant shows placeholder messages, the responses chart uses sample data, and the public form page (`/forms/[id]`) is a stub. See [Backend integration](#backend-integration) for where real data plugs in.

## Features

- **Canvas editor** with zoom (25–200%, Ctrl/Cmd + wheel), pan mode, and page detection while scrolling
- **Multi-page forms**: add, rename, delete and reorder pages from the sidebar
- **Fields**: add from the toolbar or a page's `+` menu, reorder by drag and drop, rename inline
- **Inspector** (right panel): title, description, label, placeholder, options (sortable), accepted file types, size limits, media sizing, visibility, required
- **Undo / redo** with a 50-step history; only real changes create a step
- **Comments** pinned to fields (comment mode, Esc to exit)
- **Search** (Ctrl/Cmd + F) across fields and form routes
- **Keyboard**: `V` pointer, `H` hand/pan
- **Form tabs**: Editor, Responses (chart), Settings (webhooks, visibility, retention)
- Landing page, login and sign-up screens, light/dark theme

### Field types

| Group | Types |
| --- | --- |
| Layout & display | Heading + description, heading, description, Markdown, divider, media (image/video), page break |
| Basic inputs | Text, textarea, number, email, phone (password is supported by the schema) |
| Choices | Radio, checkbox, select |
| File & media | File upload, image upload (signature is supported by the schema) |
| Advanced | Date, time, address, URL |

## Tech stack

- **Next.js 16** (App Router) and **React 19**, TypeScript 5 (strict)
- **Tailwind CSS 4** with shadcn/ui (Radix primitives)
- **Zustand 5** for editor state
- **dnd-kit** for drag and drop, **react-zoom-pan-pinch** for the canvas
- **Recharts 3** for charts, **framer-motion** for animation
- **react-markdown** + remark-gfm for Markdown fields
- **Biome 2** for linting and formatting

## Getting started

Requires Node.js 20+.

```bash
npm install
npm run dev        # http://localhost:3000
```

Open `/dashboard/<any-id>/editor` (for example `/dashboard/demo/editor`); `/dashboard/<id>` redirects there.

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build (also type checks) |
| `npm run start` | Serve the production build |
| `npm run lint` | `biome check` (lint + format check) |
| `npm run format` | Format with Biome |

## Routes

| Route | Page |
| --- | --- |
| `/` | Landing page |
| `/auth/login`, `/auth/signup` | Auth screens (UI only) |
| `/dashboard/[id]` | Redirects to the editor |
| `/dashboard/[id]/editor` | Form editor |
| `/dashboard/[id]/responses` | Responses chart (sample data) |
| `/dashboard/[id]/settings` | Form settings and webhooks (UI only) |
| `/dashboard/account`, `/assets`, `/people`, `/recents` | Placeholder pages |
| `/forms/[id]` | Public form page (stub) |

## Project structure

```
app/                      Next.js routes (see table above)
components/
  ui/                     shadcn/ui primitives
  chat/                   AI assistant panel
  editable/               Canvas element wrapper and field comments
  form/                   Element renderer, draft inputs, element picker, tabs
  inspector/              Properties panel
  landing/                Landing page sections
  tools/                  Floating toolbar (tools, add element, search, share)
  app-sidebar.tsx         Sidebar shell
  nav-main.tsx            Pages/fields tree with drag and drop
contexts/app.ts           Zustand store: form pages, selection, undo/redo, comments
hooks/                    Editor zoom, form actions, sidebar state, misc
lib/
  form/                   Field factories, element groups and icons, sample form
  types/                  Field and page types, form validation/normalization
  content/landing.ts      Landing page copy
```

## Architecture notes

- **Single source of truth.** All form edits go through the store (`setFormPages` or `updateElementById`). Every change is validated and normalized by `validateAndNormalizeForm` (`lib/types/runtime-form.ts`) before it is committed. Invalid payloads are rejected and surfaced as validation issues; unknown field types fall back to a description block; duplicate ids are renamed.
- **Undo/redo** stores whole-form snapshots and skips commits that don't change the form.
- **Inputs commit on blur or Enter** (`components/form/draft-input.tsx`), so typing does not flood the history.
- **The renderer is editor-agnostic.** `FormElementRenderer` takes `value`/`onChange` and has no store dependency, so the public form page can reuse it.

## Backend integration

The planned backend (Cloudflare Workers + D1 + R2, Gemini called from a Worker) is not in this repo. The intended seams:

- **Load a form:** call `useApp.getState().loadFormPages(json)` with the API payload. It validates the data, replaces the form and resets history.
- **Save a form:** read `useApp.getState().formPages` (already normalized) and send it to the API, e.g. on a debounce or on Publish.
- **Sample data:** `lib/form/sample-form.ts` is only the initial demo state; remove it once forms load from the API.
- **AI assistant:** `ChatPanel` accepts `messages`, `onSend`, `loading` and `disabled` props.
- **Responses:** replace the sample `chartData` in `app/dashboard/[id]/responses/page.tsx`.

## License

Private project. All rights reserved.
