# Survay Go

An AI-assisted visual form and survey builder. Build multi-page forms on a canvas, edit every field in an inspector, reorder pages and fields with drag and drop, and leave comments on fields.

> **Status:** this repository is the **frontend only**. Every screen works end to end against a local service layer (`lib/services`) that stores data in the browser's `localStorage`: accounts, forms, responses, settings and AI chat history. Nothing leaves the browser, so a published link only works in the browser that created it. See [Backend integration](#backend-integration) for how to swap in the real API.

## Features

- **Canvas editor** with zoom (25–200%, Ctrl/Cmd + wheel), pan mode, and page detection while scrolling
- **Multi-page forms**: add, rename, delete and reorder pages from the sidebar
- **Fields**: add from the toolbar or a page's `+` menu, reorder by drag and drop, rename inline
- **Inspector** (right panel): title, description, label, placeholder, options (sortable), accepted file types, size limits, media sizing, visibility, required
- **Accounts**: sign up, log in (email + password, or a mock Google sign-in), protected dashboard routes, account page
- **Forms dashboard**: create (blank or sample), search, rename, duplicate, delete; recent forms in the sidebar
- **Autosave** per form, with a save indicator, rename in the header and a warning before closing with unsaved edits
- **Publish** a form to `/forms/[id]`, preview the draft, publish later edits, unpublish
- **Public form**: all field types, multi-step pages (pages and page breaks), validation (required, email, phone, URL, number range, file size/type), thank-you screen, optional redirect
- **Responses**: trend chart (24h / 7d / 30d), choice summaries, searchable table, response detail, delete, CSV and JSON export, sample-data seeding
- **Settings** that save: webhooks (URL, secret, headers), visibility, redirect, thank-you message, retention, open/closed
- **AI assistant** with a streaming chat interface, per-form history, credits, stop and retry; the mock can add fields and summarize the form
- **Undo / redo** with a 50-step history and Ctrl/Cmd + Z, Ctrl/Cmd + Shift + Z (or Ctrl + Y); only real changes create a step
- **Comments** pinned to fields (comment mode, Esc to exit)
- **Search** (Ctrl/Cmd + F) across fields and form routes
- **Keyboard**: `V` pointer, `H` hand/pan
- **Form tabs**: Editor, Responses, Settings
- Landing page, docs, about, changelog, terms and privacy pages, 404 and error pages, light/dark theme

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

Open `/auth/signup`, create a local account, then create a form from the dashboard. Accounts and data are stored in this browser only.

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
| `/about`, `/docs`, `/changelog`, `/terms`, `/privacy` | Content pages (terms and privacy are drafts) |
| `/auth/login`, `/auth/signup` | Auth screens (redirect to `?next=` after sign-in) |
| `/dashboard` | Forms list (signed in) |
| `/dashboard/recents`, `/account`, `/assets`, `/people` | Workspace pages (assets and people are placeholders) |
| `/dashboard/[id]` | Redirects to the editor |
| `/dashboard/[id]/editor` | Form editor |
| `/dashboard/[id]/responses` | Responses |
| `/dashboard/[id]/settings` | Form settings |
| `/forms/[id]` | Public form (`?preview=1` shows the owner's draft) |

## Project structure

```
app/                      Next.js routes (see table above)
components/
  ui/                     shadcn/ui primitives
  auth/                   Route guard, auth form pieces
  chat/                   AI assistant panel
  dashboard/              Forms grid, dialogs, empty/error states
  editor/                 Editor header (title, save state, publish menu)
  editable/               Canvas element wrapper and field comments
  form/                   Element renderer, draft inputs, element picker, tabs
  inspector/              Properties panel
  landing/                Landing page sections
  tools/                  Floating toolbar (tools, add element, search, share)
  app-sidebar.tsx         Sidebar shell
  nav-main.tsx            Pages/fields tree with drag and drop
contexts/
  app.ts                  Zustand store: form pages, selection, undo/redo, comments
  auth.tsx                Auth context (user, sign in/up/out) over api.auth
  form-workspace.tsx      Loads one form into the store, autosaves, publish/rename
  chat.ts                 AI chat store: per-form history, streaming, credits
hooks/                    Editor zoom, form actions, sidebar state, misc
lib/
  services/               Data layer: interfaces + local implementations (see below)
  form/                   Field factories, element groups and icons, sample form,
                          respondent steps/validation, response export
  types/                  Field and page types, form validation/normalization
  content/landing.ts      Landing page copy
```

## Architecture notes

- **Single source of truth.** All form edits go through the store (`setFormPages` or `updateElementById`). Every change is validated and normalized by `validateAndNormalizeForm` (`lib/types/runtime-form.ts`) before it is committed. Invalid payloads are rejected and surfaced as validation issues; unknown field types fall back to a description block; duplicate ids are renamed.
- **Undo/redo** stores whole-form snapshots and skips commits that don't change the form.
- **Inputs commit on blur or Enter** (`components/form/draft-input.tsx`), so typing does not flood the history.
- **The renderer is editor-agnostic.** `FormElementRenderer` takes `value`/`onChange` and has no store dependency, so the public form page can reuse it.

## Backend integration

The planned backend (Cloudflare Workers + D1 + R2, Gemini called from a Worker, Firebase Auth verified with jose) is not in this repo. All data access already goes through one object:

```ts
import { api } from "@/lib/services";
api.forms.list();            // FormsService
api.responses.submit(...);   // ResponsesService
api.settings.save(...);      // SettingsService
api.auth.signInWithEmail();  // AuthService
api.ai.stream(...);          // AiService (async iterable of stream events)
```

`lib/services/index.ts` wires the local implementations. To move to the real API, write HTTP implementations of the same interfaces (each file exports its interface next to the local version) and swap them in there. Screens don't change.

- **Contracts** live in `lib/services/types.ts` (`FormRecord`, `FormSummary`, `FormSettings`, `PublicForm`, `FormResponse`, `ChatStreamEvent`, `ServiceError` codes). Have the Worker return the same shapes.
- **Auth:** replace `localAuthService` with Firebase Auth on the client. `getIdToken()` should return the Firebase ID token so the HTTP services can send it as `Authorization: Bearer`.
- **Forms:** a form has a working copy (`pages`) and a published snapshot (`publishedPages`). `getPublic` must never return owner-only data such as webhook secrets.
- **Responses:** file answers are stored as metadata (`{ kind: "file", name, size, type }`) until uploads go to R2. Retention is applied when listing; the Worker should do it on a schedule.
- **Webhooks and notification emails** are saved but not sent. Delivery belongs in the Worker (it can sign payloads and avoid CORS).
- **AI:** `api.ai.stream()` yields `{ type: "text" | "action" | "done" }` events. A Worker route can stream newline-delimited JSON from Gemini and map tool calls to `action` events (today only `addField`).
- **Dev helpers:** the Responses tab can seed sample responses (`api.responses.seedSample`). Remove the button or hide it behind a flag in production.

## License

Private project. All rights reserved.
