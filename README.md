# Kvintet

Pilot app that forms groups of up to five students, built for [4IT580](https://4it580.vse.cz) on a minimal full-stack starter.

**Stack:** React + Vite + TanStack Router/Query + Tailwind/shadcn (frontend) · NestJS + Prisma + PostgreSQL + BetterAuth (backend) · pnpm workspaces.

What's included: working login/signup (BetterAuth — you use it, you don't build it), seeded demo users, tests, CI. The original Quacker example is preserved on the `backup/quacker-original` branch.

## Prerequisites

- Node.js 24 — the version in [`.nvmrc`](.nvmrc). With nvm or fnm, `nvm use` picks it up from anywhere in the repo (they search parent directories), and every `package.json` declares it too, so pnpm warns if you are on an older one.
- pnpm — `corepack enable` picks the version from `package.json`
- Docker (for the database)

## Quick start

```shell
pnpm install
pnpm dev
```

`pnpm dev` does everything: creates `.env` files from examples, starts Postgres in Docker, applies migrations, seeds demo data, and runs both dev servers.

| What               | Where                                                |
| ------------------ | ---------------------------------------------------- |
| Frontend           | http://localhost:3050                                |
| API                | http://localhost:4050/api                            |
| API docs (Swagger) | http://localhost:4050/api/docs                       |
| Auth API docs      | http://localhost:4050/api/auth/reference             |
| DB browser         | `pnpm backend prisma:studio` → http://localhost:5555 |

The ports are deliberately odd — 3050, 4050, and Postgres on 5433 rather than the usual 3000, 4000 and 5432 — so the stack doesn't fight whatever else you have running. They're pinned rather than auto-incremented: the API only accepts requests from the frontend's exact origin, so a port that silently moved would surface as an unexplained CORS error.

### Seeded users

The seed ([`seed-database.ts`](apps/backend/src/scripts/seed/seed/seed-database.ts)) only runs into an empty database. Every seeded user has finished onboarding.

| Email                           | Name              | Password        | State                                                                     |
| ------------------------------- | ----------------- | --------------- | ------------------------------------------------------------------------- |
| `jan.novak@example.com`         | Jan Novák         | `passwordos`    | Proposal "Using AI at work" (4 of 5), has voted to start                  |
| `petra.svobodova@example.com`   | Petra Svobodová   | `passwordos`    | Same proposal, has voted to start                                         |
| `tomas.dvorak@example.com`      | Tomáš Dvořák      | `passwordos`    | Same proposal, has not voted yet                                          |
| `ondrej.marek@example.com`      | Ondřej Marek      | `passwordos`    | Same proposal, has not voted yet                                          |
| `eva.cerna@example.com`         | Eva Černá         | `passwordos`    | Proposal "From Excel to Python" (1 of 5)                                  |
| `lucie.prochazkova@example.com` | Lucie Procházková | `passwordos`    | Proposal "Spanish conversation over lunch" (1 of 5)                       |
| `martin.kucera@example.com`     | Martin Kučera     | `passwordos`    | Proposal "Negotiating your first client deal" (1 of 5)                    |
| `katerina.vesela@example.com`   | Kateřina Veselá   | `passwordos`    | Proposal "Cooking together on Sundays" (1 of 5)                           |
| `anna.horakova@example.com`     | Anna Horáková     | `passwordos`    | Member of the active kvintet "Frontend craft circle"                      |
| `jakub.benes@example.com`       | Jakub Beneš       | `passwordos`    | Same active kvintet                                                       |
| `david.kral@example.com`        | David Král        | `passwordos`    | Same active kvintet                                                       |
| `dana.pokorna@example.com`      | Dana Pokorná      | `passwordos`    | Same active kvintet                                                       |
| `filip.nemec@example.com`       | Filip Němec       | `passwordos`    | Same active kvintet                                                       |
| `lenka.mala@example.com`        | Lenka Malá        | `passwordos`    | Onboarded, in no kvintet: sees every proposal                             |
| `nathan.nemec@example.com`      | Nathan Němec      | `passwordos`    | Onboarded, in no kvintet: sees every proposal                             |
| `martin.bambas@example.com`     | Martin Bambas     | `passwordos`    | Onboarded, in no kvintet: sees every proposal                             |
| `dominik.simon@example.com`     | Dominik Šimon     | `passwordos`    | Onboarded, in no kvintet: sees every proposal                             |
| `petr.mracek@example.com`       | Petr Mráček       | `passwordos`    | Onboarded, in no kvintet: sees every proposal                             |
| `david.vokurka@example.com`     | David Vokurka     | `passwordos`    | Onboarded, in no kvintet: sees every proposal                             |
| `tip1@venue.example.com`        | Klára Tichá       | `passwordos`    | Date set, a partner venue is suggested (also `tip2`, `tip3`)              |
| `vote2@venue.example.com`       | Tomáš Moravec     | `passwordos`    | A venue is in the chat, one more vote agrees it (also `vote1`, `vote3`)   |
| `deal1@venue.example.com`       | Hana Dvorská      | `passwordos`    | Agreed, the discount works on the day of the seed (also `deal2`, `deal3`) |
| `nomap1@venue.example.com`      | Olga Nová         | `passwordos`    | Asked to set a location; `nomap2` and `nomap3` see that someone has none  |
| `admin@example.com`             | Admin             | `adminpassword` | Superadmin (from the config; delete in production)                        |

The `@venue.example.com` groups show partner venues (#293). To add them to a database that already has users, or to start them over with today's date, run `pnpm backend seed:venues`; it touches nothing else.

The seed refuses to run when `NODE_ENV` is `production` or the database is not on this machine, so these accounts cannot reach production.

Verification/reset emails are printed to the backend terminal (console mailer) unless you configure Resend or SMTP in `apps/backend/.env`.

## Everyday commands

```shell
pnpm check-all                     # lint + type-check + tests + builds (what CI runs)
pnpm backend test                  # backend unit tests (jest)
pnpm frontend test:ci              # frontend component tests (vitest)
pnpm backend prisma:migrations:run # create + apply a migration after schema changes
pnpm backend prisma:studio         # browse/edit the database
pnpm backend seed                  # re-seed the database
pnpm backend seed:venues           # add or restart the partner venue demo groups
pnpm test:selenium                 # browser end-to-end tests against the running app (see tests_selenium/README.md)
pnpm dev:down                      # stop the database container
```

## Deployment

The whole app ships as one Docker Compose stack — Postgres, the backend, and the frontend (built to static files, served by nginx). See [`docker-compose.yml`](docker-compose.yml).

```shell
cp .env.example .env     # then edit: secrets, and the public URLs
docker compose up --build
```

On **Coolify** (Hetzner): create a Docker Compose resource pointing at this repo, set the variables from `.env.example` in the resource's environment, and assign domains to the `frontend` and `backend` services. Coolify's proxy handles TLS, so the published host ports only matter for local runs.

Two things worth knowing:

- **You set exactly two URLs**, `BACKEND_URL` and `FRONTEND_URL`. The backend uses them for CORS, BetterAuth trusted origins and password-reset links; the frontend's API URL is derived from `BACKEND_URL`. Point them at the real domains or the backend rejects the browser.
- **The frontend bakes its API URL in at build time** (`VITE_*` are build args, not runtime env), so changing `BACKEND_URL` needs a rebuild, not just a restart.
- **Production migrates but does not seed** — the container runs `prisma migrate deploy` then starts. A fresh deployment has an empty database, so the first account is created through the sign-up form.

## When something goes wrong

| Symptom                                                  | Cause / fix                                                                                                                                                                          |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm dev` fails immediately, Docker errors              | Docker Desktop isn't running. Start it and retry.                                                                                                                                    |
| `Port 3050 is already in use`                            | Another app has it. Stop it — the port is pinned on purpose, because the API only accepts requests from `http://localhost:3050`.                                                     |
| Page loads but login fails, console shows a CORS error   | The frontend is on a different port than the API expects. See above.                                                                                                                 |
| `EADDRINUSE :::4050`                                     | An old backend is still running: `lsof -i :4050` then kill the process.                                                                                                              |
| Prisma: "column does not exist" after editing the schema | You changed `schema.prisma` without migrating: `pnpm backend prisma:migrations:run`.                                                                                                 |
| Want the demo data back / a clean database               | `pnpm backend db:reset` — it replays the migrations and re-runs the seed. (Plain `pnpm backend seed` does **not** wipe an existing database; it skips when users are already there.) |
| A commit is blocked by lint or formatting                | The pre-commit hook auto-fixes what it can; fix the rest, or `git commit --no-verify` to bypass it once.                                                                             |
| Browser shows a red error overlay while typing           | That's the type/lint checker, not a crash. Read the message — the app is still running.                                                                                              |

## Layout

```
apps/backend/   NestJS — src/modules (features), src/core, src/shared; prisma/ (schema, migrations)
apps/frontend/  React — src/routes (pages), src/features (feature folders), src/components (UI kit)
```

Working conventions for AI-assisted development: [`CLAUDE.md`](CLAUDE.md). UI rules every screen must follow: [`DESIGN.md`](DESIGN.md).
