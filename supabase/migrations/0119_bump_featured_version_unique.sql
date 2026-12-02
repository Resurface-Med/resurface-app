-- admin_edit_featured_question was 400: bump_featured_version() is not unique.
-- A zero-arg and a (uuid default null) overload both matched bare calls from
-- the featured triggers. Keep one: version bump only (dirty is mark_featured_dirty).

drop function if exists public.bump_featured_version(uuid);
drop function if exists public.bump_featured_version();

create function public.bump_featured_version()
returns void
language sql
security definer
set search_path to 'public'
as $$
  update featured_meta set version = version + 1, changed_at = now() where id = 1;
$$;

revoke all on function public.bump_featured_version() from public, anon;
