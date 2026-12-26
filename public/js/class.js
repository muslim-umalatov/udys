// "09:00:00" → "9:00"
function formatTime(t) {
  if (!t) return '—';
  const [h, m] = t.split(':');
  return `${parseInt(h, 10)}:${m}`;
}

// "2026-04-15" → "15/04/2026"  (saat dilimi sorununu önler)
function formatDate(d) {
  if (!d) return '—';
  const str = String(d).slice(0, 10);
  const [y, m, day] = str.split('-');
  return `${parseInt(day, 10)}/${m}/${y}`;
}

const ICON_MEGAPHONE = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="2,9 7,9 20,3 20,21 7,15 2,15"/></svg>`;
const ICON_TASK      = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`;
const ICON_EDIT      = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
const ICON_TRASH     = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>`;

// Transpone edilmiş ders planı tablosu
function renderScheduleTable(schedule) {
  if (!schedule.length) {
    return '<div class="class-table-empty">Henüz eklenmemiş</div>';
  }
  const colHeaders = schedule.map((_, i) => `<th>Ders ${i + 1}</th>`).join('');
  const gunRow     = schedule.map(s => `<td>${escHtml(s.day  || '—')}</td>`).join('');
  const saatRow    = schedule.map(s => `<td>${escHtml(formatTime(s.time))}</td>`).join('');
  const dersRow    = schedule.map(s => `<td>${escHtml(s.room || '—')}</td>`).join('');
  return `
    <table class="preview-table">
      <thead><tr><th></th>${colHeaders}</tr></thead>
      <tbody>
        <tr><td class="preview-row-label">Gün</td>${gunRow}</tr>
        <tr><td class="preview-row-label">Saat</td>${saatRow}</tr>
        <tr><td class="preview-row-label">Derslik</td>${dersRow}</tr>
      </tbody>
    </table>`;
}

// Transpone edilmiş sınav programı tablosu
function renderExamsTable(exams) {
  if (!exams.length) {
    return '<div class="class-table-empty">Henüz eklenmemiş</div>';
  }
  const colHeaders = exams.map(e => `<th>${escHtml(e.exam_type || '—')}</th>`).join('');
  const gunRow     = exams.map(e => `<td>${escHtml(formatDate(e.date))}</td>`).join('');
  const saatRow    = exams.map(e => `<td>${escHtml(formatTime(e.time))}</td>`).join('');
  const dersRow    = exams.map(e => `<td>${escHtml(e.room || '—')}</td>`).join('');
  return `
    <table class="preview-table">
      <thead><tr><th></th>${colHeaders}</tr></thead>
      <tbody>
        <tr><td class="preview-row-label">Gün</td>${gunRow}</tr>
        <tr><td class="preview-row-label">Saat</td>${saatRow}</tr>
        <tr><td class="preview-row-label">Derslik</td>${dersRow}</tr>
      </tbody>
    </table>`;
}

function renderClassPage(cls, isOwner) {
  document.title = `${cls.subject_name} — ÜDYS`;

  const evalsHtml = cls.evaluations.length
    ? cls.evaluations.map(e =>
        `<p class="class-info-line">${escHtml(e.eval_type)}: <strong>%${e.percentage}</strong></p>`
      ).join('')
    : '<p class="class-info-line class-info-empty">Henüz eklenmemiş</p>';

  const bannerFile = (typeof CATALOG !== 'undefined' && CATALOG.courseBanners?.[cls.course_code]) || null;
  const bannerHtml = bannerFile
    ? `<img class="class-banner-img" src="/images/${escHtml(bannerFile)}" alt="">`
    : `<div class="class-banner-placeholder"></div>`;

  const menuHtml = isOwner ? `
    <div class="class-menu-wrap" id="class-menu-wrap">
      <button class="class-menu-toggle" id="class-menu-toggle">⋮</button>
      <div class="class-menu-dropdown" id="class-menu-dropdown">
        <button class="class-menu-item" id="btn-edit-class">${ICON_EDIT} Düzenle</button>
        <button class="class-menu-item class-menu-item--danger" id="btn-delete-class">${ICON_TRASH} Sınıfı sil</button>
      </div>
    </div>` : '';

  const duyuruBtnHtml = isOwner
    ? `<button class="btn-duyuru-yap" id="btn-duyuru-yap">${ICON_MEGAPHONE} Duyuru Yap</button>`
    : '';

  const odevBtnHtml = isOwner
    ? `<button class="btn-duyuru-yap" id="btn-odev-ver">${ICON_TASK} Ödev Ver</button>`
    : '';

  document.getElementById('class-page').innerHTML = `
    <h1 class="class-title">${escHtml(cls.subject_name)}</h1>

    <div class="class-header-card">
      <div class="class-info-cols">

        <div class="class-info-col">
          <span class="class-info-label">DERS</span>
          <p class="class-info-line">Ders kodu: <strong>${escHtml(cls.course_code)}</strong></p>
          <p class="class-info-line">Sınıf kodu: <strong>${escHtml(cls.join_code)}</strong></p>
        </div>

        <div class="class-info-col">
          <span class="class-info-label">ÖĞRETİM ÜYELERİ</span>
          <p class="class-info-line">Öğretmen: <strong>${escHtml(cls.teacher_first_name)} ${escHtml(cls.teacher_last_name)}</strong></p>
        </div>

        <div class="class-info-col">
          <span class="class-info-label">DEĞERLENDİRME</span>
          ${evalsHtml}
        </div>

        <div class="class-accordion">
          <button class="class-accordion-btn" data-body="body-ders-plani">
            DERS PLANI <span class="accordion-chevron">▾</span>
          </button>
          <div class="class-accordion-body" id="body-ders-plani" hidden>
            ${renderScheduleTable(cls.schedule)}
          </div>
        </div>

        <div class="class-accordion">
          <button class="class-accordion-btn" data-body="body-sinav-programi">
            SINAV PROGRAMI <span class="accordion-chevron">▾</span>
          </button>
          <div class="class-accordion-body" id="body-sinav-programi" hidden>
            ${renderExamsTable(cls.exams)}
          </div>
        </div>

        <div></div>

      </div>

      <div class="class-banner-wrap">
        ${menuHtml}
        ${bannerHtml}
      </div>
    </div>

    <div class="class-content-columns">
      <section>
        <div class="class-section-header">
          <h2 class="section-title" style="margin-bottom:0">Duyurular</h2>
          ${duyuruBtnHtml}
        </div>
        <div class="announcements-container" id="announcements-container">
          <p class="announcements-empty">Herhangi bir paylaşım yapılmamıştır</p>
        </div>
      </section>

      <section>
        <div class="class-section-header">
          <h2 class="section-title" style="margin-bottom:0">Ödevler</h2>
          ${odevBtnHtml}
        </div>
        <div class="assignments-container" id="assignments-container">
          <p class="announcements-empty">Henüz bir ödev yok</p>
        </div>
      </section>
    </div>
  `;

  // Accordion açma/kapama
  document.querySelectorAll('.class-accordion-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const body = document.getElementById(btn.getAttribute('data-body'));
      const opening = body.hidden;
      body.hidden = !opening;
      btn.classList.toggle('open', opening);
    });
  });

  // ⋮ Menü (sadece sahip için)
  if (isOwner) {
    const toggle   = document.getElementById('class-menu-toggle');
    const dropdown = document.getElementById('class-menu-dropdown');

    toggle.addEventListener('click', e => {
      e.stopPropagation();
      dropdown.classList.toggle('open');
    });

    document.addEventListener('click', () => dropdown.classList.remove('open'));

    document.getElementById('btn-delete-class').addEventListener('click', async () => {
      if (!confirm(`"${cls.subject_name}" sınıfını silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.`)) return;
      try {
        await apiFetch(`/api/classes/${cls.id}`, { method: 'DELETE' });
        window.location.href = '/pages/home.html';
      } catch (err) {
        alert(err.message || 'Sınıf silinemedi.');
      }
    });
  }
}

async function init() {
  const params  = new URLSearchParams(window.location.search);
  const classId = parseInt(params.get('id'), 10);

  if (isNaN(classId)) {
    window.location.replace('/pages/home.html');
    return;
  }

  let user, classes, cls, isOwner;

  try {
    const [userData, classesData, classData] = await Promise.all([
      apiFetch('/api/auth/me'),
      apiFetch('/api/classes'),
      apiFetch(`/api/classes/${classId}`),
    ]);
    user    = userData.user;
    classes = classesData.classes;
    cls     = classData.class;
    isOwner = classData.isOwner;
  } catch (err) {
    if (err.status === 401) {
      window.location.replace('/pages/login.html');
    } else {
      document.getElementById('class-page').innerHTML =
        `<div class="classes-empty">${err.status === 403 || err.status === 404
          ? 'Bu sınıfa erişim yetkiniz yok veya sınıf bulunamadı.'
          : 'Bir hata oluştu.'}</div>`;
    }
    return;
  }

  initLayout({ user, classes, activePage: String(classId) });
  renderClassPage(cls, isOwner);
  if (isOwner) initEditClass(cls);
  initAnnouncements(classId, isOwner);
  initAssignments(classId, isOwner);

  // Sınıfa katılma modali
  function openJoin() {
    document.getElementById('join-code-input').value = '';
    document.getElementById('modal-error').style.display = 'none';
    document.getElementById('join-modal').classList.add('open');
    document.getElementById('join-code-input').focus();
  }
  function closeJoin() {
    document.getElementById('join-modal').classList.remove('open');
  }

  document.getElementById('sidebar-join-btn')?.addEventListener('click', openJoin);
  document.getElementById('modal-close-btn').addEventListener('click', closeJoin);
  document.getElementById('join-modal').addEventListener('click', e => {
    if (e.target === document.getElementById('join-modal')) closeJoin();
  });

  document.getElementById('btn-katil').addEventListener('click', async () => {
    const code  = document.getElementById('join-code-input').value.trim();
    const errEl = document.getElementById('modal-error');
    errEl.style.display = 'none';

    if (!code) {
      errEl.textContent = 'Lütfen sınıf kodunu girin.';
      errEl.style.display = 'block';
      return;
    }

    try {
      await apiFetch('/api/classes/join', { method: 'POST', body: { join_code: code } });
      closeJoin();
      window.location.reload();
    } catch (err) {
      errEl.textContent = err.message || 'Bir hata oluştu.';
      errEl.style.display = 'block';
    }
  });
}

init();
