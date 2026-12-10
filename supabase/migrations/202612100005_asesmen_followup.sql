-- Apply after guru and 202612100004_asesmen.sql. No deployment performed.
begin;
create table public.asesmen_followups (
 session_id uuid not null references public.asesmen_sessions(id),
 student_code text not null, material text not null check(length(material) between 1 and 120),
 target integer not null check(target between 1 and 100),
 notes text not null check(length(notes)<=4000), version integer not null default 1,
 updated_at timestamptz not null default clock_timestamp(),
 primary key(session_id,student_code,material),
 foreign key(session_id,student_code) references public.asesmen_participants(session_id,student_code)
);
alter table public.asesmen_followups enable row level security;
revoke all on public.asesmen_followups from public,anon,authenticated,service_role;
create function public.asesmen_followup(p_session uuid,p_code text,p_material text default null,p_target integer default null,p_notes text default null,p_version integer default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public as $$
declare s public.asesmen_sessions%rowtype; r public.asesmen_followups%rowtype;
begin
 if not public.guru_member() then raise exception 'ASESMEN_ACCESS' using errcode='42501'; end if;
 perform 1 from public.guru_members where user_id=auth.uid() and active for share;
 if not found then raise exception 'ASESMEN_ACCESS' using errcode='42501'; end if;
 select * into s from public.asesmen_sessions where id=p_session and owner_id=auth.uid() for update;
 if not found then raise exception 'ASESMEN_ACCESS' using errcode='42501'; end if;
 if p_code is null or not exists(select 1 from public.asesmen_participants where session_id=s.id and student_code=p_code) then raise exception 'ASESMEN_CODE' using errcode='22023'; end if;
 if p_material is null then
  return coalesce((select jsonb_agg(to_jsonb(f) order by material) from public.asesmen_followups f where session_id=s.id and student_code=p_code),'[]'::jsonb);
 end if;
 if p_target is null or p_target not between 1 and 100 or p_notes is null or length(p_notes)>4000 or p_version is null or p_version<0
 or not exists(select 1 from jsonb_array_elements(s.questions) q where q->>'material'=p_material)
 then raise exception 'ASESMEN_FORMAT' using errcode='22023'; end if;
 select * into r from public.asesmen_followups where session_id=s.id and student_code=p_code and material=p_material;
 if found then
  if r.target=p_target and r.notes=p_notes and p_version in (r.version,r.version-1) then return to_jsonb(r); end if;
  if r.version<>p_version then raise exception 'ASESMEN_CONFLICT' using errcode='PT409'; end if;
  update public.asesmen_followups set target=p_target,notes=p_notes,version=version+1,updated_at=clock_timestamp() where session_id=s.id and student_code=p_code and material=p_material returning * into r;
 else
  if p_version<>0 then raise exception 'ASESMEN_CONFLICT' using errcode='PT409'; end if;
  insert into public.asesmen_followups(session_id,student_code,material,target,notes) values(s.id,p_code,p_material,p_target,p_notes) returning * into r;
 end if;
 insert into public.asesmen_events(session_id,actor_id,action) values(s.id,auth.uid(),'followup');
 return to_jsonb(r);
end $$;
revoke all on function public.asesmen_followup(uuid,text,text,integer,text,integer) from public,anon,authenticated,service_role;
grant execute on function public.asesmen_followup(uuid,text,text,integer,text,integer) to authenticated;
notify pgrst,'reload schema';
commit;
