-- MODERASI TERPADU MIM REDISARI
-- Aman dijalankan ulang (idempotent). Tidak menghapus data konten.
-- Jalankan di Supabase SQL Editor pada project MIM Redisari.

begin;

-- 1. Tambahkan metadata moderasi tanpa mengubah kolom bisnis yang sudah dipakai website.
do $$
declare t text;
begin
  foreach t in array array['news','events','gallery','staff','achievements'] loop
    execute format('alter table public.%I add column if not exists created_by uuid references auth.users(id) on delete set null', t);
    execute format('alter table public.%I add column if not exists moderation_status text', t);
    execute format('alter table public.%I add column if not exists submitted_at timestamptz', t);
    execute format('alter table public.%I add column if not exists reviewed_by uuid references auth.users(id) on delete set null', t);
    execute format('alter table public.%I add column if not exists reviewed_at timestamptz', t);
    execute format('alter table public.%I add column if not exists review_note text', t);
  end loop;
end $$;

-- 2. Tandai seluruh konten lama yang memang sudah tampil sebagai published.
-- Konten lama yang belum tampil tetap draft. Ini menjaga tampilan publik yang sudah ada.
update public.news set moderation_status = case when status = 'published' then 'published' else 'draft' end where moderation_status is null;
update public.events set moderation_status = case when status in ('scheduled','completed') then 'published' else 'draft' end where moderation_status is null;
update public.gallery set moderation_status = case when is_public then 'published' else 'draft' end where moderation_status is null;
update public.staff set moderation_status = case when is_public then 'published' else 'draft' end where moderation_status is null;
update public.achievements set moderation_status = case when is_public then 'published' else 'draft' end where moderation_status is null;

-- 3. Default untuk konten baru. Operator akan selalu mengirim status pending dari dashboard.
alter table public.news alter column moderation_status set default 'pending';
alter table public.events alter column moderation_status set default 'pending';
alter table public.gallery alter column moderation_status set default 'pending';
alter table public.staff alter column moderation_status set default 'pending';
alter table public.achievements alter column moderation_status set default 'pending';

-- 4. Validasi status workflow.
do $$
declare t text;
begin
  foreach t in array array['news','events','gallery','staff','achievements'] loop
    execute format('alter table public.%I alter column moderation_status set not null', t);
    execute format('alter table public.%I drop constraint if exists %I', t, t || '_moderation_status_check');
    execute format('alter table public.%I add constraint %I check (moderation_status in (''draft'',''pending'',''published''))', t, t || '_moderation_status_check');
  end loop;
end $$;

-- 5. Hapus kebijakan generik yang memberi admin dan editor hak kelola sama.
drop policy if exists news_staff_manage on public.news;
drop policy if exists news_public_read on public.news;
drop policy if exists events_staff_manage on public.events;
drop policy if exists events_public_read on public.events;
drop policy if exists gallery_staff_manage on public.gallery;
drop policy if exists gallery_public_read on public.gallery;
drop policy if exists staff_staff_manage on public.staff;
drop policy if exists staff_public_read on public.staff;
drop policy if exists achievements_staff_manage on public.achievements;
drop policy if exists achievements_public_read on public.achievements;

-- Hapus kebijakan versi migrasi ini bila skrip dijalankan ulang.
do $$
declare t text; suffix text;
begin
  foreach t in array array['news','events','gallery','staff','achievements'] loop
    foreach suffix in array array['admin_manage','editor_read_own','editor_insert_own','editor_update_own','editor_delete_own'] loop
      execute format('drop policy if exists %I on public.%I', t || '_' || suffix, t);
    end loop;
  end loop;
end $$;

-- 6. NEWS: publik hanya membaca yang sudah lolos moderasi.
create policy news_public_read on public.news for select to anon, authenticated
  using (moderation_status = 'published' and status = 'published');
create policy news_admin_manage on public.news for all to authenticated
  using (exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'admin'))
  with check (exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'admin'));
create policy news_editor_read_own on public.news for select to authenticated
  using (created_by = auth.uid() and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'editor'));
create policy news_editor_insert_own on public.news for insert to authenticated
  with check (created_by = auth.uid() and moderation_status in ('draft','pending') and status = 'draft'
    and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'editor'));
create policy news_editor_update_own on public.news for update to authenticated
  using (created_by = auth.uid() and moderation_status <> 'published'
    and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'editor'))
  with check (created_by = auth.uid() and moderation_status in ('draft','pending') and status = 'draft'
    and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'editor'));
create policy news_editor_delete_own on public.news for delete to authenticated
  using (created_by = auth.uid() and moderation_status <> 'published'
    and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'editor'));

-- 7. EVENTS: status kegiatan (scheduled/completed) tetap dipisahkan dari status moderasi.
create policy events_public_read on public.events for select to anon, authenticated
  using (moderation_status = 'published' and status in ('scheduled','completed'));
create policy events_admin_manage on public.events for all to authenticated
  using (exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'admin'))
  with check (exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'admin'));
create policy events_editor_read_own on public.events for select to authenticated
  using (created_by = auth.uid() and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'editor'));
create policy events_editor_insert_own on public.events for insert to authenticated
  with check (created_by = auth.uid() and moderation_status in ('draft','pending')
    and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'editor'));
create policy events_editor_update_own on public.events for update to authenticated
  using (created_by = auth.uid() and moderation_status <> 'published'
    and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'editor'))
  with check (created_by = auth.uid() and moderation_status in ('draft','pending')
    and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'editor'));
create policy events_editor_delete_own on public.events for delete to authenticated
  using (created_by = auth.uid() and moderation_status <> 'published'
    and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'editor'));

-- 8. GALLERY, STAFF, ACHIEVEMENTS: is_public tetap dipakai frontend lama.
do $$
declare t text;
begin
  foreach t in array array['gallery','staff','achievements'] loop
    execute format('create policy %I on public.%I for select to anon, authenticated using (moderation_status = ''published'' and is_public = true)', t || '_public_read', t);
    execute format('create policy %I on public.%I for all to authenticated using (exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = ''admin'')) with check (exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = ''admin''))', t || '_admin_manage', t);
    execute format('create policy %I on public.%I for select to authenticated using (created_by = auth.uid() and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = ''editor''))', t || '_editor_read_own', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (created_by = auth.uid() and moderation_status in (''draft'',''pending'') and is_public = false and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = ''editor''))', t || '_editor_insert_own', t);
    execute format('create policy %I on public.%I for update to authenticated using (created_by = auth.uid() and moderation_status <> ''published'' and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = ''editor'')) with check (created_by = auth.uid() and moderation_status in (''draft'',''pending'') and is_public = false and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = ''editor''))', t || '_editor_update_own', t);
    execute format('create policy %I on public.%I for delete to authenticated using (created_by = auth.uid() and moderation_status <> ''published'' and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = ''editor''))', t || '_editor_delete_own', t);
  end loop;
end $$;

-- 9. Hak SQL dasar tetap diberikan; RLS yang menentukan baris mana yang boleh diakses.
grant select on public.news, public.events, public.gallery, public.staff, public.achievements to anon, authenticated;
grant insert, update, delete on public.news, public.events, public.gallery, public.staff, public.achievements to authenticated;

-- 10. Jejak audit perubahan konten (buat, ubah, hapus, setujui, kembalikan).
create table if not exists public.content_moderation_log (
  id bigint generated always as identity primary key,
  table_name text not null,
  record_id uuid not null,
  action text not null check (action in ('INSERT','UPDATE','DELETE')),
  actor_id uuid references auth.users(id) on delete set null,
  old_data jsonb,
  new_data jsonb,
  changed_at timestamptz not null default now()
);
create index if not exists content_moderation_log_record_idx
  on public.content_moderation_log(table_name, record_id, changed_at desc);
alter table public.content_moderation_log enable row level security;
drop policy if exists content_moderation_log_admin_read on public.content_moderation_log;
create policy content_moderation_log_admin_read on public.content_moderation_log
  for select to authenticated
  using (exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'admin'));
grant select on public.content_moderation_log to authenticated;
revoke insert, update, delete on public.content_moderation_log from anon, authenticated;

create or replace function public.log_content_moderation_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  oldj jsonb;
  newj jsonb;
  rid uuid;
begin
  if tg_op = 'INSERT' then
    newj := to_jsonb(new);
    rid := (newj ->> 'id')::uuid;
  elsif tg_op = 'UPDATE' then
    oldj := to_jsonb(old);
    newj := to_jsonb(new);
    rid := (newj ->> 'id')::uuid;
  else
    oldj := to_jsonb(old);
    rid := (oldj ->> 'id')::uuid;
  end if;
  insert into public.content_moderation_log(table_name, record_id, action, actor_id, old_data, new_data)
  values (tg_table_name, rid, tg_op, auth.uid(), oldj, newj);
  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['news','events','gallery','staff','achievements','inspirations'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_moderation_audit', t);
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.log_content_moderation_change()', t || '_moderation_audit', t);
  end loop;
end $$;

commit;

-- Catatan penting:
-- Inspirasi sudah memiliki kebijakan khusus dan tidak diubah oleh migrasi ini.
-- PPDB dan site_settings tidak disentuh.
-- Operator tidak dapat mengubah moderation_status menjadi published melalui RLS.
