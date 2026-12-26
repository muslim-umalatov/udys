// HTML-güvenli dönüşüm
function escHtml(str) {
  const d = document.createElement('div');
  d.textContent = str ?? '';
  return d.innerHTML;
}

// SVG ikonlar
const ICON = {
  menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5z"/><polyline points="9 21 9 12 15 12 15 21"/></svg>`,
  class: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>`,
  logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
};

function renderTopbar(user) {
  const topbar = document.getElementById('topbar');
  if (!topbar) return;

  topbar.innerHTML = `
    <a class="topbar-brand" href="/pages/home.html">
      <img src="/images/imu-logo-clean.png" alt="IMU">
      <span class="topbar-brand-name">Üniversite Ders Yönetim Sistemi</span>
    </a>
    <div class="topbar-right">
      <div class="topbar-user">
        ${ICON.user}
        <span>${escHtml(user.first_name)} ${escHtml(user.last_name)}</span>
      </div>
      <button class="topbar-logout" id="btn-logout">
        ${ICON.logout}
        Çıkış Yap
      </button>
    </div>
  `;

  document.getElementById('btn-logout').addEventListener('click', async () => {
    try { await apiFetch('/api/auth/logout', { method: 'POST' }); } catch {}
    window.location.href = '/pages/login.html';
  });
}

function renderSidebar(classes, activePage) {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;

  const classItems = classes.map(cls => `
    <li class="sidebar-nav-item ${activePage === String(cls.id) ? 'active' : ''}">
      <a href="/pages/class.html?id=${cls.id}">
        ${ICON.class}
        <span class="nav-label">${escHtml(cls.subject_name)}</span>
      </a>
    </li>
  `).join('');

  sidebar.innerHTML = `
    <div class="sidebar-header" id="sidebar-toggle">
      ${ICON.menu}
      <span class="sidebar-header-title nav-label">Menu</span>
    </div>
    <ul class="sidebar-nav">
      <li class="sidebar-nav-item ${activePage === 'home' ? 'active' : ''}">
        <a href="/pages/home.html">${ICON.home} <span class="nav-label">Ana sayfa</span></a>
      </li>
      ${classItems}
      <li class="sidebar-nav-item">
        <button id="sidebar-join-btn">${ICON.plus} <span class="nav-label">Sınıfa katıl</span></button>
      </li>
    </ul>
  `;

  // Sidebar daralt / genişlet — durum sayfalar arası korunur
  const appLayout = document.querySelector('.app-layout');
  if (!appLayout) return;

  function getLabels() {
    return document.querySelectorAll('.nav-label');
  }

  if (localStorage.getItem('sidebarCollapsed') === 'true') {
    appLayout.classList.add('sidebar-collapsed');
    getLabels().forEach(el => el.classList.add('hidden'));
  }

  document.getElementById('sidebar-toggle').addEventListener('click', () => {
    const collapsed = appLayout.classList.toggle('sidebar-collapsed');
    // Metinler anında gizlenir/gösterilir — genişlik geçişinden bağımsız
    getLabels().forEach(el => el.classList.toggle('hidden', collapsed));
    localStorage.setItem('sidebarCollapsed', String(collapsed));
  });
}

function initLayout({ user, classes = [], activePage = 'home' }) {
  renderTopbar(user);
  renderSidebar(classes, activePage);
}
