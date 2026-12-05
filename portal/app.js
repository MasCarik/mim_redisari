/* Isolated staging portal. No production fallback, no local PII persistence. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => String.fromCharCode(38) + '#' + c.charCodeAt(0) + ';');
  const labels = {draft:'Draft',submitted:'Diajukan',verification:'Dalam verifikasi',revision:'Perlu perbaikan',accepted:'Diterima',waitlist:'Cadangan',rejected:'Ditolak'};
  let db, user, role, periods = [], applications = [], editing = null, recovery = false;
  const message = text => { $('#message').textContent = text; };
  const formatDate = value => value ? new Date(value).toLocaleString('id-ID') : '—';
  async function action(button, work) {
    if (button) button.disabled = true;
    try { await work(); } catch (e) { message('Operasi belum berhasil: ' + (e.message || 'Periksa koneksi dan coba lagi.')); }
    finally { if (button) button.disabled = false; }
  }
  function resetEditor() {
    editing = null;
    $('#application-form').reset();
    $('#application-form').elements.period_id.disabled = false;
    $('#form-title').textContent = 'Buat draft pendaftaran';
  }
  function clearPrivateState() {
    applications = []; user = null; role = null; editing = null;
    $('#applications').replaceChildren();
    $('#application-form').reset();
    $('#auth-form').reset();
    $('#receipt-content').replaceChildren();
    $('#receipt').close();
    for (const id of ['application-card','applications-card','logout']) $('#' + id).hidden = true;
    $('#auth-card').hidden = false;
  }
  async function load() {
    const { data: sessionData, error: sessionError } = await db.auth.getSession();
    if (sessionError) throw sessionError;
    user = sessionData.session?.user || null;
    const result = await db.from('admission_periods').select('id,title,opens_at,closes_at').eq('enabled',true).order('opens_at');
    if (result.error) throw result.error;
    periods = result.data;
    $('#periods').innerHTML = periods.map(p => `<p><strong>${esc(p.title)}</strong><br>${esc(formatDate(p.opens_at))} — ${esc(formatDate(p.closes_at))}</p>`).join('');
    if (!periods.length) $('#periods').textContent = 'Belum ada periode penerimaan yang dipublikasikan.';
    $('#application-form').elements.period_id.innerHTML = periods.map(p => `<option value="${esc(p.id)}">${esc(p.title)}</option>`).join('');
    $('#connection').textContent = 'Backend lingkungan uji merespons. Gunakan data sintetis saja.';
    $('#auth-card').hidden = !!user;
    $('#logout').hidden = !user;
    $('#application-card').hidden = !user || recovery;
    $('#applications-card').hidden = !user || recovery;
    if (!user) { clearPrivateState(); return; }
    const access = await db.from('admission_roles').select('role').eq('user_id',user.id).maybeSingle();
    if (access.error) throw access.error;
    role = access.data?.role || null;
    $('#list-title').textContent = role ? 'Antrean penerimaan · ' + (role === 'admin' ? 'Administrator' : 'Operator') : 'Pendaftaran saya';
    let query = db.from('admission_applications').select('*').order('created_at',{ascending:false}).limit(100);
    // Staff queue excludes other users' drafts in RLS. Guardians explicitly scope to self.
    if (!role) query = query.eq('owner_id',user.id);
    const rows = await query;
    if (rows.error) throw rows.error;
    applications = rows.data;
    render();
  }
  function render() {
    const q = $('#search').value.trim().toLocaleLowerCase('id');
    const rows = applications.filter(a => `${a.applicant_name} ${a.registration_number || ''}`.toLocaleLowerCase('id').includes(q));
    $('#applications').innerHTML = rows.length ? rows.map(a => {
      const own = a.owner_id === user.id;
      const edit = own && ['draft','revision'].includes(a.status);
      let controls = edit ? `<button data-edit="${esc(a.id)}">Edit draft</button><button data-next="submitted" data-id="${esc(a.id)}">Ajukan</button>` : '';
      if (role && a.status === 'submitted') controls += `<button data-next="verification" data-id="${esc(a.id)}">Mulai verifikasi</button>`;
      if (role && a.status === 'verification') controls += `<button data-next="revision" data-id="${esc(a.id)}">Minta perbaikan</button>`;
      if (role === 'admin' && a.status === 'verification') controls += ['accepted','waitlist','rejected'].map(next => `<button data-next="${next}" data-id="${esc(a.id)}">${labels[next]}</button>`).join('');
      if (a.registration_number) controls += `<button data-receipt="${esc(a.id)}">Bukti pendaftaran</button>`;
      return `<article class="application"><span class="badge">${esc(labels[a.status] || a.status)}</span><h4>${esc(a.applicant_name)}</h4><p>${esc(a.registration_number || 'Nomor diterbitkan setelah pengajuan')}<br>Wali: ${esc(a.parent_name)} · Diperbarui ${esc(formatDate(a.updated_at))}</p>${a.guardian_note ? `<p class="note">Catatan untuk wali: ${esc(a.guardian_note)}</p>` : ''}<div class="inline">${controls}</div></article>`;
    }).join('') : '<div class="empty">Tidak ada pendaftaran pada daftar ini. Maksimal 100 data terbaru dimuat.</div>';
  }
  $('#search').addEventListener('input',render);
  $('#new-application').onclick = resetEditor;
  $('#close-receipt').onclick = () => $('#receipt').close();
  $('#print-receipt').onclick = () => window.print();
  $('#applications').onclick = e => {
    const button = e.target.closest('button');
    if (!button) return;
    const id = button.dataset.id || button.dataset.edit || button.dataset.receipt;
    const row = applications.find(a => a.id === id);
    if (!row) return;
    if (button.dataset.edit) {
      editing = row;
      for (const field of ['period_id','applicant_name','birth_date','parent_name','phone','address','previous_school']) $('#application-form').elements[field].value = row[field];
      $('#application-form').elements.period_id.disabled = true;
      $('#application-form').elements.consent.checked = false;
      $('#form-title').textContent = 'Perbarui draft · ' + row.applicant_name;
      $('#application-card').scrollIntoView();
    } else if (button.dataset.receipt) {
      $('#receipt-content').innerHTML = `<p class="eyebrow">MIM REDISARI · BUKTI UJI</p><h2>Bukti pendaftaran PPDB</h2><dl><dt>Nomor pendaftaran</dt><dd>${esc(row.registration_number)}</dd><dt>Nama calon siswa</dt><dd>${esc(row.applicant_name)}</dd><dt>Wali</dt><dd>${esc(row.parent_name)}</dd><dt>Status terkini</dt><dd>${esc(labels[row.status])}</dd><dt>Tanggal pengajuan</dt><dd>${esc(formatDate(row.submitted_at))}</dd></dl><p>Bukti pengajuan bukan jaminan diterima. Dokumen ini berasal dari lingkungan uji, bukan keputusan resmi madrasah.</p>`;
      $('#receipt').showModal();
    } else if (button.dataset.next) {
      const next = button.dataset.next;
      let note = '';
      if (next === 'revision') { note = prompt('Catatan perbaikan untuk wali (5–1000 karakter):'); if (!note || note.trim().length < 5 || note.length > 1000) return; }
      if (!confirm(`Lanjutkan status menjadi ${labels[next]}? Pastikan data telah diperiksa.`)) return;
      action(button,async () => {
        const result = await db.rpc('admission_transition',{p_id:row.id,p_next:next,p_note:note,p_version:row.version});
        if (result.error) throw result.error;
        await load(); message('Status berhasil diperbarui oleh backend.');
      });
    }
  };
  $('#application-form').onsubmit = e => {
    e.preventDefault();
    action(e.submitter,async () => {
      const form = e.target;
      if (!periods.length) throw Error('Belum ada periode yang dapat dipilih.');
      const payload = Object.fromEntries(new FormData(form));
      const period = editing?.period_id || payload.period_id;
      delete payload.period_id;
      payload.consent = form.elements.consent.checked;
      payload.privacy_version = 'staging-1';
      const result = await db.rpc('admission_save',{p_id:editing?.id || null,p_period:period,p_payload:payload,p_version:editing?.version || 0});
      if (result.error) throw result.error;
      resetEditor(); await load(); message('Draft berhasil disimpan ke backend. Belum diajukan untuk verifikasi.');
    });
  };
  $('#auth-form').onsubmit = e => {
    e.preventDefault();
    action(e.submitter,async () => {
      const result = await db.auth.signInWithPassword({email:e.target.elements.email.value.trim(),password:e.target.elements.password.value});
      if (result.error) throw result.error;
      e.target.reset(); await load(); message('Berhasil masuk ke lingkungan uji.');
    });
  };
  $('#signup').onclick = e => action(e.target,async () => {
    const form = $('#auth-form');
    if (!form.reportValidity()) return;
    const result = await db.auth.signUp({email:form.elements.email.value.trim(),password:form.elements.password.value,options:{emailRedirectTo:location.origin + location.pathname}});
    if (result.error) throw result.error;
    form.reset(); message('Jika pendaftaran diizinkan, periksa email untuk verifikasi akun uji.');
  });
  $('#forgot').onclick = e => action(e.target,async () => {
    const email = $('#auth-form').elements.email;
    if (!email.reportValidity() || !email.value) return;
    const result = await db.auth.resetPasswordForEmail(email.value.trim(),{redirectTo:location.origin + location.pathname});
    if (result.error) throw result.error;
    message('Jika akun terdaftar, tautan pemulihan akan dikirim. Periksa email.');
  });
  $('#recovery-form').onsubmit = e => {
    e.preventDefault();
    action(e.submitter,async () => {
      const result = await db.auth.updateUser({password:e.target.elements.password.value});
      if (result.error) throw result.error;
      e.target.reset(); await db.auth.signOut(); recovery = false;
      $('#recovery').hidden = true; clearPrivateState(); message('Kata sandi diperbarui. Silakan masuk kembali.');
    });
  };
  $('#logout').onclick = e => action(e.target,async () => {
    const result = await db.auth.signOut();
    if (result.error) throw result.error;
    clearPrivateState(); message('Anda telah keluar.');
  });
  $('#refresh').onclick = e => action(e.target,load);
  async function start() {
    const cfg = window.MIM_PORTAL_CONFIG;
    if (cfg?.environment !== 'staging' || !cfg.supabaseUrl || !cfg.publishableKey) {
      $('#connection').textContent = 'Mode pratinjau · Backend uji belum dikonfigurasi. Login, penyimpanan, dan pengajuan dinonaktifkan. Tidak ada data yang disimpan.';
      return;
    }
    if (new URL(cfg.supabaseUrl).hostname === 'tlouagpcnbqatvliwhwb.supabase.co') throw Error('Konfigurasi produksi lama ditolak. Gunakan proyek uji terpisah.');
    if (!cfg.supabaseUrl.startsWith('https://') || !cfg.publishableKey.startsWith('sb_publishable_')) throw Error('Gunakan URL HTTPS dan publishable key proyek uji.');
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2.49.8');
    db = createClient(cfg.supabaseUrl,cfg.publishableKey,{auth:{persistSession:false}});
    db.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        recovery = true; $('#recovery').hidden = false;
        $('#application-card').hidden = true; $('#applications-card').hidden = true;
      }
      if (event === 'SIGNED_OUT') clearPrivateState();
    });
    for (const el of document.querySelectorAll('#auth-form button,#refresh')) el.disabled = false;
    await load();
  }
  start().catch(e => {
    clearPrivateState();
    $('#connection').textContent = 'Backend uji belum dapat dimuat: ' + e.message;
    message('Belum ada penyimpanan yang dikonfirmasi. Periksa konfigurasi dan koneksi.');
  });
})();
