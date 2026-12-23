# वंशावली — Vanshavali

[![CI](https://github.com/aakarshsingh/katari-vanshavali/actions/workflows/ci.yml/badge.svg)](https://github.com/aakarshsingh/katari-vanshavali/actions/workflows/ci.yml)
[![CodeQL](https://github.com/aakarshsingh/katari-vanshavali/actions/workflows/codeql.yml/badge.svg)](https://github.com/aakarshsingh/katari-vanshavali/actions/workflows/codeql.yml)

A bilingual (English / हिन्दी) family tree for the web, styled after hand-drawn Indian *vamshavalis*: sepia ink on parchment. Relatives can browse, search, contribute to and print the tree; admins review and curate the changes.

**Live:** <https://katari-vanshavali-production.up.railway.app/>

Built with Express, PostgreSQL and plain JavaScript + SVG. There is no frontend framework and no build step.

## Features

**Viewing**

- Switch the whole tree, title included, between English and Hindi
- Search by English or Hindi name, spouses included
- Pan, zoom, collapse branches, and navigate with a minimap
- Hover a card to trace that person's line back to the root
- Couples drawn as paired cards; bloodline cards coloured by generation
- The oldest ancestors shown as a compact strip above the main tree

**Editing**

- Locked by default, so visitors can't change anything by accident
- Add, edit, re-parent and delete people from the cards, a right-click menu or the toolbar
- Type a name in English and Claude suggests Devanagari spellings. The first fills an empty Hindi field; an existing value is never overwritten
- Public version history of applied and reverted changes

**Exporting**

- PNG, or PDF at A1, A2 or A3 size in landscape or portrait
- "Review" PDF on A4: a one-page overview of the tree followed by a card list of everyone
- Rendered in the browser with self-hosted fonts and libraries, so Devanagari prints correctly

**Admin console**

- Optional approval queue with before → after diffs: approve, edit and approve, or reject
- Revert any applied change
- Control whether birth and death years are public
- Edit any person, and manage the ancestor strip as one ordered list

## Quick start

You need Node.js 20, 22 or 24+ (CI runs on 24). This runs the whole app on an in-memory database, with no PostgreSQL required:

```bash
git clone https://github.com/aakarshsingh/katari-vanshavali.git
cd katari-vanshavali
npm install
npm run dev:mock
```

Open <http://localhost:3000>. The tree starts empty and resets on every restart. Unlock it in the toolbar, then use **Add** to create the first person.

### Optional seed data

`dev:mock` loads `docs/seed.json` if it exists. The file is gitignored because it is meant for real family data. IDs must be UUIDs:

```json
{
  "title_en": "Example Lineage",
  "title_hi": "वंशावली",
  "persons": [
    { "id": "00000000-0000-4000-8000-000000000001", "name_en": "Ram", "name_hi": "राम", "gender": "M" },
    { "id": "00000000-0000-4000-8000-000000000002", "name_en": "Asha", "name_hi": "आशा", "gender": "F" }
  ],
  "relationships": [
    {
      "parent_id": "00000000-0000-4000-8000-000000000001",
      "child_id": "00000000-0000-4000-8000-000000000002"
    }
  ]
}
```

## Running with PostgreSQL

```bash
cp .env.example .env   # then fill in the values below
npm start
```

| Variable | Required | Purpose |
|----------|----------|---------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Recommended | Signs admin sessions. If unset, a random secret is used and admins are logged out on every restart |
| `ANTHROPIC_API_KEY` | For Hindi suggestions | Without it everything else works, and Hindi names are typed by hand |
| `PORT` | No | Defaults to `3000` |

The server applies migrations on startup and creates an empty tree on first load. Migrations are additive and safe to re-run; `npm run migrate` runs them on their own.

## Admin console

The console is at **`/admin.html`** and is not linked from the public page.

> [!IMPORTANT]
> The first person to open `/admin.html` on a new deployment can create the admin account. Do this yourself as soon as you deploy.

Two defaults to know about:

- **Approval is off.** Until you turn on *Require approval*, anyone who can open the site can unlock the tree and edit or delete people. Changes are recorded in the history and can be reverted.
- **Years are hidden.** Birth and death years stay out of the public API until you enable them, separately for deceased and living people. The public tree never includes a living person's death year or anyone's `notes`.

Names, spouses, genders, relationships and living/deceased status are always public.

## Development

| Command | What it does |
|---------|--------------|
| `npm run dev:mock` | Runs the app on an in-memory database |
| `npm test` | Runs the Jest suite; no database or API key needed |
| `npm run migrate` | Applies database migrations |
| `node scripts/export-smoke.js` | Checks real PNG and PDF exports in Chromium. Needs `dev:mock` running with seed data, and `npx playwright install chromium` once |

Pull requests run the tests, CodeQL and a dependency review. Dependabot keeps npm packages and GitHub Actions up to date.

### Project layout

```
server.js            Express entry point
src/
  routes/            API endpoints
  services/          Applying changes; queue and history records
  serializers/       Decides which person fields the public can see
  lib/               Decides which person fields the public can write
  middleware/        Admin auth and input validation
  auth/              Password hashing and session tokens
  db/                Connection, migrations, in-memory database
public/
  index.html         The family tree
  admin.html         The admin console
  js/                Layout, rendering, editing and export
  js/admin/          Admin console code
  css/ fonts/ vendor/
scripts/             In-memory dev server and export checks
tests/               Jest suites
```

Frontend files are classic scripts that share the global scope, so their order in `index.html` matters.

### API

| Route | Purpose |
|-------|---------|
| `/api/tree` | Read the full tree; edit its title |
| `/api/persons`, `/api/relationships` | Create and delete; people can also be updated |
| `/api/changes` | Submit, list, approve, reject and revert changes |
| `/api/settings` | Approval and year-visibility settings |
| `/api/lineage` | Read and replace the ancestor strip (admin) |
| `/api/transliterate` | Suggest Devanagari spellings |
| `/api/auth` | Admin setup, login and logout |
| `/health` | Health check |

### Data model

- **`tree`**: title and settings. The app uses a single tree
- **`person`**: names, years, gender and notes, with spouse details on the same row
- **`relationship`**: parent → child links
- **`change_request`**: both the approval queue and the version history
- **`admin_user`**: admin accounts, with bcrypt-hashed passwords

## Deploying to Railway

1. Create a project from this GitHub repo and add a **PostgreSQL** database.
2. In the app service's **Variables**, set `JWT_SECRET` and `ANTHROPIC_API_KEY`, and make sure `DATABASE_URL` points to the database.
3. In **Settings**, set the start command to `npm run migrate && npm start` and the healthcheck path to `/health`. Turn on **Wait for CI** so that only passing commits deploy.
4. Deploy, then open `/admin.html` and create the admin account.

## Adapting it for another family

Some details of the Katari family are written into the code:

- **The ancestor where the main tree begins** is matched by name. Search for `FOCAL_NAME` in `src/routes/lineage.js`, then for the same name under `public/js/`.
- **The caption and suggested ancestors** for the strip are `ANCESTOR_ERA_CAPTION` in `public/js/tree-render.js` and the default lineage in `public/js/admin/admin-app.js`.
- **The default title**, "Katari Lineage", is in several files under `src/` and `public/`. Search for it by name.

## License

The code is available under the [MIT License](LICENSE). The license does not cover the family names, dates and other family content shown in the live tree.

Bundled third-party files keep their own licenses:

- **Fonts:** Noto Sans Devanagari and Tiro Devanagari Hindi, under the SIL Open Font License 1.1 (texts in `public/fonts/`)
- **Libraries:** jsPDF and canvg, under the MIT License (texts in `public/vendor/`)
