-- Ruang Asesmen. Requires 202612070001_guru.sql; independent of komunikasi migrations.
-- Audit 10 Desember: state NULL ditolak, batas 200 peserta tetap dikunci sesi,
-- guru_member sudah memeriksa email terkonfirmasi. Tindak lanjut memakai RPC terpisah 005.
-- No production memberships/data are created. Apply only after review in a disposable DB.
begin;
create table public.asesmen_sessions (
 id uuid primary key, owner_id uuid not null references auth.users(id),
 title text not null, class_label text not null, duration_minutes integer not null check(duration_minutes between 1 and 180),
 questions jsonb not null, state text not null default 'draft' check(state in ('draft','open','closed')),
 released boolean not null default false, created_at timestamptz not null default now(),
 request jsonb not null, unique(id,owner_id)
);
create index asesmen_owner_sessions on public.asesmen_sessions(owner_id,created_at desc,id desc);
create table public.asesmen_participants (
 id uuid primary key default gen_random_uuid(), session_id uuid not null references public.asesmen_sessions(id),
 student_code text not null, label text not null, secret_hash text not null,
 started_at timestamptz, deadline timestamptz, submitted_at timestamptz,
 answers jsonb not null default '{}', version integer not null default 0,
 unique(session_id,student_code)
);
create index asesmen_student on public.asesmen_participants(student_code,session_id);
create table public.asesmen_events (
 id uuid primary key default gen_random_uuid(), session_id uuid not null references public.asesmen_sessions(id),
 actor_id uuid not null, action text not null, created_at timestamptz not null default clock_timestamp()
);
-- All tables are private: even teachers use explicit, owner-scoped RPCs only.
alter table public.asesmen_sessions enable row level security;
alter table public.asesmen_participants enable row level security;
alter table public.asesmen_events enable row level security;
revoke all on public.asesmen_sessions,public.asesmen_participants,public.asesmen_events from public,anon,authenticated,service_role;

create function public.asesmen_validate(p_data jsonb) returns void
language plpgsql set search_path=pg_catalog,public as $$
declare q jsonb; k text; opts jsonb; w numeric;
begin
 if p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>1048576
 or jsonb_typeof(p_data->'questions') is distinct from 'array' then raise exception 'ASESMEN_FORMAT' using errcode='22023'; end if;
 if jsonb_typeof(p_data->'title') is distinct from 'string' or length(btrim(p_data->>'title')) not between 1 and 160
 or jsonb_typeof(p_data->'class_label') is distinct from 'string' or length(btrim(p_data->>'class_label')) not between 1 and 80
 or coalesce(p_data->>'duration_minutes','') !~ '^[0-9]{1,3}$'
 then raise exception 'ASESMEN_FORMAT' using errcode='22023'; end if;
 if (p_data->>'duration_minutes')::int not between 1 and 180 or jsonb_array_length(p_data->'questions') not between 1 and 100 then raise exception 'ASESMEN_LIMIT' using errcode='22023'; end if;
 for q in select value from jsonb_array_elements(p_data->'questions') loop
  foreach k in array array['material','body','explanation','correct'] loop
   if jsonb_typeof(q->k) is distinct from 'string' or length(q->>k)>4000 then raise exception 'ASESMEN_QUESTION' using errcode='22023'; end if;
  end loop;
  if length(btrim(q->>'material')) not between 1 and 120 or btrim(q->>'body')='' then raise exception 'ASESMEN_QUESTION' using errcode='22023'; end if;
  opts:=q->'options';
  if jsonb_typeof(opts) is distinct from 'array' then raise exception 'ASESMEN_OPTIONS' using errcode='22023'; end if;
  if jsonb_array_length(opts) not between 4 and 5 or exists(select 1 from jsonb_array_elements(opts) o where jsonb_typeof(o)<>'string' or length(btrim(o#>>'{}')) not between 1 and 2000)
  or (q->>'correct') !~ '^[A-E]$' or ascii(q->>'correct')-65>=jsonb_array_length(opts)
  or jsonb_typeof(q->'weight') is distinct from 'number' then raise exception 'ASESMEN_OPTIONS' using errcode='22023'; end if;
  w:=(q->>'weight')::numeric;
  if w not between 1 and 100 or trunc(w)<>w then raise exception 'ASESMEN_WEIGHT' using errcode='22023'; end if;
 end loop;
end $$;
create function public.asesmen_score(p_questions jsonb,p_answers jsonb) returns jsonb
language sql immutable set search_path=pg_catalog,public as $$
 with items as (
 select q->>'material' material,(q->>'weight')::numeric weight,
 coalesce(p_answers->>((n-1)::text)=q->>'correct',false) correct
 from jsonb_array_elements(p_questions) with ordinality as x(q,n)
 ), totals as (select sum(weight) total,sum(case when correct then weight else 0 end) earned from items),
 materials as (select material,count(*) questions,count(*) filter(where correct) correct,
 sum(weight) total,sum(case when correct then weight else 0 end) earned from items group by material)
 select jsonb_build_object('score',round(100*earned/nullif(total,0),2),'earned',earned,'total',total,
 'materials',coalesce((select jsonb_agg(jsonb_build_object('material',m.material,'questions',m.questions,'correct',m.correct,'earned',m.earned,'total',m.total,'percent',round(100*m.earned/nullif(m.total,0),2)) order by m.material) from materials m),'[]'::jsonb)) from totals
$$;

create function public.asesmen_teacher(p_action text,p_id uuid default null,p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path=pg_catalog,public as $$
declare s public.asesmen_sessions%rowtype; r public.asesmen_participants%rowtype;
 uid uuid:=auth.uid(); out_data jsonb; secret text; code text; participant_label text; after_id uuid;
begin
 if not public.guru_member() then raise exception 'ASESMEN_ACCESS' using errcode='42501'; end if;
 perform 1 from public.guru_members where user_id=uid and active for share;
 if not found then raise exception 'ASESMEN_ACCESS' using errcode='42501'; end if;
 if p_action is null or p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>1048576 then raise exception 'ASESMEN_FORMAT' using errcode='22023'; end if;
 if p_action='list' then
  after_id:=(p_data->>'after')::uuid;
  return coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from (
   select id,title,class_label,state,released,created_at,duration_minutes from public.asesmen_sessions
   where owner_id=uid and (after_id is null or id>after_id) order by id limit 26) t),'[]'::jsonb);
 elsif p_action='create' then
  perform public.asesmen_validate(p_data);
  if p_id is null then raise exception 'ASESMEN_ID' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_id::text,0));
  select * into s from public.asesmen_sessions where id=p_id;
  if found then
   if s.owner_id<>uid or s.request<>p_data then raise exception 'ASESMEN_CONFLICT' using errcode='PT409'; end if;
   return jsonb_build_object('id',s.id);
  end if;
  insert into public.asesmen_sessions(id,owner_id,title,class_label,duration_minutes,questions,request)
  values(p_id,uid,btrim(p_data->>'title'),btrim(p_data->>'class_label'),(p_data->>'duration_minutes')::int,p_data->'questions',p_data);
  insert into public.asesmen_events(session_id,actor_id,action) values(p_id,uid,'create');
  return jsonb_build_object('id',p_id);
 elsif p_action='progress' then
  code:=p_data->>'student_code';
  if code is null or code !~ '^[A-Za-z0-9_-]{1,40}$' then raise exception 'ASESMEN_CODE' using errcode='22023'; end if;
  -- Stable student code is scoped to this teacher. Last 50 completed sessions, not a causal mastery claim.
  return coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at,t.id) from (
   select x.id,x.title,x.class_label,x.created_at,p.submitted_at,
   public.asesmen_score(x.questions,p.answers) result
   from public.asesmen_sessions x join public.asesmen_participants p on p.session_id=x.id
   where x.owner_id=uid and p.student_code=code and p.started_at is not null
   and (p.submitted_at is not null or p.deadline<=clock_timestamp() or x.state='closed')
   order by x.created_at desc,x.id desc limit 50) t),'[]'::jsonb);
 end if;
 select * into s from public.asesmen_sessions where id=p_id and owner_id=uid for update;
 if not found then raise exception 'ASESMEN_ACCESS' using errcode='42501'; end if;
 if p_action='detail' then
  return (to_jsonb(s)-'request')||jsonb_build_object('participants',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'student_code',p.student_code,'label',p.label,'started_at',p.started_at,'submitted_at',p.submitted_at) order by p.student_code) from public.asesmen_participants p where session_id=s.id),'[]'::jsonb));
 elsif p_action='participant' then
  code:=p_data->>'student_code'; participant_label:=btrim(p_data->>'label'); secret:=p_data->>'secret';
  if s.state<>'draft' or code is null or code !~ '^[A-Za-z0-9_-]{1,40}$' or participant_label is null or length(participant_label) not between 1 and 100
   or secret is null or secret !~ '^[a-f0-9]{64}$' then raise exception 'ASESMEN_PARTICIPANT' using errcode='22023'; end if;
  select * into r from public.asesmen_participants where session_id=s.id and student_code=code;
  if found then
   if r.label<>participant_label or r.secret_hash<>encode(sha256(convert_to(secret,'UTF8')),'hex') then raise exception 'ASESMEN_CONFLICT' using errcode='PT409'; end if;
  else
   if (select count(*) from public.asesmen_participants where session_id=s.id)>=200 then raise exception 'ASESMEN_LIMIT' using errcode='22023'; end if;
   insert into public.asesmen_participants(session_id,student_code,label,secret_hash)
   values(s.id,code,participant_label,encode(sha256(convert_to(secret,'UTF8')),'hex'));
   insert into public.asesmen_events(session_id,actor_id,action) values(s.id,uid,'participant');
  end if;
  return jsonb_build_object('ok',true);
 elsif p_action='state' then
  if p_data->>'state' is null or not ((s.state='draft' and p_data->>'state'='open') or (s.state='open' and p_data->>'state'='closed') or s.state=p_data->>'state') then raise exception 'ASESMEN_STATE' using errcode='22023'; end if;
  if p_data->>'state'='open' and not exists(select 1 from public.asesmen_participants where session_id=s.id) then raise exception 'ASESMEN_PARTICIPANT' using errcode='22023'; end if;
  update public.asesmen_sessions set state=p_data->>'state' where id=s.id;
  if p_data->>'state'='closed' then update public.asesmen_participants set submitted_at=least(clock_timestamp(),deadline) where session_id=s.id and started_at is not null and submitted_at is null; end if;
  insert into public.asesmen_events(session_id,actor_id,action) values(s.id,uid,'state:'||(p_data->>'state'));
  return jsonb_build_object('ok',true);
 elsif p_action='release' then
  if s.state<>'closed' then raise exception 'ASESMEN_STATE' using errcode='22023'; end if;
  update public.asesmen_sessions set released=true where id=s.id;
  insert into public.asesmen_events(session_id,actor_id,action) values(s.id,uid,'release');
  return jsonb_build_object('ok',true);
 elsif p_action='report' then
  return coalesce((select jsonb_agg(jsonb_build_object('student_code',p.student_code,'label',p.label,'started_at',p.started_at,
   'submitted_at',p.submitted_at,'deadline',p.deadline,'complete',p.started_at is not null and (p.submitted_at is not null or p.deadline<=clock_timestamp() or s.state='closed'),
   'answers',case when p.started_at is not null and (p.submitted_at is not null or p.deadline<=clock_timestamp() or s.state='closed') then p.answers else null end,
   'result',case when p.started_at is not null and (p.submitted_at is not null or p.deadline<=clock_timestamp() or s.state='closed') then public.asesmen_score(s.questions,p.answers) else null end) order by p.student_code)
   from public.asesmen_participants p where session_id=s.id),'[]'::jsonb);
 end if;
 raise exception 'ASESMEN_ACTION' using errcode='22023';
end $$;

create function public.asesmen_student(p_session uuid,p_code text,p_secret text,p_action text default 'read',p_answers jsonb default '{}',p_version integer default 0) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public as $$
declare s public.asesmen_sessions%rowtype; r public.asesmen_participants%rowtype; k text; v jsonb; q jsonb; visible_questions jsonb; reveal boolean;
begin
 if p_secret is null or p_secret !~ '^[a-f0-9]{64}$' or p_code is null or length(p_code)>40 or p_action is null or p_action not in ('read','save','submit') then raise exception 'ASESMEN_ACCESS' using errcode='42501'; end if;
 -- Lock order matches teacher operations. No overlap/close race.
 select * into s from public.asesmen_sessions where id=p_session for share;
 if not found or s.state='draft' or not exists(select 1 from public.guru_members m join auth.users u on u.id=m.user_id where m.user_id=s.owner_id and m.active and u.email_confirmed_at is not null and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now())) then raise exception 'ASESMEN_ACCESS' using errcode='42501'; end if;
 select * into r from public.asesmen_participants where session_id=s.id and student_code=p_code and secret_hash=encode(sha256(convert_to(p_secret,'UTF8')),'hex') for update;
 if not found then raise exception 'ASESMEN_ACCESS' using errcode='42501'; end if;
 if r.started_at is null then
  if s.state<>'open' then raise exception 'ASESMEN_CLOSED' using errcode='42501'; end if;
  update public.asesmen_participants set started_at=clock_timestamp(),deadline=clock_timestamp()+make_interval(mins=>s.duration_minutes) where id=r.id returning * into r;
 end if;
 if r.submitted_at is null and (r.deadline<=clock_timestamp() or s.state='closed') then
  update public.asesmen_participants set submitted_at=least(clock_timestamp(),deadline) where id=r.id returning * into r;
 end if;
 if p_action in ('save','submit') and r.submitted_at is null then
  if p_answers is null or jsonb_typeof(p_answers)<>'object' or octet_length(p_answers::text)>4096 or p_version is null then raise exception 'ASESMEN_ANSWERS' using errcode='22023'; end if;
  for k,v in select * from jsonb_each(p_answers) loop
   if k !~ '^(0|[1-9][0-9]{0,2})$' or k::int>=jsonb_array_length(s.questions) or jsonb_typeof(v)<>'string' or (v#>>'{}') !~ '^[A-E]$' then raise exception 'ASESMEN_ANSWERS' using errcode='22023'; end if;
   q:=s.questions->(k::int);
   if ascii(v#>>'{}')-65>=jsonb_array_length(q->'options') then raise exception 'ASESMEN_ANSWERS' using errcode='22023'; end if;
  end loop;
  if p_version<>r.version then
   if not (p_version=r.version-1 and p_answers=r.answers) then raise exception 'ASESMEN_CONFLICT' using errcode='PT409'; end if;
  else
   update public.asesmen_participants set answers=p_answers,version=version+1 where id=r.id returning * into r;
  end if;
  if p_action='submit' then update public.asesmen_participants set submitted_at=clock_timestamp() where id=r.id returning * into r; end if;
 end if;
 reveal:=s.released and s.state='closed' and r.submitted_at is not null;
 select jsonb_agg(case when reveal then jsonb_build_object('material',x->>'material','body',x->>'body','options',x->'options','weight',x->'weight','correct',x->>'correct','explanation',x->>'explanation') else jsonb_build_object('material',x->>'material','body',x->>'body','options',x->'options','weight',x->'weight') end order by n)
 into visible_questions from jsonb_array_elements(s.questions) with ordinality as t(x,n);
 return jsonb_build_object('title',s.title,'label',r.label,'questions',visible_questions,'answers',r.answers,'version',r.version,
 'server_now',clock_timestamp(),'deadline',r.deadline,'submitted_at',r.submitted_at,'released',reveal,
 'result',case when reveal then public.asesmen_score(s.questions,r.answers) else null end);
end $$;
do $$ declare f record; begin
 for f in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'asesmen_%'
 loop execute format('revoke all on function %s from public,anon,authenticated,service_role',f.sig); end loop;
end $$;
grant execute on function public.asesmen_teacher(text,uuid,jsonb) to authenticated;
grant execute on function public.asesmen_student(uuid,text,text,text,jsonb,integer) to anon,authenticated;
notify pgrst,'reload schema';
commit;
