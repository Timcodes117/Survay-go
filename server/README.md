# Survay Go server

A Cloudflare Worker that stores accounts, forms, published copies, responses, files, people and assets. Data is in D1, files are in R2, and Firebase Auth signs people in.

The app uses it when `NEXT_PUBLIC_API_URL` is set. Without that, the app keeps everything in the browser as before.

## Run it on your computer

You need Node 22.12 or newer. Nothing here touches a real account. Use three terminals:

```bash
# 1. Sign-in emulator, on port 9099 (run from server/)
npm install
npm run auth:local

# 2. The server, on port 8787 (run from server/)
cp .dev.vars.example .dev.vars
npm run dev

# 3. The app, on port 3000 (run from the top folder)
cp .env.example .env.local
npm run dev
```

Checks: `npm test` and `npm run typecheck`. The tests run inside the Workers runtime with a real local D1 and R2.

## Put it online

These steps create things in your own Cloudflare and Firebase accounts.

1. **Firebase:** create a project, then turn on Email/Password and Google under Authentication > Sign-in method. Add the app's domain under Authentication > Settings > Authorized domains.
2. **Cloudflare:** from `server/`, run `npx wrangler login`, then:
   ```bash
   npx wrangler d1 create survay-go
   npx wrangler r2 bucket create survay-go-files
   ```
3. **`wrangler.jsonc`:** set `database_id` to the id step 2 printed, `FIREBASE_PROJECT_ID` to your project's id, and `ALLOWED_ORIGINS` to the app's address, such as `https://survaygo.app`.
4. **Deploy:** `npm run db:remote`, then `npm run deploy`. Run `db:remote` again before each deploy that adds a migration.
5. **The app's host:** set `NEXT_PUBLIC_API_URL` to the Worker's address and the three `NEXT_PUBLIC_FIREBASE_*` values from Firebase's web app settings, then rebuild. Leave out the emulator one.

Asset links include the Worker's address and are saved inside forms, so attach a custom domain before people start uploading.

## How it fits together

| File | What it does |
| --- | --- |
| `src/index.ts` | Routes, CORS, error replies, scheduled runs |
| `src/auth.ts` | Checks Firebase tokens and remembers the person |
| `src/forms.ts` | Reading and checking forms, and `openForm`, the one gate to a published form |
| `src/answers.ts` | Checks answers against the published questions |
| `src/routes/` | `account`, `forms` (with settings and responses), `public` (respondents), `people`, `assets` |
| `src/webhooks.ts` | Signing, sending and retrying webhooks |
| `src/files.ts`, `src/cleanup.ts` | Serving files, retention, removing leftovers |
| `migrations/` | The database |

It shares types and validation with the app through `@/lib`, so both apply the same rules.

- **Errors** are `{ "error": { "code", "message" } }` with the codes in `ServiceError`.
- **Publishing** stores a numbered copy of the form. Each response records which copy it answered.
- **Who can open a form:** `everyone` is anyone with the link, and `only-me` is the signed-in owner. `contacts` also lets in only the owner until emailed codes exist, because the server can't yet tell who a visitor is. New forms start as `everyone`.
- **Webhooks** carry `x-survay-signature: t=<seconds>,v1=<hex>`, the HMAC-SHA256 of `<t>.<raw body>` with the signing secret. A failed delivery is tried six more times over about a day.
- **Retention** hides old responses at once and deletes them each night.

## Where quizzes and locked forms go

- **Locked forms:** `form_settings.access` already has `list` and `password`. The email list, one-time codes, encrypted password and visitor sessions get their own tables, and the check goes in `openForm`. Responses hold no email address, so a locked form can stay anonymous.
- **Quizzes:** right answers and points go in a table of their own and never in `pages`, which is public. Scores go in a table keyed by response. Because a response knows its published version, answers can be scored again later.

## Not built yet

- Emails: form notifications, invites, result emails and one-time codes. No email service has been chosen.
- The AI assistant, the planner and Google Forms import still run as stand-ins in the browser.
- Plan limits, including a cap on storage.
