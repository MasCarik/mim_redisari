-- Additive editorial metadata. Legacy snapshots remain explicitly unverified.
create function public.edu_curriculum_default() returns jsonb language sql immutable set search_path=pg_catalog as $$ select '{"schema_version":1,"phase":"","subject":"","context":"","cp_status":"unverified","cp_reference":"","cp_version":"","cp_element":"","cp_citation":"","cp_reason":"","panca_cinta":[],"dimensions":[],"rights_status":"unverified","source_status":"unverified"}'::jsonb $$;
alter table public.edu_items add column curriculum jsonb not null default public.edu_curriculum_default(), add column editorial_notes text not null default '';
alter table public.edu_versions add column curriculum jsonb not null default public.edu_curriculum_default(), add column editorial_notes text not null default '';
create function public.edu_validate_curriculum(c jsonb,g text,complete boolean default false) returns void language plpgsql immutable set search_path=pg_catalog,public as $$
declare k text; v text; allowed text[];
begin
 if c is null or jsonb_typeof(c)<>'object' then raise exception 'EDU_METADATA_OBJECT' using errcode='22023'; end if;
 if (select count(*) from jsonb_object_keys(c))<>14 or not(c ?& array['schema_version','phase','subject','context','cp_status','cp_reference','cp_version','cp_element','cp_citation','cp_reason','panca_cinta','dimensions','rights_status','source_status']) then raise exception 'EDU_METADATA_KEYS' using errcode='22023'; end if;
 if c->'schema_version'<>'1'::jsonb then raise exception 'EDU_METADATA_VERSION' using errcode='22023'; end if;
 for k in select jsonb_object_keys(c) loop
  if k='schema_version' then continue; end if;
  if k in ('panca_cinta','dimensions') then
   if jsonb_typeof(c->k)<>'array' then raise exception 'EDU_METADATA_ARRAY' using errcode='22023'; end if;
   allowed:=case when k='panca_cinta' then array['allah-rasul','ilmu','diri-sesama','lingkungan','tanah-air'] else array['keimanan','kewargaan','penalaran-kritis','kreativitas','kolaborasi','kemandirian','kesehatan','komunikasi'] end;
   if jsonb_array_length(c->k)>cardinality(allowed) or exists(select 1 from jsonb_array_elements(c->k) e where jsonb_typeof(e)<>'string' or not((e #>> '{}')=any(allowed))) or (select count(distinct e) from jsonb_array_elements(c->k) e)<>jsonb_array_length(c->k) then raise exception 'EDU_METADATA_ARRAY_VALUES' using errcode='22023'; end if;
  else
   if jsonb_typeof(c->k)<>'string' then raise exception 'EDU_METADATA_TEXT' using errcode='22023'; end if;
   v:=c->>k;
   if char_length(v)>(case when k='subject' then 120 else 2000 end) or v ~ '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]' then raise exception 'EDU_METADATA_TEXT' using errcode='22023'; end if;
  end if;
 end loop;
 if c->>'phase' not in ('','A','B','C') or c->>'context' not in ('','intrakurikuler','kokurikuler','ekstrakurikuler','budaya-madrasah') or c->>'cp_status' not in ('unverified','verified','not-mapped') or c->>'rights_status' not in ('unverified','verified') or c->>'source_status' not in ('unverified','verified') then raise exception 'EDU_METADATA_CHOICE' using errcode='22023'; end if;
 if c->>'phase'<>'' and c->>'phase'<>(case when g in ('1','2') then 'A' when g in ('3','4') then 'B' when g in ('5','6') then 'C' else '?' end) then raise exception 'EDU_PHASE_GRADE' using errcode='22023'; end if;
 if c->>'cp_status'='verified' then foreach k in array array['cp_reference','cp_version','cp_element','cp_citation'] loop if btrim(c->>k,E' \t\n\r')='' then raise exception 'EDU_CP_CITATION_REQUIRED' using errcode='22023'; end if; end loop; end if;
 if c->>'cp_status'='not-mapped' and btrim(c->>'cp_reason',E' \t\n\r')='' then raise exception 'EDU_CP_REASON_REQUIRED' using errcode='22023'; end if;
 if complete and (c->>'phase'='' or btrim(c->>'subject',E' \t\n\r')='' or c->>'context'='' or c->>'cp_status'='unverified' or c->>'rights_status'<>'verified' or c->>'source_status'<>'verified') then raise exception 'EDU_EDITORIAL_NOT_READY' using errcode='22023'; end if;
end $$;
-- Guard every path, including the legacy save/transition RPCs. Metadata edits share item version.
create function public.edu_metadata_guard() returns trigger language plpgsql set search_path=pg_catalog,public as $$ begin
 perform public.edu_validate_curriculum(new.curriculum,new.payload->>'grade',new.state in ('submitted','approved','published'));
 if char_length(new.editorial_notes)>4000 or new.editorial_notes ~ '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]' then raise exception 'EDU_INVALID_NOTES' using errcode='22023'; end if;
 if tg_op='UPDATE' and (new.curriculum is distinct from old.curriculum or new.editorial_notes is distinct from old.editorial_notes) and (new.version<>old.version+1 or new.reviewer_id is not null or new.reviewed_version is not null or new.state not in ('draft','withdrawn')) then raise exception 'EDU_METADATA_VERSION_CONFLICT' using errcode='40001'; end if;
 return new;
end $$;
create trigger edu_metadata_guard before insert or update on public.edu_items for each row execute function public.edu_metadata_guard();
create function public.edu_metadata_snapshot() returns trigger language plpgsql set search_path=pg_catalog,public as $$ begin
 select curriculum,editorial_notes into new.curriculum,new.editorial_notes from public.edu_items where id=new.item_id and version=new.version;
 if not found then raise exception 'EDU_VERSION_CONFLICT' using errcode='40001'; end if;
 return new;
end $$;
create trigger edu_metadata_snapshot before insert on public.edu_versions for each row execute function public.edu_metadata_snapshot();
create function public.edu_save_curriculum(p_id uuid,p_version integer,p_payload jsonb,p_curriculum jsonb,p_editorial_notes text) returns uuid language plpgsql security definer set search_path=pg_catalog,public as $$
declare r public.edu_items%rowtype; old_state text;
begin
 if not public.edu_has_role('edu_author') then raise exception 'EDU_AUTHOR_REQUIRED' using errcode='42501'; end if;
 perform public.edu_validate(p_payload,false);
 perform public.edu_validate_curriculum(p_curriculum,p_payload->>'grade',false);
 if p_editorial_notes is null then raise exception 'EDU_INVALID_NOTES' using errcode='22023'; end if;
 select jsonb_object_agg(key,btrim(value #>> '{}',E' \t\n\r')) into p_payload from jsonb_each(p_payload);
 if p_id is null then
  if p_version is distinct from 0 then raise exception 'EDU_VERSION_CONFLICT' using errcode='40001'; end if;
  insert into public.edu_items(author_id,version,payload,curriculum,editorial_notes) values(auth.uid(),1,p_payload,p_curriculum,p_editorial_notes) returning * into r;
 else
  select * into r from public.edu_items where id=p_id for update;
  if not found or r.author_id<>auth.uid() then raise exception 'EDU_NOT_AUTHORIZED' using errcode='42501'; end if;
  if r.version is distinct from p_version or r.state not in ('draft','withdrawn') then raise exception 'EDU_VERSION_OR_STATE_CONFLICT' using errcode='40001'; end if;
  old_state:=r.state;
  update public.edu_items set version=version+1,payload=p_payload,curriculum=p_curriculum,editorial_notes=p_editorial_notes,reviewer_id=null,reviewed_version=null,published_at=null,updated_at=now() where id=p_id returning * into r;
 end if;
 insert into public.edu_versions(item_id,version,payload,author_id) values(r.id,r.version,r.payload,r.author_id);
 insert into public.edu_audit(item_id,actor_id,actor_role,version,action,from_state,to_state) values(r.id,auth.uid(),'edu_author',r.version,'save',old_state,r.state);
 return r.id;
end $$;
create or replace function public.edu_workspace() returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$ begin
 if not public.edu_confirmed() then raise exception 'EDU_CONFIRMED_REQUIRED' using errcode='42501'; end if;
 return jsonb_build_object('user_id',auth.uid(),'roles',coalesce((select jsonb_agg(role order by role) from public.edu_roles where user_id=auth.uid()),'[]'::jsonb),'items',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'version',i.version,'state',i.state,'payload',i.payload,'curriculum',i.curriculum,'editorial_notes',i.editorial_notes,'author_id',i.author_id,'reviewer_id',i.reviewer_id,'reviewed_version',i.reviewed_version) order by i.updated_at desc,i.id) from public.edu_items i where (i.author_id=auth.uid() and public.edu_has_role('edu_author')) or (i.author_id<>auth.uid() and i.state in ('submitted','approved','published') and public.edu_has_role('edu_reviewer')) or (i.state in ('approved','published') and public.edu_has_role('edu_publisher'))),'[]'::jsonb));
end $$;
drop function public.edu_catalog();
create function public.edu_catalog() returns table(id uuid,version integer,payload jsonb,published_at timestamptz,curriculum jsonb) language sql stable security definer set search_path=pg_catalog,public as $$ select i.id,i.version,i.payload,i.published_at,i.curriculum from public.edu_items i where i.state='published' and i.reviewed_version=i.version and i.reviewer_id<>i.author_id order by i.published_at desc,i.id $$;
revoke all on function public.edu_curriculum_default(),public.edu_validate_curriculum(jsonb,text,boolean),public.edu_metadata_guard(),public.edu_metadata_snapshot(),public.edu_save_curriculum(uuid,integer,jsonb,jsonb,text),public.edu_catalog() from public,anon,authenticated,service_role;
grant execute on function public.edu_save_curriculum(uuid,integer,jsonb,jsonb,text) to authenticated;
grant execute on function public.edu_catalog() to anon,authenticated;
notify pgrst, 'reload schema';
