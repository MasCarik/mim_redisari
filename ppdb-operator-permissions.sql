-- MI Muhammadiyah Redisari
-- Hak kelola PPDB untuk Administrator dan Operator (role editor).
-- Jalankan satu kali di SQL Editor proyek Supabase MI Muhammadiyah Redisari.
-- Tidak mengubah atau menghapus data yang sudah tersimpan.

-- Hak tambah data pendaftar oleh staf madrasah.
DROP POLICY IF EXISTS ppdb_staff_insert ON public.ppdb_applications;
CREATE POLICY ppdb_staff_insert
ON public.ppdb_applications
FOR INSERT
TO authenticated
WITH CHECK (public.site_is_staff());

-- Hak hapus data pendaftar oleh staf madrasah.
DROP POLICY IF EXISTS ppdb_staff_delete ON public.ppdb_applications;
CREATE POLICY ppdb_staff_delete
ON public.ppdb_applications
FOR DELETE
TO authenticated
USING (public.site_is_staff());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ppdb_applications TO authenticated;

-- Kebijakan SELECT dan UPDATE staf yang sudah ada tetap dipakai.
-- Kebijakan INSERT publik yang sudah ada tidak diubah.
