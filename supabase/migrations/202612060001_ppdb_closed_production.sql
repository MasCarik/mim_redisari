-- Additive PPDB-only production preparation. No legacy table or global Auth changes.
-- Closed until a separately reviewed migration after official schedule and email tests.
begin;
create table public.admission_service_settings (
  id boolean primary key default true check(id),
  registration_enabled boolean not null default false,
  privacy_version text not null default 'ppdb-2026-12-06'
);
insert into public.admission_service_settings(id) values(true);
alter table public.admission_service_settings enable row level security;
revoke all on public.admission_service_settings from public,anon,authenticated;
create function public.admission_closed_guard() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if not coalesce((select registration_enabled from public.admission_service_settings where id),false) then
    if TG_TABLE_NAME='admission_periods' then
      if NEW.enabled then raise exception 'Publikasi terkunci: jadwal resmi dan aktivasi belum disahkan'; end if;
    elsif TG_OP='INSERT' or NEW.status='submitted' then
      raise exception 'Pendaftaran belum dibuka';
    end if;
  end if;
  return NEW;
end $$;
revoke all on function public.admission_closed_guard() from public,anon,authenticated;
create trigger admission_period_closed before insert or update on public.admission_periods
for each row execute function public.admission_closed_guard();
create trigger admission_application_closed before insert or update on public.admission_applications
for each row execute function public.admission_closed_guard();
-- Preserve existing save logic/grants; fail if expected reviewed source is not present.
do $$
declare definition text;
begin
 select pg_get_functiondef('public.admission_save(uuid,uuid,jsonb,integer)'::regprocedure) into definition;
 if position('staging-1' in definition)=0 then raise exception 'Unexpected save definition; manual review required'; end if;
 execute replace(definition,'staging-1','ppdb-2026-12-06');
end $$;
-- Pending invitation is not an active role. Claim only after the exact invited user confirms email.
create table public.admission_admin_invites (
 user_id uuid primary key references auth.users(id) on delete cascade,
 email text not null check(email='jrjoehero@gmail.com'),
 created_at timestamptz not null default now()
);
alter table public.admission_admin_invites enable row level security;
revoke all on public.admission_admin_invites from public,anon,authenticated;
create function public.admission_claim_admin() returns boolean
language plpgsql security definer set search_path='' as $$
declare pending uuid;
begin
 select i.user_id into pending from public.admission_admin_invites i
 join auth.users u on u.id=i.user_id
 where i.user_id=auth.uid() and lower(u.email)=i.email and u.email_confirmed_at is not null
 for update of i;
 if pending is null then return false; end if;
 insert into public.admission_roles(user_id,role) values(pending,'admin')
 on conflict(user_id) do update set role='admin';
 delete from public.admission_admin_invites where user_id=pending;
 return true;
end $$;
revoke all on function public.admission_claim_admin() from public,anon;
grant execute on function public.admission_claim_admin() to authenticated;
commit;
