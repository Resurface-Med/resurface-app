# Database

`migrations/` is the history. The files run from `0001_init.sql` through
`0139_note_opened_slug.sql`, and that order is how the database was built.
Apply those to rebuild it. Do not reconstruct the schema by editing
`schema.sql`.

`schema.sql` is a snapshot taken on 2026-10-05, read out of the live project
on that day. It does not include study notes, or anything applied after that
date. It is a picture of one moment, not the current database, and running it
on a project that already has the later migrations will not catch it up.

When the database changes, add a migration and apply it. Refresh `schema.sql`
only by reading `pg_catalog` again, and say the date in the header. Do not
bring it forward by hand.

## The two things that hold

**RLS is the boundary, not the client.** Every table has row level security on,
and every policy is scoped to `auth.uid()`. The Supabase URL and publishable
key are committed and compile into the bundle. That is fine, because they grant
nothing on their own. The `service_role` key must never appear in this repo.

**Admin lives in Postgres.** `public.admins` has RLS on and no policies at all,
so it cannot be read or written over the API. The `admin_*` functions are
`SECURITY DEFINER` and each one checks `public.is_admin()` itself. Hiding the
nav item is not a control.
