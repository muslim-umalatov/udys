(function () {
  let schedule = [];
  let exams = [];
  let evaluations = [];

  function openCreateModal() {
    resetForm();
    document.getElementById('create-modal').classList.add('open');
  }

  function closeCreateModal() {
    document.getElementById('create-modal').classList.remove('open');
  }

  function resetForm() {
    populateFaculties();
    setSelect('cc-department', 'Bölüm seçiniz', true);
    setSelect('cc-grade', 'Sınıf seçiniz', true);
    setSelect('cc-course', 'Ders seçiniz', true);
    document.getElementById('cc-day').value = '';
    document.getElementById('cc-time').value = '';
    document.getElementById('cc-room').value = '';
    populateExamTypes();
    document.getElementById('cc-exam-date').value = '';
    document.getElementById('cc-exam-time').value = '';
    document.getElementById('cc-exam-room').value = '';
    populateEvalTypes();
    document.getElementById('cc-eval-pct').value = '';
    document.getElementById('cc-join-code').value = '';
    schedule = [];
    exams = [];
    evaluations = [];
    renderSchedulePreview();
    renderExamPreview();
    renderEvalPreview();
    hideError();
  }

  function setSelect(id, placeholder, disabled) {
    const sel = document.getElementById(id);
    sel.innerHTML = `<option value="">${placeholder}</option>`;
    sel.disabled = !!disabled;
  }

  // ---- Cascading dropdowns ----
  function populateFaculties() {
    const sel = document.getElementById('cc-faculty');
    sel.innerHTML = '<option value="">Fakülte seçiniz</option>';
    CATALOG.faculties.forEach(f => {
      const opt = document.createElement('option');
      opt.value = f.name;
      opt.textContent = f.name;
      sel.appendChild(opt);
    });
  }

  function populateExamTypes() {
    const sel = document.getElementById('cc-exam-type');
    sel.innerHTML = '<option value="">Sınav türü seçiniz</option>';
    CATALOG.examTypes.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t;
      opt.textContent = t;
      sel.appendChild(opt);
    });
  }

  function populateEvalTypes() {
    const sel = document.getElementById('cc-eval-type');
    sel.innerHTML = '<option value="">Değerlendirme türü seçiniz</option>';
    CATALOG.evaluationTypes.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t;
      opt.textContent = t;
      sel.appendChild(opt);
    });
  }

  function onFacultyChange(facultyName) {
    setSelect('cc-department', 'Bölüm seçiniz', true);
    setSelect('cc-grade', 'Sınıf seçiniz', true);
    setSelect('cc-course', 'Ders seçiniz', true);
    if (!facultyName) return;

    const fac = CATALOG.faculties.find(f => f.name === facultyName);
    if (!fac || !fac.departments.length) return;

    const deptSel = document.getElementById('cc-department');
    fac.departments.forEach(d => {
      const opt = document.createElement('option');
      opt.value = d.name;
      opt.textContent = d.name;
      deptSel.appendChild(opt);
    });
    deptSel.disabled = false;
  }

  function onDepartmentChange(facultyName, deptName) {
    setSelect('cc-grade', 'Sınıf seçiniz', true);
    setSelect('cc-course', 'Ders seçiniz', true);
    if (!deptName) return;

    const fac = CATALOG.faculties.find(f => f.name === facultyName);
    const dept = fac && fac.departments.find(d => d.name === deptName);
    if (!dept) return;

    const gradeSel = document.getElementById('cc-grade');
    dept.years.forEach(y => {
      const opt = document.createElement('option');
      opt.value = String(y);
      opt.textContent = `${y}. Sınıf`;
      gradeSel.appendChild(opt);
    });
    gradeSel.disabled = dept.years.length === 0;

    const courseSel = document.getElementById('cc-course');
    dept.courses.forEach(c => {
      const opt = document.createElement('option');
      opt.value = JSON.stringify({ name: c.name, code: c.code });
      opt.textContent = `${c.name} — ${c.code}`;
      courseSel.appendChild(opt);
    });
    courseSel.disabled = dept.courses.length === 0;
  }

  // ---- Preview tables ----
  function renderSchedulePreview() {
    const el = document.getElementById('cc-schedule-preview');
    if (!schedule.length) {
      el.innerHTML = '<div class="preview-empty">Ders eklenmedi</div>';
      return;
    }
    const colHeaders = schedule.map((_, i) => `<th>Ders ${i + 1}</th>`).join('');
    const gunRow    = schedule.map(s => `<td>${escHtml(s.day)}</td>`).join('');
    const saatRow   = schedule.map(s => `<td>${escHtml(s.time)}</td>`).join('');
    const dersRow   = schedule.map(s => `<td>${escHtml(s.room)}</td>`).join('');
    el.innerHTML = `
      <table class="preview-table">
        <thead><tr><th></th>${colHeaders}</tr></thead>
        <tbody>
          <tr><td class="preview-row-label">Gün</td>${gunRow}</tr>
          <tr><td class="preview-row-label">Saat</td>${saatRow}</tr>
          <tr><td class="preview-row-label">Derslik</td>${dersRow}</tr>
        </tbody>
      </table>`;
  }

  function formatExamDate(dateStr) {
    if (!dateStr) return '—';
    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}/${y}`;
  }

  function renderExamPreview() {
    const el = document.getElementById('cc-exam-preview');
    if (!exams.length) {
      el.innerHTML = '<div class="preview-empty">Sınav eklenmedi</div>';
      return;
    }
    const colHeaders = exams.map(e => `<th>${escHtml(e.type)}</th>`).join('');
    const dateRow    = exams.map(e => `<td>${escHtml(formatExamDate(e.date))}</td>`).join('');
    const timeRow    = exams.map(e => `<td>${escHtml(e.time)}</td>`).join('');
    const roomRow    = exams.map(e => `<td>${escHtml(e.room)}</td>`).join('');
    el.innerHTML = `
      <table class="preview-table">
        <thead><tr><th></th>${colHeaders}</tr></thead>
        <tbody>
          <tr><td class="preview-row-label">Gün</td>${dateRow}</tr>
          <tr><td class="preview-row-label">Saat</td>${timeRow}</tr>
          <tr><td class="preview-row-label">Derslik</td>${roomRow}</tr>
        </tbody>
      </table>`;
  }

  function renderEvalPreview() {
    const el = document.getElementById('cc-eval-preview');
    if (!evaluations.length) {
      el.innerHTML = '<div class="preview-empty">Değerlendirme eklenmedi</div>';
      return;
    }
    const typeHeaders = evaluations.map(e => `<th>${escHtml(e.type)}</th>`).join('');
    const pctCells   = evaluations.map(e => `<td>%${e.percentage}</td>`).join('');
    el.innerHTML = `
      <table class="preview-table">
        <thead><tr><th>Faaliyet</th>${typeHeaders}</tr></thead>
        <tbody>
          <tr><td class="preview-row-label">Yüzde</td>${pctCells}</tr>
        </tbody>
      </table>`;
  }

  // ---- Error ----
  function showError(msg) {
    const el = document.getElementById('create-modal-error');
    el.textContent = msg;
    el.style.display = 'block';
  }
  function hideError() {
    const el = document.getElementById('create-modal-error');
    el.style.display = 'none';
  }

  // ---- Init ----
  function init() {
    populateFaculties();
    populateExamTypes();
    populateEvalTypes();

    document.getElementById('cc-faculty').addEventListener('change', function () {
      onFacultyChange(this.value);
    });
    document.getElementById('cc-department').addEventListener('change', function () {
      onDepartmentChange(document.getElementById('cc-faculty').value, this.value);
    });

    // Schedule
    document.getElementById('cc-sched-add').addEventListener('click', () => {
      const day  = document.getElementById('cc-day').value;
      const time = document.getElementById('cc-time').value.trim();
      const room = document.getElementById('cc-room').value.trim();
      if (!day || !time || !room) {
        showError('Lütfen gün, saat ve derslik alanlarını doldurunuz.');
        return;
      }
      hideError();
      schedule.push({ day, time, room });
      document.getElementById('cc-day').value = '';
      document.getElementById('cc-time').value = '';
      document.getElementById('cc-room').value = '';
      renderSchedulePreview();
    });

    document.getElementById('cc-sched-del').addEventListener('click', () => {
      schedule.pop();
      renderSchedulePreview();
    });

    // Exams
    document.getElementById('cc-exam-add').addEventListener('click', () => {
      const type = document.getElementById('cc-exam-type').value;
      const date = document.getElementById('cc-exam-date').value;
      const time = document.getElementById('cc-exam-time').value.trim();
      const room = document.getElementById('cc-exam-room').value.trim();
      if (!type || !date || !time || !room) {
        showError('Lütfen sınav türü, tarih, saat ve derslik alanlarını doldurunuz.');
        return;
      }
      hideError();
      exams.push({ type, date, time, room });
      document.getElementById('cc-exam-type').value = '';
      document.getElementById('cc-exam-date').value = '';
      document.getElementById('cc-exam-time').value = '';
      document.getElementById('cc-exam-room').value = '';
      renderExamPreview();
    });

    document.getElementById('cc-exam-del').addEventListener('click', () => {
      exams.pop();
      renderExamPreview();
    });

    // Evaluations
    document.getElementById('cc-eval-add').addEventListener('click', () => {
      const type = document.getElementById('cc-eval-type').value;
      const pct  = parseInt(document.getElementById('cc-eval-pct').value, 10);
      if (!type || isNaN(pct) || pct < 1) {
        showError('Lütfen değerlendirme türü ve yüzde değerini giriniz.');
        return;
      }
      const total = evaluations.reduce((s, e) => s + e.percentage, 0);
      if (total + pct > 100) {
        showError(`Toplam yüzde 100'ü aşamaz. Mevcut toplam: %${total}`);
        return;
      }
      hideError();
      evaluations.push({ type, percentage: pct });
      document.getElementById('cc-eval-type').value = '';
      document.getElementById('cc-eval-pct').value = '';
      renderEvalPreview();
    });

    document.getElementById('cc-eval-del').addEventListener('click', () => {
      evaluations.pop();
      renderEvalPreview();
    });

    // Close
    document.getElementById('create-modal-close-btn').addEventListener('click', closeCreateModal);
    document.getElementById('create-modal').addEventListener('click', e => {
      if (e.target === document.getElementById('create-modal')) closeCreateModal();
    });

    // Submit
    document.getElementById('cc-submit').addEventListener('click', async () => {
      hideError();

      const joinCode = document.getElementById('cc-join-code').value.trim();
      if (joinCode.length !== 8) {
        showError('Sınıf kodu tam 8 karakter olmalıdır.');
        return;
      }
      const courseRaw = document.getElementById('cc-course').value;
      if (!courseRaw) {
        showError('Lütfen bir ders seçiniz.');
        return;
      }
      const total = evaluations.reduce((s, e) => s + e.percentage, 0);
      if (total > 100) {
        showError(`Değerlendirme toplamı %100'ü aşıyor (%${total}).`);
        return;
      }

      let course;
      try { course = JSON.parse(courseRaw); } catch {
        showError('Ders seçiminde bir hata oluştu.');
        return;
      }

      const payload = {
        subject_name: course.name,
        course_code:  course.code,
        faculty:      document.getElementById('cc-faculty').value,
        department:   document.getElementById('cc-department').value,
        grade:        document.getElementById('cc-grade').value,
        join_code:    joinCode,
        schedule:     schedule.map(s => ({ day: s.day, time: s.time, room: s.room })),
        exams:        exams.map(e => ({ exam_type: e.type, date: e.date, time: e.time, room: e.room })),
        evaluations:  evaluations.map(e => ({ eval_type: e.type, percentage: e.percentage }))
      };

      try {
        await apiFetch('/api/classes', { method: 'POST', body: payload });
        closeCreateModal();
        if (window.__udysLoadAndRender && window.__udysUser) {
          await window.__udysLoadAndRender(window.__udysUser);
          document.getElementById('sidebar-join-btn')?.addEventListener('click', () => {
            document.getElementById('join-modal').classList.add('open');
          });
        } else {
          window.location.reload();
        }
      } catch (err) {
        if (err.status === 409) {
          showError('Bu sınıf kodu zaten kullanımda. Farklı bir kod deneyin.');
        } else {
          showError(err.message || 'Bir hata oluştu.');
        }
      }
    });

    // Open buton bağlantısı
    document.getElementById('btn-create-class').addEventListener('click', openCreateModal);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
