-- PPDB sepanjang tahun. Additive; tidak mengubah Auth, peran, RLS atau data lama.
begin;
alter table public.admission_periods alter column closes_at drop not null;
comment on column public.admission_periods.closes_at is 'NULL berarti pendaftaran sepanjang tahun tanpa tanggal penutupan.';

-- Pertahankan validasi, penguncian, consent, audit dan grant RPC yang telah ditinjau.
do $$
declare definition text; signature text;
begin
  foreach signature in array array['public.admission_save(uuid,uuid,jsonb,integer)', 'public.admission_transition(uuid,text,text,integer)'] loop
    select pg_get_functiondef(signature::regprocedure) into definition;
    if position('now() between opens_at and closes_at' in definition) = 0 then
      raise exception 'Definisi RPC tidak sesuai; tinjau sebelum aktivasi: %', signature;
    end if;
    execute replace(definition, 'now() between opens_at and closes_at', 'now() >= opens_at and (closes_at is null or now() <= closes_at)');
  end loop;
end $$;

-- Status publik hanya boolean, bukan akses ke tabel pengaturan internal.
create function public.admission_registration_open() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select registration_enabled from public.admission_service_settings where id), false)
$$;
revoke all on function public.admission_registration_open() from public;
grant execute on function public.admission_registration_open() to anon, authenticated;

update public.admission_service_settings set registration_enabled = true where id;
do $$ begin
  if not exists(select 1 from public.admission_service_settings where id and registration_enabled) then
    raise exception 'Pengaturan layanan PPDB tidak tersedia';
  end if;
end $$;
insert into public.admission_periods(title, opens_at, closes_at, enabled)
values ('PPDB sepanjang tahun', now(), null, true);
commit;
