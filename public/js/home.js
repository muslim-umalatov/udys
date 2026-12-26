const MONTHS_TR_HOME = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran',
                        'Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];

function formatDueDateHome(str) {
  if (!str) return null;
  const d = new Date(str);
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${MONTHS_TR_HOME[d.getMonth()]}, ${h}:${m}`;
}

async function loadMyAssignments() {
  const container = document.getElementById('hw-mine-container');
  if (!container) return;
  try {
    const data = await apiFetch('/api/assignments/mine');
    const assignments = data.assignments;
    if (!assignments.length) {
      container.innerHTML = '<p class="hw-mine-empty">Henüz bir ödev yok</p>';
      return;
    }
    container.innerHTML = `<div class="hw-mine-list">${
      assignments.map(a => {
        const dueFmt = formatDueDateHome(a.due_date);
        return `
          <a class="hw-mine-item" href="/pages/class.html?id=${a.class_id}">
            <span class="hw-mine-subject">${escHtml(a.subject_name)}</span>
            <span class="hw-mine-title">${escHtml(a.title)}</span>
            ${dueFmt ? `<span class="hw-mine-due">Teslim: ${escHtml(dueFmt)}</span>` : ''}
          </a>`;
      }).join('')
    }</div>`;
  } catch {
    container.innerHTML = '<p class="hw-mine-empty">Ödevler yüklenemedi.</p>';
  }
}

// "09:00:00" → "9:00"
function formatTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':');
  return `${parseInt(h, 10)}:${m}`;
}

function renderClasses(classes, userRole) {
  const list = document.getElementById('classes-list');

  // "Sınıf oluştur" yalnızca öğretmenlere görünür
  const createBtn = document.getElementById('btn-create-class');
  if (userRole === 'teacher') createBtn.style.display = 'flex';

  if (!classes.length) {
    list.innerHTML = '<div class="classes-empty">Herhangi bir sınıfa katılmamışsınız</div>';
    return;
  }

  list.innerHTML = classes.map(cls => {
    const s = cls.schedule?.[0];
    const room    = s?.room      ?? '—';
    const day     = s?.day       ?? '—';
    const time    = s ? formatTime(s.time) : '—';
    const teacher = `${cls.teacher_first_name ?? ''} ${cls.teacher_last_name ?? ''}`.trim() || '—';

    return `
      <a class="class-item-card" href="/pages/class.html?id=${cls.id}">
        <div class="class-item-info">
          <div>
            <span class="class-item-name">${escHtml(cls.subject_name)}</span>
            <span class="class-item-code">${escHtml(cls.course_code)}</span>
          </div>
          <div class="class-item-meta">
            Derslik: <strong>${escHtml(room)}</strong><br>
            Öğretmen: <strong>${escHtml(teacher)}</strong><br>
            Ders günü: <strong>${escHtml(day)} (${escHtml(time)})</strong>
          </div>
        </div>
        <span class="class-item-arrow">→</span>
      </a>
    `;
  }).join('');
}

// Modal yönetimi
function openModal() {
  document.getElementById('join-code-input').value = '';
  document.getElementById('modal-error').style.display = 'none';
  document.getElementById('join-modal').classList.add('open');
  document.getElementById('join-code-input').focus();
}

function closeModal() {
  document.getElementById('join-modal').classList.remove('open');
}

async function loadAndRender(user) {
  const { classes } = await apiFetch('/api/classes');
  initLayout({ user, classes, activePage: 'home' });
  renderClasses(classes, user.role);

  // Sidebar join butonu
  document.getElementById('sidebar-join-btn')?.addEventListener('click', openModal);
  return classes;
}

async function init() {
  let user;
  try {
    const data = await apiFetch('/api/auth/me');
    user = data.user;
  } catch {
    window.location.replace('/pages/login.html');
    return;
  }

  window.__udysUser = user;
  window.__udysLoadAndRender = loadAndRender;

  let classes = await loadAndRender(user);
  loadMyAssignments();

  // Join butonları (şapkadaki + sidebar)
  document.getElementById('btn-join-class').addEventListener('click', openModal);
  document.getElementById('modal-close-btn').addEventListener('click', closeModal);

  // Overlay tıklamasıyla kapat
  document.getElementById('join-modal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('join-modal')) closeModal();
  });

  // Katıl butonu
  document.getElementById('btn-katil').addEventListener('click', async () => {
    const code = document.getElementById('join-code-input').value.trim();
    const errEl = document.getElementById('modal-error');
    errEl.style.display = 'none';

    if (!code) {
      errEl.textContent = 'Lütfen sınıf kodunu girin.';
      errEl.style.display = 'block';
      return;
    }

    try {
      await apiFetch('/api/classes/join', { method: 'POST', body: { join_code: code } });
      closeModal();
      classes = await loadAndRender(user);
      // Sidebar join butonunu yeniden bağla
      document.getElementById('sidebar-join-btn')?.addEventListener('click', openModal);
    } catch (err) {
      errEl.textContent = err.message || 'Bir hata oluştu.';
      errEl.style.display = 'block';
    }
  });
}

init();
