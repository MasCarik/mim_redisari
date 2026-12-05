-- Rubrik Inspirasi MI Muhammadiyah Redisari
create table if not exists public.inspirations (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author_name text not null,
  category text not null default 'Ide dan Gagasan',
  cover_url text,
  body text not null,
  status text not null default 'pending' check (status in ('draft','pending','published')),
  published_at date,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists inspirations_status_published_idx
  on public.inspirations(status, published_at desc);
create index if not exists inspirations_created_by_idx
  on public.inspirations(created_by);
alter table public.inspirations enable row level security;

-- Pengunjung umum hanya dapat membaca tulisan yang sudah diterbitkan.
drop policy if exists "Public can read published inspirations" on public.inspirations;
create policy "Public can read published inspirations"
  on public.inspirations for select to anon, authenticated
  using (status = 'published');

-- Admin dapat membaca dan mengelola seluruh tulisan.
drop policy if exists "Admins manage all inspirations" on public.inspirations;
create policy "Admins manage all inspirations"
  on public.inspirations for all to authenticated
  using (exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'admin'))
  with check (exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'admin'));

-- Guru/Operator dapat membuat tulisan dan membaca/mengubah tulisan miliknya sendiri.
drop policy if exists "Editors create own inspirations" on public.inspirations;
create policy "Editors create own inspirations"
  on public.inspirations for insert to authenticated
  with check (created_by = auth.uid() and ((status in ('draft','pending') and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'editor')) or exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'admin')));
drop policy if exists "Editors read own inspirations" on public.inspirations;
create policy "Editors read own inspirations"
  on public.inspirations for select to authenticated
  using (created_by = auth.uid() and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'editor'));
drop policy if exists "Editors update own unpublished inspirations" on public.inspirations;
create policy "Editors update own unpublished inspirations"
  on public.inspirations for update to authenticated
  using (created_by = auth.uid() and status <> 'published' and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'editor'))
  with check (created_by = auth.uid() and status <> 'published' and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'editor'));
drop policy if exists "Editors delete own unpublished inspirations" on public.inspirations;
create policy "Editors delete own unpublished inspirations"
  on public.inspirations for delete to authenticated
  using (created_by = auth.uid() and status <> 'published' and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'editor'));

grant select on public.inspirations to anon, authenticated;
grant insert, update, delete on public.inspirations to authenticated;
