# Beehive

A private two-person "miss you" app, triggered by an NFC tag in a bee plushy.

## Run locally

Needs Node 22.12 or newer.

    npm install
    cp .env.example .env.local
    npm run dev

Open http://localhost:3000.

## Database

1. In Supabase, run each file in `supabase/migrations/` in order in the SQL editor.
2. Fill in `DATABASE_URL` and `APP_URL` in `.env.local`.
3. `npm run seed -- "Lil" "Partner name"` and save the output. Links are shown once.

## Tests

The tests **wipe the database**, so only use a local one. With Docker and the [Supabase CLI](https://supabase.com/docs/guides/local-development):

    npx supabase init   # first time only
    npx supabase start  # prints the URL, DB URL and service_role key

    TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres \
    TEST_SUPABASE_URL=http://127.0.0.1:54321 \
    TEST_SUPABASE_SERVICE_ROLE_KEY=<service_role key> \
    npm test

Running `supabase start` applies the migrations; the tests then reset the schema themselves.

## Scripts

- `npm run build`: production build
- `npm run typecheck`: TypeScript check
- `npm test`: database and API tests
- `npm run seed`: create the two people

## Notes on the plan

- `buzz()` also takes the daily limit and time zone, since the database can't read the app's environment.
- The seed script connects with `DATABASE_URL`. The app itself will use the service role key.

## Status

Tasks 1 to 3 and 5 (screens) are done. Still to do: task 4 (ntfy pings and low stock) and 6 (deploy).
