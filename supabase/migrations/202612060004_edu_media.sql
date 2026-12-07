-- Private structured media; no public catalog changes, seeds or role provisioning.
alter table public.edu_items add column media jsonb default null;
alter table public.edu_versions add column media jsonb default null;

-- Recursive validation uses exact key sets at every object boundary.
create function public.edu_media_object(v jsonb, keys text[]) returns void language plpgsql immutable set search_path=pg_catalog as $$ begin
 if jsonb_typeof(v) is distinct from 'object' then raise exception 'EDU_MEDIA_OBJECT' using errcode='22023'; end if;
 if (select count(*) from jsonb_object_keys(v))<>cardinality(keys) or not(v ?& keys) then raise exception 'EDU_MEDIA_KEYS' using errcode='22023'; end if;
end $$;
create function public.edu_media_text(v jsonb, max_length integer, identifier boolean default false) returns void language plpgsql immutable set search_path=pg_catalog as $$
declare s text;
begin
 if jsonb_typeof(v) is distinct from 'string' then raise exception 'EDU_MEDIA_TEXT' using errcode='22023'; end if;
 s:=v #>> '{}';
 if char_length(s)>max_length or s ~ '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]' or (identifier and s !~ '^[a-z][a-z0-9-]{0,63}$') then raise exception 'EDU_MEDIA_TEXT' using errcode='22023'; end if;
end $$;
create function public.edu_media_number(v jsonb) returns void language plpgsql immutable set search_path=pg_catalog as $$ begin
 if jsonb_typeof(v) is distinct from 'number' then raise exception 'EDU_MEDIA_NUMBER' using errcode='22023'; end if;
 if (v #>> '{}')::numeric not between 0 and 100 then raise exception 'EDU_MEDIA_NUMBER' using errcode='22023'; end if;
end $$;
create function public.edu_validate_media(m jsonb) returns void language plpgsql immutable set search_path=pg_catalog,public as $$
declare c jsonb; a jsonb; o jsonb; v jsonb; k text; ids text[]:=array[]::text[]; activity_ids text[]:=array[]::text[]; refs text[];
begin
 if m is null then return; end if;
 perform public.edu_media_object(m,array['schema_version','guide','cards','activities','worksheet']);
 if m->'schema_version' is distinct from '1'::jsonb then raise exception 'EDU_MEDIA_SCHEMA' using errcode='22023'; end if;
 perform public.edu_media_text(m->'guide',6000);
 foreach k in array array['cards','activities','worksheet'] loop
  if jsonb_typeof(m->k) is distinct from 'array' then raise exception 'EDU_MEDIA_ARRAY' using errcode='22023'; end if;
  if jsonb_array_length(m->k) not between 3 and (case when k='cards' then 24 else 12 end) then raise exception 'EDU_MEDIA_COUNT' using errcode='22023'; end if;
 end loop;
 for c in select value from jsonb_array_elements(m->'cards') loop
  perform public.edu_media_object(c,array['id','label','text','visual','x','y','value']);
  perform public.edu_media_text(c->'id',64,true);
  if c->>'id'=any(ids) then raise exception 'EDU_MEDIA_DUPLICATE' using errcode='22023'; end if;
  ids:=array_append(ids,c->>'id');
  foreach k in array array['label','text','visual'] loop perform public.edu_media_text(c->k,2000); end loop;
  if c->>'visual' not in ('pencil','book','seed','plant','person','water','box','grid','meeting','emotion') then raise exception 'EDU_MEDIA_VISUAL' using errcode='22023'; end if;
  foreach k in array array['x','y','value'] loop perform public.edu_media_number(c->k); end loop;
 end loop;
 for a in select value from jsonb_array_elements(m->'activities') loop
  perform public.edu_media_object(a,array['id','kind','prompt','card_ids','options','target']);
  perform public.edu_media_text(a->'id',64,true);
  if a->>'id'=any(activity_ids) then raise exception 'EDU_MEDIA_DUPLICATE' using errcode='22023'; end if;
  activity_ids:=array_append(activity_ids,a->>'id');
  perform public.edu_media_text(a->'kind',2000); perform public.edu_media_text(a->'prompt',2000);
  if a->>'kind' not in ('match','count','choice','deliberate') then raise exception 'EDU_MEDIA_KIND' using errcode='22023'; end if;
  perform public.edu_media_number(a->'target');
  if jsonb_typeof(a->'card_ids') is distinct from 'array' or jsonb_typeof(a->'options') is distinct from 'array' then raise exception 'EDU_MEDIA_ARRAY' using errcode='22023'; end if;
  if jsonb_array_length(a->'card_ids') not between 1 and 24 or jsonb_array_length(a->'options') not between 2 and 8 then raise exception 'EDU_MEDIA_COUNT' using errcode='22023'; end if;
  refs:=array[]::text[];
  for v in select value from jsonb_array_elements(a->'card_ids') loop
   perform public.edu_media_text(v,64,true);
   if not((v #>> '{}')=any(ids)) or (v #>> '{}')=any(refs) then raise exception 'EDU_MEDIA_REFERENCE' using errcode='22023'; end if;
   refs:=array_append(refs,v #>> '{}');
  end loop;
  for o in select value from jsonb_array_elements(a->'options') loop
   perform public.edu_media_object(o,array['label','feedback','correct']);
   perform public.edu_media_text(o->'label',2000); perform public.edu_media_text(o->'feedback',2000);
   if jsonb_typeof(o->'correct') is distinct from 'boolean' then raise exception 'EDU_MEDIA_BOOLEAN' using errcode='22023'; end if;
  end loop;
 end loop;
 for v in select value from jsonb_array_elements(m->'worksheet') loop perform public.edu_media_text(v,2000); end loop;
end $$;
create function public.edu_media_guard() returns trigger language plpgsql set search_path=pg_catalog,public as $$ begin
 perform public.edu_validate_media(new.media);
 if tg_op='UPDATE' and new.media is distinct from old.media and (new.version<>old.version+1 or new.reviewer_id is not null or new.reviewed_version is not null or new.state not in ('draft','withdrawn')) then raise exception 'EDU_MEDIA_VERSION_CONFLICT' using errcode='40001'; end if;
 return new;
end $$;
create trigger edu_media_guard before insert or update on public.edu_items for each row execute function public.edu_media_guard();
create function public.edu_media_snapshot() returns trigger language plpgsql set search_path=pg_catalog,public as $$ begin
 select media into new.media from public.edu_items where id=new.item_id and version=new.version;
 if not found then raise exception 'EDU_VERSION_CONFLICT' using errcode='40001'; end if;
 return new;
end $$;
create trigger edu_media_snapshot before insert on public.edu_versions for each row execute function public.edu_media_snapshot();
create function public.edu_save_media(p_id uuid,p_version integer,p_media jsonb) returns uuid language plpgsql security definer set search_path=pg_catalog,public as $$
declare r public.edu_items%rowtype;
begin
 if not public.edu_has_role('edu_author') then raise exception 'EDU_AUTHOR_REQUIRED' using errcode='42501'; end if;
 select * into r from public.edu_items where id=p_id for update;
 if not found or r.author_id<>auth.uid() then raise exception 'EDU_NOT_AUTHORIZED' using errcode='42501'; end if;
 if r.version is distinct from p_version or r.state<>'draft' then raise exception 'EDU_VERSION_OR_STATE_CONFLICT' using errcode='40001'; end if;
 perform public.edu_validate_media(p_media);
 update public.edu_items set media=p_media,version=version+1,reviewer_id=null,reviewed_version=null,published_at=null,updated_at=now() where id=r.id returning * into r;
 insert into public.edu_versions(item_id,version,payload,author_id) values(r.id,r.version,r.payload,r.author_id);
 insert into public.edu_audit(item_id,actor_id,actor_role,version,action,from_state,to_state) values(r.id,auth.uid(),'edu_author',r.version,'save','draft','draft');
 return r.id;
end $$;
create or replace function public.edu_workspace() returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$ begin
 if not public.edu_confirmed() then raise exception 'EDU_CONFIRMED_REQUIRED' using errcode='42501'; end if;
 return jsonb_build_object('user_id',auth.uid(),'roles',coalesce((select jsonb_agg(role order by role) from public.edu_roles where user_id=auth.uid()),'[]'::jsonb),'items',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'version',i.version,'state',i.state,'payload',i.payload,'curriculum',i.curriculum,'editorial_notes',i.editorial_notes,'media',i.media,'author_id',i.author_id,'reviewer_id',i.reviewer_id,'reviewed_version',i.reviewed_version) order by i.updated_at desc,i.id) from public.edu_items i where (i.author_id=auth.uid() and public.edu_has_role('edu_author')) or (i.author_id<>auth.uid() and i.state in ('submitted','approved','published') and public.edu_has_role('edu_reviewer')) or (i.state in ('approved','published') and public.edu_has_role('edu_publisher'))),'[]'::jsonb));
end $$;
revoke all on function public.edu_media_object(jsonb,text[]),public.edu_media_text(jsonb,integer,boolean),public.edu_media_number(jsonb),public.edu_validate_media(jsonb),public.edu_media_guard(),public.edu_media_snapshot(),public.edu_save_media(uuid,integer,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.edu_save_media(uuid,integer,jsonb) to authenticated;
notify pgrst, 'reload schema';
