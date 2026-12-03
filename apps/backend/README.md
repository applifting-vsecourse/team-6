# Kvintet Backend

A simplified version of Applifting's backend template for educational purposes.

## What's been set up for you

Compared to the bare bones Nest app you get when you create a new project, we also set this all up for you:

- **TypeScript Strict** mode
- **Prisma ORM**
- **Docker Compose** runs the **Postgres** database for local development
- BetterAuth-based authentication - this should allow for easy extending with e.g. social login providers
- Prisma migrations
- Configured tests and resolve common issues with them in Nest (like proper path resolving)
- Decorator-based configuration with our `@applifting-io/nestjs-decorated-config` package
- Unit tests

## Basic feature module architecture

Just a general example on how to structure a feature module, not a strict rule.

```mermaid
classDiagram

  namespace services {
    class FeatureService
  }

  namespace presentation {
    class FeatureController
    class CreateFeatureDto
    class UpdateFeatureDto
    class FeatureResponseDto
  }

  namespace repositories {
    class FeatureRepository
  }

  FeatureController --> CreateFeatureDto
  FeatureController --> UpdateFeatureDto
  FeatureController --> FeatureResponseDto
  FeatureController ..> FeatureService
  FeatureService ..> FeatureRepository
```

## Decisions explanation

- PostgreSQL running in Docker Compose for consistent development and production environments
- Prisma over TypeORM as it's newer, more type safe and offers a better developer experience overall
- REST API documented via Swagger/OpenAPI (NestJS `@nestjs/swagger`)
- BetterAuth library for authentication to provide battery-included solution for registering users, logging in, email verification etc. without having to re-invent the wheel

## Database Configuration

This project uses PostgreSQL running in Docker Compose for both development and production-like environments.

1. Start the database (`pnpm dev` from the repo root does this for you):

```bash
pnpm backend docker:up
```

   It listens on host port **5433** so it can't clash with a Postgres you already run locally. If another project holds 5433 too (after a Docker restart both containers race for it, and the loser silently gets no port), set `DB_PORT` in `.env` and use the same port in `DATABASE_URL`. Credentials for development are `quacker` / `quacker` / `quacker`.

2. Browse the data:

```bash
pnpm backend prisma:studio
```

## Running in Development

```bash
pnpm backend start:dev
```

## API Documentation

REST API (Swagger/OpenAPI) is available at http://localhost:4050/api/docs when the server is running.

# Installation

First, make sure that you provided all the necessary env variables in .env file using .env.example as a template.

```bash
$ pnpm install
```

or

```bash
$ pnpm backend docker:up # starts the Postgres container
```

### Running the app

```bash
# watch mode (you will mostly need this)
$ pnpm backend start:dev

# production mode
$ pnpm backend start:prod

# locally with docker compose (run in repo root) - will only run database for you now, you still need to run the server manually using the previous commands
$ pnpm backend docker:up

# regenerate prisma schema and reseed data after changes
$ pnpm backend seed
```

### Prisma

All Prisma commands should be run from the root directory of the project using the `pnpm backend` prefix:

```bash
# generate Prisma client and seed DB
$ pnpm backend seed
# open Prisma Studio to view/edit data
$ pnpm backend prisma:studio
```

After changing `prisma/schema.prisma` you must create and apply a migration — the seed does not do it for you:

```bash
$ pnpm backend prisma:migrations:run   # creates + applies a migration
$ pnpm backend seed                    # refill demo data
```

### Test

Unit tests live next to the code as `*.spec.ts`: mock the repository, test the service in isolation. They run in parallel and need no database. Tests that need Postgres (repository tests next to the repository, HTTP tests in `test/`) are named `*.e2e-spec.ts` and run serially against a `*_test` database. CI runs both on every PR.

```bash
# unit tests
$ pnpm backend test

# tests against a real Postgres (must be running)
$ pnpm backend test:integration

# test with coverage (will generate a coverage report HTML files in the coverage folder)
$ pnpm backend test:cov
```

### Better Auth

In this application, [**better-auth**](https://www.npmjs.com/package/better-auth) is utilized as the authentication module. It is designed to be easily extended with additional features or plugins, such as social login providers, multi-factor authentication, and more. Whenever database changes related to authentication are required, the following command should be run:

```bash
# propagate changes to the database schema (schema.prisma)
$ pnpm backend auth:generate
```

Hopefully you won't need to use this command and the following part, unless you want to change how the auth works/add more features to it (better ask us if you're trying to/need to for your project):

Keep in mind that there are 2 better auth configurations, one in the src/shared/auth/providers/better-auth.provider.ts (the complete config that is being used in the whole app) and one in the src/shared/auth/config/better-auth.config.ts (this config is being used by the CLI command above). You need to add the necessary changes to the better-auth config file to generate new database schema changes.



### Email Service

Emails are sent via [Resend](https://resend.com). Templates are authored as React components using [react-email](https://react.email) and live in `src/core/email/templates/`.

- `ResendAdapter` is used automatically when `RESEND_API_KEY` is set.
- SMTP (`SMTP_HOST`, `SMTP_USERNAME`, `SMTP_PASSWORD`) is used when Resend is not configured.
- If neither is set (the default in `.env.example`), the `ConsoleMailerAdapter` **drops the e-mail** and logs only a warning that no transport is configured. It does not print the recipient, subject, body or links, because the logs must not hold e-mail addresses or live tokens. So locally you will **not** see a verification link in the console. Sign-in does not require a verified e-mail, so you can still use the app; a way to read local e-mails (a dev mailbox) is tracked in #180.
- The `from` address comes from `EMAIL_FROM`.

#### Authoring templates

Templates are plain `.tsx` React components receiving typed props. Use the components from `@react-email/components` to keep markup email-client safe.

Preview templates locally with the bundled react-email dev server:

```bash
pnpm backend email:dev
```

To render a template to HTML at runtime, use the `renderEmail` helper in `src/core/email/render.ts`:

```ts
const html = await renderEmail(VerifyEmail, { url });
await emailProvider.sendEmail(user.email, 'Verify your email address', html);
```
