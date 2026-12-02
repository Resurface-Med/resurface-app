-- featured_cdn_sync_ok: coalesce auth checks so NULL role does not null the OR.

create or replace function public.featured_cdn_sync_ok(sync_secret text)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select coalesce(public.is_admin(), false)
      or coalesce(auth.role() = 'service_role', false)
      or (
        sync_secret is not null
        and length(sync_secret) >= 16
        and exists (
          select 1 from public.ops_config c
           where c.key = 'cdn_sync_secret' and c.value = sync_secret
        )
      );
$$;
