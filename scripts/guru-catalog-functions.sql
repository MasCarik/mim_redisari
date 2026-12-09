-- Source fragment for generating the additive migration; not applied separately.
create function public.guru_catalog_descriptor(p_id text) returns jsonb language sql immutable set search_path=pg_catalog, public as $$ select d from jsonb_array_elements(public.guru_catalog_contract()->'catalogue') d where d->>'id'=p_id $$;
create function public.guru_catalog_bytes(v jsonb) returns bigint language plpgsql immutable set search_path=pg_catalog, public as $$
declare n bigint;begin
if jsonb_typeof(v)='object' then select 2+coalesce(sum(octet_length(to_jsonb(key)::text)+1+public.guru_catalog_bytes(value)),0)+greatest(count(*)-1,0) into n from jsonb_each(v);
elsif jsonb_typeof(v)='array' then select 2+coalesce(sum(public.guru_catalog_bytes(value)),0)+greatest(count(*)-1,0) into n from jsonb_array_elements(v);
else n:=octet_length(v::text);end if;return n;end $$;
create function public.guru_catalog_cell(v jsonb,d jsonb) returns void language plpgsql immutable set search_path=pg_catalog, public as $$
declare s text;i int;c int;begin
if v is null or jsonb_typeof(v)<>'string' then raise exception using errcode='22023',message='GURU_FIELD';end if;
s:=v#>>'{}';if length(s)>(d->>'maxLength')::int then raise exception using errcode='22023',message='GURU_LENGTH';end if;
for i in 1..length(s) loop c:=ascii(substr(s,i,1));if c between 0 and 8 or c in (11,12) or c between 14 and 31 or c between 127 and 159 or c between 8234 and 8238 or c between 8294 and 8297 then raise exception using errcode='22023',message='GURU_CONTROL';end if;end loop;
if d ? 'options' and not (d->'options' @> jsonb_build_array(s)) then raise exception using errcode='22023',message='GURU_OPTIONS';end if;
if d->>'type'='number' and s<>'' then
if (coalesce((d->>'integer')::boolean,false) and s !~ '^(0|[1-9][0-9]*)$') or (not coalesce((d->>'integer')::boolean,false) and s !~ '^(0|[1-9][0-9]*)(\.[0-9]{1,2})?$') then raise exception using errcode='22023',message='GURU_NUMBER';end if;
if s::numeric<(d->>'min')::numeric or s::numeric>(d->>'max')::numeric then raise exception using errcode='22023',message='GURU_RANGE';end if;end if;end $$;
create function public.guru_catalog_object(v jsonb,fields jsonb,exact boolean default true) returns void language plpgsql immutable set search_path=pg_catalog, public as $$
declare f jsonb;k text;begin
if v is null or jsonb_typeof(v)<>'object' then raise exception using errcode='22023',message='GURU_OBJECT';end if;
for k in select jsonb_object_keys(v) loop if not exists(select 1 from jsonb_array_elements(fields) d where d->>'key'=k) then raise exception using errcode='22023',message='GURU_KEYS';end if;end loop;
for f in select * from jsonb_array_elements(fields) loop if exact or v ? (f->>'key') then perform public.guru_catalog_cell(v->(f->>'key'),f);end if;end loop;end $$;
create or replace function public.guru_validate(p_type text,p_payload jsonb) returns void language plpgsql set search_path=pg_catalog, public as $$
declare d jsonb;t jsonb;r jsonb;c jsonb;k text;expected text;result numeric;operand text;missing boolean;idx int;begin
if p_type='profile' then
-- Legacy three fields remain mandatory; all new profile fields are optional.
if p_payload is null or jsonb_typeof(p_payload)<>'object' or not (p_payload ?& array['name','number','school']) or public.guru_catalog_bytes(p_payload)>65536 then raise exception using errcode='22023',message='GURU_PROFILE';end if;
perform public.guru_catalog_object(p_payload,public.guru_catalog_contract()->'profileFields',false);return;
end if;
if p_type<>'document' or not coalesce(p_payload ? 'template_id',false) then perform public.guru_validate_legacy(p_type,p_payload);return;end if;
if jsonb_typeof(p_payload)<>'object' or public.guru_catalog_bytes(p_payload)>65536 then raise exception using errcode='22023',message='GURU_PAYLOAD';end if;
if (select array_agg(x order by x) from jsonb_object_keys(p_payload) x) is distinct from array['identity','kind','tables','template_id','template_version','title','values'] then raise exception using errcode='22023',message='GURU_KEYS';end if;
d:=public.guru_catalog_descriptor(p_payload->>'template_id');
if d is null or p_payload->'template_version'<>'1'::jsonb or p_payload->'kind'<>d->'kind' then raise exception using errcode='22023',message='GURU_TEMPLATE';end if;
perform public.guru_catalog_cell(p_payload->'title','{"maxLength":200}'::jsonb);
if btrim(p_payload->>'title',E' \t\n\r'||chr(11)||chr(12)||chr(160)||chr(5760)||chr(8192)||chr(8193)||chr(8194)||chr(8195)||chr(8196)||chr(8197)||chr(8198)||chr(8199)||chr(8200)||chr(8201)||chr(8202)||chr(8232)||chr(8233)||chr(8239)||chr(8287)||chr(12288)||chr(65279))='' then raise exception using errcode='22023',message='GURU_TITLE';end if;
perform public.guru_catalog_object(p_payload->'identity',public.guru_catalog_contract()->'identityFields');
if p_payload->'identity'->>'phase'<>(case p_payload->'identity'->>'grade' when '1' then 'A' when '2' then 'A' when '3' then 'B' when '4' then 'B' else 'C' end) then raise exception using errcode='22023',message='GURU_PHASE';end if;
perform public.guru_catalog_object(p_payload->'values',d->'fields');
if jsonb_typeof(p_payload->'tables')<>'object' then raise exception using errcode='22023',message='GURU_TABLES';end if;
if (select array_agg(x order by x) from jsonb_object_keys(p_payload->'tables') x) is distinct from (select array_agg(x->>'key' order by x->>'key') from jsonb_array_elements(d->'tables') x) then raise exception using errcode='22023',message='GURU_TABLE_KEYS';end if;
for t in select * from jsonb_array_elements(d->'tables') loop
if jsonb_typeof(p_payload->'tables'->(t->>'key'))<>'array' then raise exception using errcode='22023',message='GURU_ROWS';end if;
if jsonb_array_length(p_payload->'tables'->(t->>'key'))>(t->>'maxRows')::int or (coalesce((t->>'printOnly')::boolean,false) and jsonb_array_length(p_payload->'tables'->(t->>'key'))<>0) then raise exception using errcode='22023',message='GURU_ROWS';end if;
for r in select * from jsonb_array_elements(p_payload->'tables'->(t->>'key')) loop
perform public.guru_catalog_object(r,t->'columns');
for c in select * from jsonb_array_elements(t->'columns') where value ? 'computed' loop
result:=0;missing:=false;idx:=0;
for k in select jsonb_array_elements_text(c->'computed'->'keys') loop
operand:=r->>k;idx:=idx+1;if operand='' then missing:=true;else result:=result+case when c->'computed'->>'operation'='difference' and idx>1 then -operand::numeric else operand::numeric end;end if;end loop;
if missing then expected:='';else if result<0 then raise exception using errcode='22023',message='GURU_TOTAL';end if;expected:=result::text;end if;
if r->>(c->>'key')<>expected then raise exception using errcode='22023',message='GURU_TOTAL';end if;end loop;end loop;end loop;
end $$;
