/* Isolated staging portal. No production fallback, no local PII persistence. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => String.fromCharCode(38) + '#' + c.charCodeAt(0) + ';');
  const helpers = globalThis.MIM_PPDB_DATA;
  const labels = helpers.statuses;
  let db, user, role, periods = [], applications = [], editing = null, recovery = false;
  const closed = window.MIM_PORTAL_CONFIG?.environment === 'production-closed';
  const production = ['production-open','production-closed'].includes(window.MIM_PORTAL_CONFIG?.environment);
  let registrationOpen = false;
  const periodOpen = p => Date.now() >= Date.parse(p.opens_at) && (!p.closes_at || Date.now() <= Date.parse(p.closes_at));
  const periodSchedule = p => p.closes_at ? `${formatDate(p.opens_at)} — ${formatDate(p.closes_at)}` : 'Sepanjang tahun · tanpa tanggal penutupan';
  const callbackType = new URLSearchParams(location.hash.slice(1)).get('type');
  if (['invite','recovery'].includes(callbackType)) recovery = true;
  let recoveryPending = false, recoveryComplete = false;
  const callbackError = new URLSearchParams(location.hash.slice(1)).has('error') || new URLSearchParams(location.search).has('error');
  if (callbackError) recovery = true;
  function recoveryMessage(text, complete = false) {
    message(text);
    $('#recovery-result').hidden = !complete;
    $('#message').focus({preventScroll:true});
    $('#message').scrollIntoView({block:'center',behavior:'instant'});
  }
  let hasMore = false, pendingRevision = null;
  const pageSize = 100;
  async function fetchApplications(append = false) {
    const offset = append ? applications.length : 0;
    let query = db.from('admission_applications').select('*').order('created_at',{ascending:false}).order('id').range(offset, offset + pageSize);
    if (!role) query = query.eq('owner_id',user.id);
    else query = query.neq('status','draft');
    const rows = await query;
    if (rows.error) throw rows.error;
    hasMore = rows.data.length > pageSize;
    applications = (append ? applications : []).concat(rows.data.slice(0,pageSize));
    render();
  }
  async function transition(row, next, note = '') {
    const result = await db.rpc('admission_transition',{p_id:row.id,p_next:next,p_note:note,p_version:row.version});
    if (result.error) throw result.error;
    await load(); message('Status berhasil diperbarui oleh backend.');
  }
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
    for (const field of $('#application-form').elements) field.setCustomValidity?.('');
    $('#application-form').elements.period_id.disabled = false;
    $('#form-title').textContent = 'Buat draft pendaftaran';
  }
  function clearPrivateState() {
    applications = []; user = null; role = null; editing = null;
    $('#applications').replaceChildren();
    $('#queue-summary').replaceChildren();
    $('#search').value = ''; $('#status-filter').value = '';
    $('#result-count').textContent = '';
    $('#application-form').reset();
    $('#auth-form').reset();
    $('#receipt-content').replaceChildren();
    $('#receipt').close();
    $('#revision-dialog').close(); pendingRevision = null; hasMore = false;
    $('#load-more').hidden = true;
    for (const id of ['application-card','applications-card','period-admin','logout']) $('#' + id).hidden = true;
    $('#period-admin-list').replaceChildren();
    $('#period-form').reset();
    adminPeriods = []; editingPeriod = null;
    $('#recovery').hidden = !recovery || recoveryComplete;
    $('#auth-card').hidden = false;
  }
  async function load() {
    const { data: sessionData, error: sessionError } = await db.auth.getSession();
    if (sessionError) throw sessionError;
    user = sessionData.session?.user || null;
    const result = await db.from('admission_periods').select('id,title,opens_at,closes_at').eq('enabled',true).order('opens_at');
    if (result.error) throw result.error;
    periods = result.data;
    registrationOpen = !closed;
    if (production && !closed) {
      const service = await db.rpc('admission_registration_open');
      if (service.error) throw service.error;
      registrationOpen = service.data === true;
    }
    $('#periods').innerHTML = periods.map(p => `<p><strong>${esc(p.title)}</strong><br>${esc(periodSchedule(p))}</p>`).join('');
    if (!periods.length) $('#periods').textContent = 'Belum ada periode penerimaan yang dipublikasikan.';
    $('#application-form').elements.period_id.innerHTML = periods.map(p => `<option value="${esc(p.id)}">${esc(p.title)}</option>`).join('');
    $('#connection').textContent = production ? (registrationOpen && periods.some(periodOpen) ? 'PPDB terbuka · Pendaftaran calon siswa dilayani sepanjang tahun. Pengajuan tetap melalui verifikasi dan keputusan madrasah.' : 'Pendaftaran belum tersedia. Silakan hubungi madrasah; akses akun yang sudah ada tetap tersedia.') : 'Backend lingkungan uji merespons. Gunakan data sintetis saja.';
    $('#signup').disabled = !registrationOpen;
    $('#auth-card').hidden = !!user;
    $('#logout').hidden = !user;
    $('#application-card').hidden = true;
    $('#applications-card').hidden = true;
    if (!user) { clearPrivateState(); return; }
    if (recovery) { $('#recovery').hidden = false; $('#period-admin').hidden = true; return; }
    if (production) {
      const claim = await db.rpc('admission_claim_admin');
      if (claim.error) throw claim.error;
    }
    const access = await db.from('admission_roles').select('role').eq('user_id',user.id).maybeSingle();
    if (access.error) throw access.error;
    role = access.data?.role || null;
    $('#list-title').textContent = role ? 'Antrean penerimaan · ' + (role === 'admin' ? 'Administrator' : 'Operator') : 'Pendaftaran saya';
    $('#application-card').hidden = !registrationOpen || !!role || recovery || !periods.some(periodOpen);
    $('#period-admin').hidden = role !== 'admin' || recovery;
    if (role === 'admin' && !recovery) await loadAdminPeriods();
    await fetchApplications();
    $('#applications-card').hidden = false;
  }
  let adminPeriods = [], editingPeriod = null;
  const localInputDate = value => {
    if (!value) return '';
    const date = new Date(value);
    return new Date(date.getTime() - date.getTimezoneOffset()*60000).toISOString().slice(0,16);
  };
  async function loadAdminPeriods() {
    const result = await db.from('admission_periods').select('*').order('opens_at',{ascending:false});
    if (result.error) throw result.error;
    adminPeriods = result.data;
    $('#period-admin-list').innerHTML = adminPeriods.map(p => `<article class="application"><h4>${esc(p.title)}</h4><p>${esc(periodSchedule(p))}<br>${p.enabled ? 'Dipublikasikan.' : 'Tidak dipublikasikan.'}</p><button type="button" data-period-edit="${esc(p.id)}">Ubah periode</button></article>`).join('') || '<p>Belum ada periode. Simpan sebagai draft dahulu sebelum dipublikasikan.</p>';
  }
  $('#period-new').onclick = () => { editingPeriod = null; $('#period-form').reset(); $('#period-editor-title').textContent = 'Tambah periode'; };
  $('#period-admin-list').onclick = e => {
    const button = e.target.closest('[data-period-edit]');
    if (!button) return;
    const period = adminPeriods.find(p => p.id === button.dataset.periodEdit);
    if (!period) return;
    editingPeriod = period;
    const form = $('#period-form');
    form.elements.title.value = period.title;
    form.elements.opens_at.value = localInputDate(period.opens_at);
    form.elements.closes_at.value = localInputDate(period.closes_at);
    form.elements.enabled.checked = period.enabled;
    $('#period-editor-title').textContent = 'Ubah periode · ' + period.title;
    form.scrollIntoView();
  };
  $('#period-form').onsubmit = e => {
    e.preventDefault();
    action(e.submitter, async () => {
      if (role !== 'admin') throw Error('Hanya administrator dapat mengelola periode.');
      if (closed) throw Error('Pengelolaan jadwal terkunci sampai jadwal resmi dan aktivasi disahkan.');
      const form = e.target;
      const payload = {title:form.elements.title.value.trim(),opens_at:new Date(form.elements.opens_at.value).toISOString(),closes_at:form.elements.closes_at.value ? new Date(form.elements.closes_at.value).toISOString() : null,enabled:form.elements.enabled.checked};
      if (payload.title.length < 3 || (payload.closes_at && payload.closes_at <= payload.opens_at)) throw Error('Judul minimal 3 karakter dan waktu tutup harus setelah waktu buka, atau kosong untuk sepanjang tahun.');
      if (payload.enabled && !confirm('Publikasikan periode sesuai jadwal ini? Pastikan jadwal telah disetujui madrasah.')) return;
      let query;
      if (editingPeriod) {
        query = db.from('admission_periods').update(payload).eq('id',editingPeriod.id).eq('title',editingPeriod.title).eq('opens_at',editingPeriod.opens_at).eq('enabled',editingPeriod.enabled);
        query = editingPeriod.closes_at ? query.eq('closes_at',editingPeriod.closes_at) : query.is('closes_at',null);
      } else query = db.from('admission_periods').insert(payload);
      const result = await query.select('id');
      if (result.error) throw result.error;
      if (!result.data.length) throw Error('Periode telah berubah atau akses ditolak. Muat ulang sebelum mengedit kembali.');
      editingPeriod = null; form.reset(); $('#period-editor-title').textContent = 'Tambah periode';
      await load(); message('Periode berhasil disimpan. Periksa kembali status publikasi dan jadwal.');
    });
  };
  function render() {
    const rows = helpers.filter(applications, $('#search').value, $('#status-filter').value);
    const counts = helpers.summary(applications);
    $('#queue-summary').innerHTML = Object.entries(labels).map(([status,label]) => `<div><strong>${counts[status]}</strong><span>${esc(label)}</span></div>`).join('');
    $('#result-count').textContent = `${rows.length} dari ${applications.length} pendaftaran yang dimuat.${hasMore ? ' Masih ada data berikutnya; gunakan Muat lebih banyak. Filter dan ringkasan hanya berlaku pada data yang sudah dimuat, bukan total penerimaan madrasah.' : ' Semua data yang dapat Anda akses sudah dimuat; bukan total penerimaan madrasah.'}`;
    $('#load-more').hidden = !hasMore;
    $('#applications').innerHTML = rows.length ? rows.map(a => {
      const own = a.owner_id === user.id;
      const edit = own && ['draft','revision'].includes(a.status);
      let controls = edit ? `<button data-edit="${esc(a.id)}">Edit draft</button><button data-next="submitted" data-id="${esc(a.id)}">Ajukan</button>` : '';
      if (role && a.status === 'submitted') controls += `<button data-next="verification" data-id="${esc(a.id)}">Mulai verifikasi</button>`;
      if (role && a.status === 'verification') controls += `<button data-next="revision" data-id="${esc(a.id)}">Minta perbaikan</button>`;
      if (role === 'admin' && a.status === 'verification') controls += ['accepted','waitlist','rejected'].map(next => `<button data-next="${next}" data-id="${esc(a.id)}">${labels[next]}</button>`).join('');
      if (a.registration_number) controls += `<button data-receipt="${esc(a.id)}">Bukti pendaftaran</button>`;
      return `<article class="application"><span class="badge">${esc(labels[a.status] || a.status)}</span><h4>${esc(a.applicant_name)}</h4><p>${esc(a.registration_number || 'Nomor diterbitkan setelah pengajuan')}<br>Wali: ${esc(a.parent_name)} · Diperbarui ${esc(formatDate(a.updated_at))}</p><details class="applicant-detail"><summary>Lihat data lengkap</summary><dl><dt>Periode</dt><dd>${esc(periods.find(p => p.id === a.period_id)?.title || a.period_id)}</dd><dt>Tanggal lahir</dt><dd>${esc(a.birth_date)}</dd><dt>Telepon wali</dt><dd>${esc(a.phone)}</dd><dt>Alamat</dt><dd class="preserve-lines">${esc(a.address)}</dd><dt>Asal sekolah</dt><dd>${esc(a.previous_school || 'Tidak diisi')}</dd><dt>Persetujuan privasi</dt><dd>${esc(a.privacy_version)} · ${esc(formatDate(a.consent_at))}</dd><dt>Diajukan</dt><dd>${esc(formatDate(a.submitted_at))}</dd><dt>Keputusan</dt><dd>${esc(formatDate(a.decided_at))}</dd></dl></details>${a.guardian_note ? `<p class="note preserve-lines">Catatan untuk wali: ${esc(a.guardian_note)}</p>` : ''}<div class="inline">${controls}</div></article>`;
    }).join('') : '<div class="empty">Tidak ada pendaftaran yang sesuai. Ubah pencarian atau filter; muat data berikutnya jika tersedia.</div>';
  }
  $('#load-more').onclick = e => action(e.target,() => fetchApplications(true));
  $('#cancel-revision').onclick = () => { $('#revision-dialog').close(); pendingRevision = null; };
  $('#revision-form').onsubmit = e => {
    e.preventDefault();
    const note = e.target.elements.note.value.trim();
    if (note.length < 5 || note.length > 1000) { message('Catatan perbaikan harus 5–1000 karakter.'); return; }
    if (!pendingRevision) return;
    action(e.submitter,async () => {
      await transition(pendingRevision,'revision',note);
      $('#revision-dialog').close(); pendingRevision = null;
    });
  };
  $('#search').addEventListener('input',render);
  $('#status-filter').addEventListener('change',render);
  $('#application-form').addEventListener('input', e => e.target.setCustomValidity?.(''));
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
      $('#receipt-content').innerHTML = `<p class="eyebrow">MIM REDISARI · ${production ? 'BUKTI PENDAFTARAN' : 'BUKTI UJI'}</p><h2>Bukti pendaftaran PPDB</h2><dl><dt>Nomor pendaftaran</dt><dd>${esc(row.registration_number)}</dd><dt>Nama calon siswa</dt><dd>${esc(row.applicant_name)}</dd><dt>Wali</dt><dd>${esc(row.parent_name)}</dd><dt>Status terkini</dt><dd>${esc(labels[row.status])}</dd><dt>Tanggal pengajuan</dt><dd>${esc(formatDate(row.submitted_at))}</dd></dl><p>Bukti pengajuan bukan jaminan diterima. ${production ? 'Keputusan penerimaan ditetapkan madrasah dan ditampilkan pada status pendaftaran.' : 'Dokumen ini berasal dari lingkungan uji, bukan keputusan resmi madrasah.'}</p>`;
      $('#receipt').showModal();
    } else if (button.dataset.next) {
      const next = button.dataset.next;
      if (next === 'revision') {
        pendingRevision = row; $('#revision-form').reset();
        $('#revision-name').textContent = row.applicant_name;
        $('#revision-dialog').showModal(); return;
      }
      if (!confirm(`Lanjutkan status menjadi ${labels[next]}? Pastikan data telah diperiksa.`)) return;
      action(button,() => transition(row,next));
    }
  };
  $('#application-form').onsubmit = e => {
    e.preventDefault();
    action(e.submitter,async () => {
      const form = e.target;
      if (!registrationOpen) throw Error('Pendaftaran belum tersedia.');
      if (!periods.length) throw Error('Belum ada periode yang dapat dipilih.');
      const payload = Object.fromEntries(new FormData(form));
      const period = editing?.period_id || payload.period_id;
      delete payload.period_id;
      payload.consent = form.elements.consent.checked;
      const checked = helpers.validate(payload);
      for (const [field, text] of Object.entries(checked.errors)) form.elements[field].setCustomValidity(text);
      if (!form.reportValidity()) { message('Periksa isian yang ditandai sebelum menyimpan draft.'); return; }
      const result = await db.rpc('admission_save',{p_id:editing?.id || null,p_period:period,p_payload:checked.data,p_version:editing?.version || 0});
      if (result.error) throw result.error;
      resetEditor(); await load(); message('Draft berhasil disimpan ke backend. Belum diajukan untuk verifikasi.');
    });
  };
  $('#auth-form').onsubmit = e => {
    e.preventDefault();
    action(e.submitter,async () => {
      const result = await db.auth.signInWithPassword({email:e.target.elements.email.value.trim(),password:e.target.elements.password.value});
      if (result.error) throw result.error;
      e.target.reset(); await load(); message(production ? 'Berhasil masuk ke layanan PPDB.' : 'Berhasil masuk ke lingkungan uji.');
    });
  };
  $('#signup').onclick = e => action(e.target,async () => {
    if (!registrationOpen) throw Error('Pembuatan akun wali belum tersedia.');
    const form = $('#auth-form');
    if (!form.reportValidity()) return;
    const result = await db.auth.signUp({email:form.elements.email.value.trim(),password:form.elements.password.value,options:{emailRedirectTo:location.origin + '/portal/'}});
    if (result.error) throw result.error;
    form.reset(); message('Periksa email untuk verifikasi akun wali sebelum masuk dan mengajukan pendaftaran.');
  });
  $('#forgot').onclick = e => action(e.target,async () => {
    const email = $('#auth-form').elements.email;
    if (!email.reportValidity() || !email.value) return;
    const result = await db.auth.resetPasswordForEmail(email.value.trim(),{redirectTo:location.origin + '/portal/'});
    if (result.error) throw result.error;
    message('Jika akun terdaftar, tautan pemulihan akan dikirim. Periksa email.');
  });
  $('#recovery-form').onsubmit = e => {
    e.preventDefault();
    if (recoveryPending || recoveryComplete) return;
    action(e.submitter,async () => {
      recoveryPending = true;
      recoveryMessage('Memverifikasi sesi pemulihan. Belum ada perubahan kata sandi yang dikonfirmasi.');
      try {
        if (!recovery) throw Error('Buka tautan pemulihan yang valid dari email.');
        const session = await db.auth.getSession();
        if (session.error || !session.data.session) throw Error('Sesi pemulihan tidak tersedia atau kedaluwarsa. Minta tautan baru melalui Lupa kata sandi.');
        const verified = await db.auth.getUser();
        if (verified.error || !verified.data.user || verified.data.user.id !== session.data.session.user.id) throw Error('Sesi pemulihan tidak valid atau kedaluwarsa. Minta tautan baru melalui Lupa kata sandi.');
        const result = await db.auth.updateUser({password:e.target.elements.password.value});
        if (result.error) throw result.error;
        if (!result.data?.user || result.data.user.id !== verified.data.user.id) throw Error('Backend belum mengonfirmasi pembaruan kata sandi.');
        recoveryComplete = true;
        e.target.reset();
        let logoutError;
        try { logoutError = (await db.auth.signOut({scope:'local'})).error; } catch (error) { logoutError = error; }
        recovery = false;
        clearPrivateState();
        recoveryMessage(logoutError
          ? 'Kata sandi diperbarui oleh backend, tetapi keluar belum berhasil. Klik Keluar atau tutup halaman ini sebelum masuk ke Edu dengan kata sandi baru.'
          : 'Kata sandi diperbarui oleh backend. Anda telah keluar. Silakan masuk ke Edu dengan kata sandi baru.',true);
        if (logoutError) $('#logout').hidden = false;
      } catch (error) {
        recovery = true;
        $('#recovery').hidden = false;
        recoveryMessage('Kata sandi belum dikonfirmasi tersimpan: ' + (error.message || 'Periksa koneksi dan coba lagi.'));
      } finally { recoveryPending = false; }
    });
  };
  $('#logout').onclick = e => action(e.target,async () => {
    const result = await db.auth.signOut();
    if (result.error) throw result.error;
    clearPrivateState();
    if (recoveryComplete) recoveryMessage('Kata sandi diperbarui oleh backend. Anda telah keluar. Silakan masuk ke Edu dengan kata sandi baru.',true);
    else message('Anda telah keluar.');
  });
  $('#refresh').onclick = e => action(e.target,load);
  async function start() {
    const cfg = window.MIM_PORTAL_CONFIG;
    if (!['staging','production-closed','production-open'].includes(cfg?.environment) || !cfg.supabaseUrl || !cfg.publishableKey) {
      $('#connection').textContent = 'Mode pratinjau · Backend uji belum dikonfigurasi. Login, penyimpanan, dan pengajuan dinonaktifkan. Tidak ada data yang disimpan.';
      return;
    }
    if (!production && new URL(cfg.supabaseUrl).hostname === 'tlouagpcnbqatvliwhwb.supabase.co') throw Error('Konfigurasi produksi lama ditolak dalam staging.');
    if (production && (new URL(cfg.supabaseUrl).hostname !== 'tlouagpcnbqatvliwhwb.supabase.co' || cfg.privacyVersion !== 'ppdb-2026-12-06')) throw Error('Konfigurasi produksi tidak cocok.');
    if (!cfg.supabaseUrl.startsWith('https://') || !cfg.publishableKey.startsWith('sb_publishable_')) throw Error('Gunakan URL HTTPS dan publishable key proyek uji.');
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2.49.8');
    if (closed) {
      $('#signup').hidden = true;
      for (const el of $('#period-form').elements) el.disabled = true;
      $('#period-new').disabled = true;
      $('#period-editor-title').textContent = 'Terkunci sampai jadwal resmi disahkan';
    }
    db = createClient(cfg.supabaseUrl,cfg.publishableKey,{auth:{persistSession:false}});
    db.auth.onAuthStateChange((event) => {
      // Synchronous only: awaiting Auth methods here can deadlock the SDK lock.
      if (!recoveryComplete && (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && callbackType === 'invite'))) {
        recovery = true; $('#recovery').hidden = false;
        $('#application-card').hidden = true; $('#applications-card').hidden = true;
        $('#period-admin').hidden = true; $('#auth-card').hidden = true;
      }
      if (event === 'SIGNED_OUT') {
        const interrupted = recovery && !recoveryComplete;
        clearPrivateState();
        if (interrupted && !recoveryPending) recoveryMessage('Sesi pemulihan berakhir atau kedaluwarsa. Kata sandi belum dikonfirmasi tersimpan. Minta tautan baru melalui Lupa kata sandi.');
      }
    });
    await load();
    if (callbackError) recoveryMessage('Tautan pemulihan tidak valid atau kedaluwarsa. Kata sandi belum diubah. Minta tautan baru melalui Lupa kata sandi.');
    for (const el of document.querySelectorAll('#auth-form button,#refresh')) el.disabled = !registrationOpen && el.id === 'signup';
    if (location.hash.includes('access_token=') || location.hash.includes('error=')) history.replaceState(null,'',location.pathname);
  }
  start().catch(e => {
    for (const el of document.querySelectorAll('#auth-form button,#refresh')) el.disabled = true;
    clearPrivateState();
    $('#connection').textContent = 'Backend uji belum dapat dimuat: ' + e.message;
    message('Belum ada penyimpanan yang dikonfirmasi. Periksa konfigurasi dan koneksi.');
  });
})();
