-- Additive Edu Hub only. No seeds, legacy changes, Auth configuration or role inheritance.
-- Run inside a transaction; deployment runner records this exact source in the ledger.
create table public.edu_roles (
  user_id uuid not null references auth.users(id),
  role text not null check (role in ('edu_author','edu_reviewer','edu_publisher')),
  granted_at timestamptz not null default now(),
  primary key(user_id,role)
);
create table public.edu_role_audit (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id),
  role text not null,
  action text not null check (action in ('grant','revoke')),
  approved_by text not null,
  created_at timestamptz not null default now()
);
create table public.edu_items (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id),
  version integer not null check (version >= 1),
  state text not null default 'draft' check (state in ('draft','submitted','approved','published','withdrawn')),
  payload jsonb not null,
  reviewer_id uuid references auth.users(id),
  reviewed_version integer,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((reviewer_id is null and reviewed_version is null) or
    (reviewer_id is not null and reviewer_id <> author_id and reviewed_version = version)),
  check (state not in ('approved','published') or (reviewer_id is not null and reviewed_version is not null)),
  check ((state = 'published') = (published_at is not null))
);
create index edu_items_author on public.edu_items(author_id);
create index edu_items_state on public.edu_items(state);
create table public.edu_versions (
  item_id uuid not null references public.edu_items(id),
  version integer not null,
  payload jsonb not null,
  author_id uuid not null references auth.users(id),
  saved_at timestamptz not null default now(),
  primary key(item_id,version)
);
create table public.edu_audit (
  id bigint generated always as identity primary key,
  item_id uuid not null references public.edu_items(id),
  actor_id uuid not null references auth.users(id),
  actor_role text not null check (actor_role in ('edu_author','edu_reviewer','edu_publisher')),
  version integer not null,
  action text not null check (action in ('save','submit','approve','publish','withdraw')),
  from_state text,
  to_state text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create function public.edu_confirmed() returns boolean
language sql stable security definer set search_path = pg_catalog, public
as $$ select exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null and deleted_at is null and (banned_until is null or banned_until < now())) $$;
create function public.edu_has_role(p_role text) returns boolean
language sql stable security definer set search_path = pg_catalog, public
as $$ select public.edu_confirmed() and exists(select 1 from public.edu_roles where user_id=auth.uid() and role=p_role) $$;

create function public.edu_validate(p_payload jsonb, p_complete boolean default false) returns void
language plpgsql immutable set search_path = pg_catalog, public
as $$
declare k text; v text; keys constant text[] := array['title','objectives','grade','theme','kind','tools','steps','assessment','adaptation','sources','author','license'];
begin
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then raise exception 'EDU_INVALID_PAYLOAD' using errcode='22023'; end if;
  if (select count(*) from jsonb_object_keys(p_payload)) <> 12 or not (p_payload ?& keys) then raise exception 'EDU_INVALID_KEYS' using errcode='22023'; end if;
  foreach k in array keys loop
    if jsonb_typeof(p_payload->k) <> 'string' then raise exception 'EDU_STRING_REQUIRED' using errcode='22023'; end if;
    v := p_payload->>k;
    if char_length(v) > (case when k='title' then 180 else 10000 end) or v ~ '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]' then raise exception 'EDU_INVALID_TEXT' using errcode='22023'; end if;
    v := btrim(v, E' \t\n\r');
    if k='title' and v='' then raise exception 'EDU_TITLE_REQUIRED' using errcode='22023'; end if;
    if (k='grade' and v not in ('1','2','3','4','5','6')) or
       (k='theme' and v not in ('literasi-numerasi','akhlak','pembelajaran-aktif')) or
       (k='kind' and v not in ('sumber-ajar','praktik-baik')) or
       (k='license' and v not in ('izin-tertulis','CC-BY-4.0','CC-BY-SA-4.0','CC0-1.0') and (p_complete or v<>'')) then
      raise exception 'EDU_INVALID_CHOICE' using errcode='22023';
    end if;
    if p_complete and (v !~ '[[:alnum:]]' or (k not in ('grade','theme','kind','license') and char_length(v)<3)) then
      raise exception 'EDU_INCOMPLETE' using errcode='22023';
    end if;
  end loop;
end $$;

create function public.edu_immutable() returns trigger
language plpgsql set search_path = pg_catalog, public
as $$ begin raise exception 'EDU_IMMUTABLE' using errcode='42501'; end $$;
create trigger edu_versions_immutable before update or delete on public.edu_versions for each row execute function public.edu_immutable();
create trigger edu_audit_immutable before update or delete on public.edu_audit for each row execute function public.edu_immutable();
create trigger edu_role_audit_immutable before update or delete on public.edu_role_audit for each row execute function public.edu_immutable();

alter table public.edu_roles enable row level security;
alter table public.edu_role_audit enable row level security;
alter table public.edu_items enable row level security;
alter table public.edu_versions enable row level security;
alter table public.edu_audit enable row level security;
-- No browser policies on role provisioning, audit or version archives.
create policy edu_items_read on public.edu_items for select to authenticated using (
 (author_id=auth.uid() and public.edu_has_role('edu_author')) or
 (author_id<>auth.uid() and state in ('submitted','approved','published') and public.edu_has_role('edu_reviewer')) or
 (state in ('approved','published') and public.edu_has_role('edu_publisher'))
);

create function public.edu_catalog() returns table(id uuid, version integer, payload jsonb, published_at timestamptz)
language sql stable security definer set search_path = pg_catalog, public
as $$ select i.id,i.version,i.payload,i.published_at from public.edu_items i
 where i.state='published' and i.reviewed_version=i.version and i.reviewer_id<>i.author_id
 order by i.published_at desc,i.id $$;

create function public.edu_workspace() returns jsonb
language plpgsql stable security definer set search_path = pg_catalog, public
as $$ begin
 if not public.edu_confirmed() then raise exception 'EDU_CONFIRMED_REQUIRED' using errcode='42501'; end if;
 return jsonb_build_object('user_id',auth.uid(),'roles',coalesce((select jsonb_agg(role order by role) from public.edu_roles where user_id=auth.uid()),'[]'::jsonb),
 'items',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'version',i.version,'state',i.state,'payload',i.payload,'author_id',i.author_id,'reviewer_id',i.reviewer_id,'reviewed_version',i.reviewed_version) order by i.updated_at desc,i.id)
 from public.edu_items i where
 (i.author_id=auth.uid() and public.edu_has_role('edu_author')) or
 (i.author_id<>auth.uid() and i.state in ('submitted','approved','published') and public.edu_has_role('edu_reviewer')) or
 (i.state in ('approved','published') and public.edu_has_role('edu_publisher'))),'[]'::jsonb));
end $$;

create function public.edu_save(p_id uuid, p_version integer, p_payload jsonb) returns uuid
language plpgsql security definer set search_path = pg_catalog, public
as $$
declare r public.edu_items%rowtype; old_state text;
begin
 if not public.edu_has_role('edu_author') then raise exception 'EDU_AUTHOR_REQUIRED' using errcode='42501'; end if;
 perform public.edu_validate(p_payload,false);
 -- Normalize only after validating original lengths/types.
 select jsonb_object_agg(key,btrim(value #>> '{}',E' \t\n\r')) into p_payload from jsonb_each(p_payload);
 if p_id is null then
   if p_version is distinct from 0 then raise exception 'EDU_VERSION_CONFLICT' using errcode='40001'; end if;
   insert into public.edu_items(author_id,version,payload) values(auth.uid(),1,p_payload) returning * into r;
 else
   select * into r from public.edu_items where id=p_id for update;
   if not found or r.author_id<>auth.uid() then raise exception 'EDU_NOT_AUTHORIZED' using errcode='42501'; end if;
   if r.version is distinct from p_version or r.state not in ('draft','withdrawn') then raise exception 'EDU_VERSION_OR_STATE_CONFLICT' using errcode='40001'; end if;
   old_state := r.state;
   update public.edu_items set version=version+1,payload=p_payload,reviewer_id=null,reviewed_version=null,published_at=null,updated_at=now()
   where id=p_id and version=p_version and state=r.state returning * into r;
   if not found then raise exception 'EDU_VERSION_OR_STATE_CONFLICT' using errcode='40001'; end if;
 end if;
 insert into public.edu_versions(item_id,version,payload,author_id) values(r.id,r.version,r.payload,r.author_id);
 insert into public.edu_audit(item_id,actor_id,actor_role,version,action,from_state,to_state) values(r.id,auth.uid(),'edu_author',r.version,'save',old_state,r.state);
 return r.id;
end $$;

create function public.edu_transition(p_id uuid, p_version integer, p_action text, p_note text) returns void
language plpgsql security definer set search_path = pg_catalog, public
as $$
declare r public.edu_items%rowtype; target text; acting_role text; review_id uuid; review_version integer;
begin
 if not public.edu_confirmed() then raise exception 'EDU_CONFIRMED_REQUIRED' using errcode='42501'; end if;
 if p_action is null or p_action not in ('submit','approve','publish','withdraw') or p_note is null or char_length(p_note)>1000 or p_note ~ '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]' then raise exception 'EDU_INVALID_ACTION_OR_NOTE' using errcode='22023'; end if;
 p_note := btrim(p_note,E' \t\n\r');
 if p_action='withdraw' and (char_length(p_note)<5 or p_note !~ '[[:alnum:]]') then raise exception 'EDU_WITHDRAW_REASON_REQUIRED' using errcode='22023'; end if;
 select * into r from public.edu_items where id=p_id for update;
 if not found then raise exception 'EDU_NOT_AUTHORIZED' using errcode='42501'; end if;
 if r.version is distinct from p_version then raise exception 'EDU_VERSION_CONFLICT' using errcode='40001'; end if;
 review_id := r.reviewer_id; review_version := r.reviewed_version;
 if p_action='submit' and r.state in ('draft','withdrawn') and r.author_id=auth.uid() and public.edu_has_role('edu_author') then
   target := 'submitted'; acting_role := 'edu_author'; review_id := null; review_version := null;
 elsif p_action='approve' and r.state='submitted' and r.author_id<>auth.uid() and public.edu_has_role('edu_reviewer') then
   target := 'approved'; acting_role := 'edu_reviewer'; review_id := auth.uid(); review_version := r.version;
 elsif p_action='publish' and r.state='approved' and r.reviewed_version=r.version and r.reviewer_id<>r.author_id and public.edu_has_role('edu_publisher') then
   target := 'published'; acting_role := 'edu_publisher';
 elsif p_action='withdraw' and r.state in ('submitted','approved') and r.author_id=auth.uid() and public.edu_has_role('edu_author') then
   target := 'withdrawn'; acting_role := 'edu_author'; review_id := null; review_version := null;
 elsif p_action='withdraw' and r.state='published' and public.edu_has_role('edu_publisher') then
   target := 'withdrawn'; acting_role := 'edu_publisher'; review_id := null; review_version := null;
 else raise exception 'EDU_TRANSITION_DENIED' using errcode='42501'; end if;
 if p_action in ('submit','approve','publish') then perform public.edu_validate(r.payload,true); end if;
 update public.edu_items set state=target,reviewer_id=review_id,reviewed_version=review_version,
 published_at=case when target='published' then now() else null end,updated_at=now()
 where id=p_id and version=p_version and state=r.state;
 if not found then raise exception 'EDU_VERSION_OR_STATE_CONFLICT' using errcode='40001'; end if;
 insert into public.edu_audit(item_id,actor_id,actor_role,version,action,from_state,to_state,note)
 values(r.id,auth.uid(),acting_role,r.version,p_action,r.state,target,p_note);
end $$;

-- Supabase default grants are explicitly removed for every new object.
revoke all on public.edu_roles,public.edu_role_audit,public.edu_items,public.edu_versions,public.edu_audit from public,anon,authenticated,service_role;
revoke all on sequence public.edu_role_audit_id_seq,public.edu_audit_id_seq from public,anon,authenticated,service_role;
revoke all on function public.edu_confirmed(),public.edu_has_role(text),public.edu_validate(jsonb,boolean),public.edu_immutable(),public.edu_catalog(),public.edu_workspace(),public.edu_save(uuid,integer,jsonb),public.edu_transition(uuid,integer,text,text) from public,anon,authenticated,service_role;
grant select on public.edu_items to authenticated;
grant execute on function public.edu_confirmed(),public.edu_has_role(text),public.edu_workspace(),public.edu_save(uuid,integer,jsonb),public.edu_transition(uuid,integer,text,text) to authenticated;
grant execute on function public.edu_catalog() to anon,authenticated;
notify pgrst, 'reload schema';
