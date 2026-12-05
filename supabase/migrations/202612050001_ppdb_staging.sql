-- STAGING ONLY. Standalone, additive schema; does not modify legacy tables.
-- Run manually on an isolated Supabase project after review. No production data.
begin;
create table public.admission_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('operator','admin'))
);
create table public.admission_periods (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 3 and 120),
  opens_at timestamptz not null,
  closes_at timestamptz not null,
  enabled boolean not null default false,
  check (closes_at > opens_at)
);
create table public.admission_applications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id),
  period_id uuid not null references public.admission_periods(id),
  applicant_name text not null check (length(applicant_name) between 2 and 120),
  birth_date date not null check (birth_date >= date '2000-01-01'),
  parent_name text not null check (length(parent_name) between 2 and 120),
  phone text not null check (phone ~ '^\+?[0-9]{8,15}$'),
  address text not null check (length(address) between 5 and 600),
  previous_school text not null default '' check (length(previous_school) <= 160),
  privacy_version text not null,
  consent_at timestamptz not null default now(),
  status text not null default 'draft' check (status in ('draft','submitted','verification','revision','accepted','waitlist','rejected')),
  registration_number text unique,
  guardian_note text not null default '' check (length(guardian_note) <= 1000),
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  submitted_at timestamptz,
  decided_at timestamptz
);
create index admission_owner_idx on public.admission_applications(owner_id, created_at desc);
create index admission_queue_idx on public.admission_applications(period_id, status);
create table public.admission_audit (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.admission_applications(id),
  actor_id uuid references auth.users(id),
  action text not null,
  from_status text,
  to_status text not null,
  changed_at timestamptz not null default now()
);
create index admission_audit_app_idx on public.admission_audit(application_id, changed_at);

create function public.admission_role() returns text
language sql stable security definer set search_path = ''
as $$ select role from public.admission_roles where user_id = auth.uid() $$;
revoke all on function public.admission_role() from public;
grant execute on function public.admission_role() to authenticated;

alter table public.admission_roles enable row level security;
alter table public.admission_periods enable row level security;
alter table public.admission_applications enable row level security;
alter table public.admission_audit enable row level security;
create policy admission_role_self on public.admission_roles for select to authenticated using (user_id = auth.uid());
create policy admission_period_public on public.admission_periods for select to anon, authenticated using (enabled);
create policy admission_period_admin on public.admission_periods for all to authenticated
using (public.admission_role() = 'admin') with check (public.admission_role() = 'admin');
create policy admission_application_read on public.admission_applications for select to authenticated
using (owner_id = auth.uid() or (public.admission_role() in ('operator','admin') and status <> 'draft'));
create policy admission_audit_read on public.admission_audit for select to authenticated
using (exists (select 1 from public.admission_applications a where a.id = application_id));
revoke all on public.admission_roles, public.admission_periods, public.admission_applications, public.admission_audit from anon, authenticated;
grant select on public.admission_periods to anon, authenticated;
grant select on public.admission_roles, public.admission_applications, public.admission_audit to authenticated;
grant insert, update, delete on public.admission_periods to authenticated;
-- Applications and audit have NO direct write grants. All mutations use the RPC below.

create function public.admission_save(p_id uuid, p_period uuid, p_payload jsonb, p_version integer)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  a public.admission_applications;
  rid uuid;
begin
  if auth.uid() is null or not exists(select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null) then
    raise exception 'Akun dengan email terverifikasi diperlukan';
  end if;
  -- Lock the period to serialize against closure or edits.
  perform 1 from public.admission_periods where id = p_period and enabled
    and now() between opens_at and closes_at for share;
  if not found then raise exception 'Periode belum dibuka atau sudah ditutup'; end if;
  if p_payload->>'privacy_version' is distinct from 'staging-1' or p_payload->>'consent' is distinct from 'true' then
    raise exception 'Persetujuan privasi staging-1 wajib diberikan';
  end if;
  if (p_payload->>'birth_date')::date > current_date then raise exception 'Tanggal lahir tidak valid'; end if;
  if p_id is null then
    insert into public.admission_applications(owner_id,period_id,applicant_name,birth_date,parent_name,phone,address,previous_school,privacy_version)
    values(auth.uid(),p_period,trim(p_payload->>'applicant_name'),(p_payload->>'birth_date')::date,
      trim(p_payload->>'parent_name'),trim(p_payload->>'phone'),trim(p_payload->>'address'),
      coalesce(trim(p_payload->>'previous_school'),''),'staging-1') returning id into rid;
    insert into public.admission_audit(application_id,actor_id,action,to_status) values(rid,auth.uid(),'created','draft');
  else
    select * into a from public.admission_applications where id = p_id for update;
    if not found or a.owner_id <> auth.uid() then raise exception 'Aplikasi tidak ditemukan'; end if;
    if a.period_id <> p_period or a.status not in ('draft','revision') then raise exception 'Aplikasi terkunci'; end if;
    if a.version <> p_version then raise exception 'Data telah berubah. Muat ulang sebelum menyimpan'; end if;
    update public.admission_applications set applicant_name=trim(p_payload->>'applicant_name'),
      birth_date=(p_payload->>'birth_date')::date,parent_name=trim(p_payload->>'parent_name'),
      phone=trim(p_payload->>'phone'),address=trim(p_payload->>'address'),
      previous_school=coalesce(trim(p_payload->>'previous_school'),''),
      updated_at=now(),version=version+1 where id=p_id;
    rid := p_id;
    insert into public.admission_audit(application_id,actor_id,action,from_status,to_status)
    values(rid,auth.uid(),'edited',a.status,a.status);
  end if;
  return rid;
end $$;

create function public.admission_transition(p_id uuid, p_next text, p_note text, p_version integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  a public.admission_applications;
  r text := public.admission_role();
  allowed boolean := false;
begin
  if auth.uid() is null then raise exception 'Silakan masuk'; end if;
  -- Acquire locks in the same order as save: period first, application second.
  perform 1 from public.admission_periods p join public.admission_applications ap on ap.period_id=p.id
    where ap.id=p_id for share of p;
  select * into a from public.admission_applications where id=p_id for update;
  if not found then raise exception 'Aplikasi tidak ditemukan'; end if;
  if a.version <> p_version then raise exception 'Data telah berubah. Muat ulang'; end if;
  if p_next='submitted' and a.owner_id=auth.uid() and a.status in ('draft','revision') then
    perform 1 from public.admission_periods where id=a.period_id and enabled and now() between opens_at and closes_at;
    if not found then raise exception 'Periode penerimaan ditutup'; end if;
    allowed := true;
  elsif r in ('operator','admin') and a.status='submitted' and p_next='verification' then
    allowed := true;
  elsif r in ('operator','admin') and a.status='verification' and p_next='revision' and length(trim(p_note)) between 5 and 1000 then
    allowed := true;
  elsif r='admin' and a.status='verification' and p_next in ('accepted','waitlist','rejected') then
    allowed := true;
  end if;
  if not allowed then raise exception 'Transisi status tidak diizinkan'; end if;
  update public.admission_applications set status=p_next,version=version+1,updated_at=now(),
    registration_number=case when p_next='submitted' then coalesce(registration_number,'MIM-'||upper(replace(id::text,'-',''))) else registration_number end,
    submitted_at=case when p_next='submitted' then coalesce(submitted_at,now()) else submitted_at end,
    guardian_note=case when p_next='revision' then trim(p_note) else guardian_note end,
    decided_at=case when p_next in ('accepted','waitlist','rejected') then now() else decided_at end
  where id=p_id;
  insert into public.admission_audit(application_id,actor_id,action,from_status,to_status)
    values(p_id,auth.uid(),'transition',a.status,p_next);
end $$;
revoke all on function public.admission_save(uuid,uuid,jsonb,integer) from public;
revoke all on function public.admission_transition(uuid,text,text,integer) from public;
grant execute on function public.admission_save(uuid,uuid,jsonb,integer) to authenticated;
grant execute on function public.admission_transition(uuid,text,text,integer) to authenticated;

-- Private document bucket is provisioned CLOSED: no client upload/read policies.
-- Enable only after malware scanning, retention and cross-account tests are ready.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('admission-private-staging','admission-private-staging',false,5242880,array['image/jpeg','image/png','application/pdf']);
commit;
