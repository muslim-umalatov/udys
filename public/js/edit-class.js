(function () {
  let classId = null;
  let schedule = [];
  let exams = [];
  let evaluations = [];

  function fmtTime(t) {
    if (!t) return '';
    const [h, m] = String(t).split(':');
    return `${parseInt(h, 10)}:${m}`;
  }

  function fmtDateIso(d) {
    if (!d) return '';
    return String(d).slice(0, 10);
  }

  function fmtDateDisplay(iso) {
    if (!iso) return '—';
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  // ---- Değerlendirme türleri dropdown ----
  function populateEvalTypes() {
    const sel = document.getElementById('ec-eval-type');
    sel.innerHTML = '<option value="">Değerlendirme türü seçiniz</option>';
    CATALOG.evaluationTypes.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t;
      opt.textContent = t;
      sel.appendChild(opt);
    });
  }

  // ---- Preview tablolar ----
  function renderSchedulePreview() {
    const el = document.getElementById('ec-schedule-preview');
    if (!schedule.length) {
      el.innerHTML = '<div class="preview-empty">Ders eklenmedi</div>';
      return;
    }
    const cols  = schedule.map((_, i) => `<th>Ders ${i + 1}</th>`).join('');
    const gun   = schedule.map(s => `<td>${escHtml(s.day)}</td>`).join('');
    const saat  = schedule.map(s => `<td>${escHtml(s.time)}</td>`).join('');
    const ders  = schedule.map(s => `<td>${escHtml(s.room)}</td>`).join('');
    el.innerHTML = `
      <table class="preview-table">
        <thead><tr><th></th>${cols}</tr></thead>
        <tbody>
          <tr><td class="preview-row-label">Gün</td>${gun}</tr>
          <tr><td class="preview-row-label">Saat</td>${saat}</tr>
          <tr><td class="preview-row-label">Derslik</td>${ders}</tr>
        </tbody>
      </table>`;
  }

  function renderExamPreview() {
    const el = document.getElementById('ec-exam-preview');
    if (!exams.length) {
      el.innerHTML = '<div class="preview-empty">Sınav eklenmedi</div>';
      return;
    }
    const cols = exams.map(e => `<th>${escHtml(e.type)}</th>`).join('');
    const gun  = exams.map(e => `<td>${escHtml(fmtDateDisplay(e.date))}</td>`).join('');
    const saat = exams.map(e => `<td>${escHtml(e.time)}</td>`).join('');
    const ders = exams.map(e => `<td>${escHtml(e.room)}</td>`).join('');
    el.innerHTML = `
      <table class="preview-table">
        <thead><tr><th></th>${cols}</tr></thead>
        <tbody>
          <tr><td class="preview-row-label">Gün</td>${gun}</tr>
          <tr><td class="preview-row-label">Saat</td>${saat}</tr>
          <tr><td class="preview-row-label">Derslik</td>${ders}</tr>
        </tbody>
      </table>`;
  }

  function renderEvalPreview() {
    const el = document.getElementById('ec-eval-preview');
    if (!evaluations.length) {
      el.innerHTML = '<div class="preview-empty">Değerlendirme eklenmedi</div>';
      return;
    }
    const cols = evaluations.map(e => `<th>${escHtml(e.type)}</th>`).join('');
    const pct  = evaluations.map(e => `<td>%${e.percentage}</td>`).join('');
    el.innerHTML = `
      <table class="preview-table">
        <thead><tr><th>Faaliyet</th>${cols}</tr></thead>
        <tbody>
          <tr><td class="preview-row-label">Yüzde</td>${pct}</tr>
        </tbody>
      </table>`;
  }

  // ---- Hata ----
  function showError(msg) {
    const el = document.getElementById('edit-modal-error');
    el.textContent = msg;
    el.style.display = 'block';
  }
  function hideError() {
    document.getElementById('edit-modal-error').style.display = 'none';
  }

  // ---- Aç / Kapat ----
  function open() { document.getElementById('edit-modal').classList.add('open'); }
  function close() { document.getElementById('edit-modal').classList.remove('open'); }

  // ---- Dışarıdan çağrılır (class.js → initEditClass(cls)) ----
  window.initEditClass = function (cls) {
    classId = cls.id;

    // Mevcut verilerle doldur
    schedule    = cls.schedule.map(s => ({ day: s.day || '', time: fmtTime(s.time), room: s.room || '' }));
    exams       = cls.exams.map(e => ({ type: e.exam_type || '', date: fmtDateIso(e.date), time: fmtTime(e.time), room: e.room || '' }));
    evaluations = cls.evaluations.map(ev => ({ type: ev.eval_type || '', percentage: ev.percentage }));

    populateEvalTypes();
    renderSchedulePreview();
    renderExamPreview();
    renderEvalPreview();

    // Düzenle butonu (class.js tarafından render edilir)
    document.getElementById('btn-edit-class').addEventListener('click', () => {
      document.getElementById('class-menu-dropdown').classList.remove('open');
      hideError();
      open();
    });

    // Kapat
    document.getElementById('edit-modal-close-btn').addEventListener('click', close);
    document.getElementById('edit-modal').addEventListener('click', e => {
      if (e.target === document.getElementById('edit-modal')) close();
    });

    // Ders Planı
    document.getElementById('ec-sched-add').addEventListener('click', () => {
      const day  = document.getElementById('ec-day').value;
      const time = document.getElementById('ec-time').value.trim();
      const room = document.getElementById('ec-room').value.trim();
      if (!day || !time || !room) { showError('Lütfen gün, saat ve derslik alanlarını doldurunuz.'); return; }
      hideError();
      schedule.push({ day, time, room });
      document.getElementById('ec-day').value = '';
      document.getElementById('ec-time').value = '';
      document.getElementById('ec-room').value = '';
      renderSchedulePreview();
    });

    document.getElementById('ec-sched-del').addEventListener('click', () => {
      schedule.pop();
      renderSchedulePreview();
    });

    // Sınav Programı
    document.getElementById('ec-exam-add').addEventListener('click', () => {
      const type = document.getElementById('ec-exam-type').value;
      const date = document.getElementById('ec-exam-date').value;
      const time = document.getElementById('ec-exam-time').value.trim();
      const room = document.getElementById('ec-exam-room').value.trim();
      if (!type || !date || !time || !room) { showError('Lütfen sınav türü, tarih, saat ve derslik alanlarını doldurunuz.'); return; }
      hideError();
      exams.push({ type, date, time, room });
      document.getElementById('ec-exam-type').value = '';
      document.getElementById('ec-exam-date').value = '';
      document.getElementById('ec-exam-time').value = '';
      document.getElementById('ec-exam-room').value = '';
      renderExamPreview();
    });

    document.getElementById('ec-exam-del').addEventListener('click', () => {
      exams.pop();
      renderExamPreview();
    });

    // Değerlendirme
    document.getElementById('ec-eval-add').addEventListener('click', () => {
      const type = document.getElementById('ec-eval-type').value;
      const pct  = parseInt(document.getElementById('ec-eval-pct').value, 10);
      if (!type || isNaN(pct) || pct < 1) { showError('Lütfen değerlendirme türü ve yüzde değerini giriniz.'); return; }
      const total = evaluations.reduce((s, e) => s + e.percentage, 0);
      if (total + pct > 100) { showError(`Toplam yüzde 100'ü aşamaz. Mevcut toplam: %${total}`); return; }
      hideError();
      evaluations.push({ type, percentage: pct });
      document.getElementById('ec-eval-type').value = '';
      document.getElementById('ec-eval-pct').value = '';
      renderEvalPreview();
    });

    document.getElementById('ec-eval-del').addEventListener('click', () => {
      evaluations.pop();
      renderEvalPreview();
    });

    // Kaydet
    document.getElementById('ec-submit').addEventListener('click', async () => {
      hideError();

      const total = evaluations.reduce((s, e) => s + e.percentage, 0);
      if (total > 100) { showError(`Değerlendirme toplamı %100'ü aşıyor (%${total}).`); return; }

      const payload = {
        schedule:    schedule.map(s => ({ day: s.day, time: s.time, room: s.room })),
        exams:       exams.map(e => ({ exam_type: e.type, date: e.date, time: e.time, room: e.room })),
        evaluations: evaluations.map(e => ({ eval_type: e.type, percentage: e.percentage })),
      };

      try {
        await apiFetch(`/api/classes/${classId}`, { method: 'PATCH', body: payload });
        close();
        window.location.reload();
      } catch (err) {
        showError(err.message || 'Bir hata oluştu.');
      }
    });
  };
})();
