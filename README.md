# Death Grip Bracket

Live tournament software for the **Death Grip Arm Wrestling Championship**, a real arm wrestling event we ran on Halloween night. It handled sign-ups, ran the brackets, drove the big-screen display, and let the crowd vote on the best ring name, all in real time.

Two divisions, **Femmes** (10–11 PM) and **Mascs** (11 PM–12 AM). Each has eight competitors and three alternates, and each is a **double-elimination** bracket with a double grand final. Two losses and you're out.

## How it worked on the night

- **Before the show:** people scanned a QR code on the sign-up sheet. They picked a ring name and a division and landed in a slot (1–8, or A–C for the alternates list). Doors opened at 8 and registration closed at 9:45.
- **On the TV:** the audience display showed the event guide (entry, prizes, rules), then the live bracket, the current match and the ring-name vote.
- **At the table:** the director opened the PIN-protected console on a phone or laptop. They started each division, entered match results, fixed mistakes, and switched what the TV showed. Everyone's screen updated within a couple of seconds.
- **Best ring name:** the audience voted from their phones, one vote per device. The director revealed the results when ready. The winner got a drink ticket.

## Screens

| Route | Who it's for | What it does |
| --- | --- | --- |
| `/` | The TV / audience | Guide, bracket, current match and vote results. It polls for changes. |
| `/register/[division]` | Competitors (QR code) | Self-registration for a division |
| `/vote/[division]` | The crowd (QR code) | Best ring name ballot |
| `/admin` | The director (PIN) | Competitors, starting divisions, results, display control, voting |

## Stack

- **[Cloudflare Workers](https://workers.cloudflare.com/)** hosts the app and the API. The `cf` CLI handles config and deployment.
- **[Cloudflare D1](https://developers.cloudflare.com/d1/)** (SQLite) is the only datastore. Tournament state lives in a single versioned row. Votes and contact details live in their own rows.
- **[vinext](https://github.com/cloudflare/vinext)**, which runs the Next.js App Router API on Vite and Workers. It uses React and TypeScript.
- **[brackets-manager](https://github.com/Drarig29/brackets-manager.js)** and **brackets-viewer** generate and render the double-elimination brackets.
- **Tailwind CSS v4**, shadcn/ui and Base UI make up the styling and components. **uqr** generates the QR codes.
- **Vitest** runs the tests.

## The API

All routes are in `app/api/`. They are served by the same Worker as the UI, and the display and console poll them every 2 seconds.

| Route | Purpose |
| --- | --- |
| `GET /api/state` | Public tournament state, which the TV and console poll |
| `POST /api/auth` | Exchange the admin PIN for a session cookie |
| `POST /api/register` | Public self-registration (honeypot-protected) |
| `/api/competitors`, `/api/competitors/[id]` | Manage the roster (admin) |
| `POST /api/divisions/[division]/start` | Seed and start a division's bracket (admin) |
| `POST /api/matches/[id]/result`, `/reset` | Record or undo a match result (admin) |
| `/api/display` | Control what the audience screen shows (admin) |
| `/api/vote`, `/api/vote/[division]` | Ring-name voting |
| `GET /api/contacts/[division]` | Private sign-up contact details (admin only) |

### Design notes

- **Optimistic concurrency.** Every tournament change goes through `mutate()` in `lib/tournament/service.ts`. It writes with a version check and fails with a conflict if two clients change state at once. This kept two directors, or a director plus a double-tap, from corrupting the bracket.
- **Atomic votes.** Each division's votes are one row, updated in a single SQL statement. A vote never touches the tournament row or its version. A cookie UUID limits each device to one vote.
- **Private contact info.** The ring name joins the public roster. First name, phone and initials are stored separately, and no public endpoint returns them.
- **Admin auth.** The PIN is exchanged for an HMAC-signed, HttpOnly, SameSite=Strict session cookie that lasts 12 hours. It uses a constant-time comparison.

## Project layout

```
app/                 Pages and API routes
components/          Audience display, bracket viewer, director console, ballot, sign-up sheet
lib/tournament/      Core logic: service, manager, storage, registration, votes, seed, selectors
lib/auth.ts          PIN and session handling
lib/guide.ts         Copy for the guide screen (from the event poster)
migrations/          D1 schema
scripts/             Local and remote DB seed and reset tools
cloudflare.config.ts Worker and D1 bindings
```

## Getting started

```bash
npm install
npm run db:migrate:local   # create the local D1 database in .local-state/
npm run db:seed:local      # initialize an empty tournament
npm run dev
```

Then open `http://localhost:3000` (or whichever port Vite prints).

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Build the Worker and preview it locally |
| `npm test` | Run the unit tests |
| `npm run lint` / `npm run typecheck` | Lint and type-check |
| `npm run db:migrate:local` / `db:migrate:remote` | Apply migrations |
| `npm run db:seed:local` / `db:seed:remote` | Initialize a fresh tournament. Never overwrites existing state. |
| `npm run db:reset:local` / `db:reset:remote` | Wipe the tournament, votes and contacts and re-seed |
| `npm run db:query:local -- "<sql>"` | Run a SQL query against the local DB |
| `npm run deploy` | Deploy to Cloudflare |
| `npm run release` | Migrate remote DB, seed, then deploy |

Seeding takes options for demo data: realistic fixture competitors, or fixtures with both brackets already started. They're handy for rehearsing before the event.

> Remote scripts run `cf d1` against production. They set `NODE_USE_SYSTEM_CA=1` so they work behind a corporate TLS proxy. The `--local` target can never reach the remote database.

## Deploying

1. Create a D1 database, then copy `.env.example` to `.env` and set `D1_DATABASE_ID` (`npx cf d1 list` shows it). `.env` is gitignored, and the config and DB scripts read the ID from it.
2. Set the admin PIN as a Worker secret: `npx cf workers secrets update ADMIN_PIN --worker death-grip-bracket --text <pin>`. For local dev, put `ADMIN_PIN=<pin>` in `.dev.vars` (gitignored). With no PIN set, admin login is disabled.
3. Run `npm run release`.
4. Print QR codes for `/register/femmes`, `/register/mascs` and `/vote/<division>`. Put `/` on the TV.

## Customizing

- Event name, division names, bracket size and rules: `lib/tournament/constants.ts`
- Poster copy, prizes and schedule: `lib/guide.ts`
- Bracket format: `STAGE_SETTINGS` in `constants.ts`

## Event recap

Built for and run live at a Halloween arm wrestling night. Sixteen competitors went through two double-elimination brackets, and the crowd voted for a best ring name. Prizes were a trophy and a bottle of bubbles for 1st, a trophy and a Le Lounge hat for 2nd, and a trophy and a keychain for 3rd.
