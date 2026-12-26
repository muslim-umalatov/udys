(function () {
  // ---- Durum ----
  let _classId;
  let _isOwner;
  let _editingId     = null;
  let _announcements = [];
  let _selectedFiles = [];

  // ---- Sabitler ----
  const MONTHS_TR = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran',
                     'Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];

  const ICON_EDIT  = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
  const ICON_TRASH = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>`;
  const ICON_CLIP  = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`;

  // ---- Yardımcılar ----
  function formatAnnDate(str) {
    const d = new Date(str);
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    return `${d.getDate()} ${MONTHS_TR[d.getMonth()]} ${h}:${m}`;
  }

  function showEditorError(msg) {
    const el = document.getElementById('ann-editor-error');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
  }

  function hideEditorError() {
    const el = document.getElementById('ann-editor-error');
    if (el) el.style.display = 'none';
  }

  function renderFileChips() {
    const list = document.getElementById('ann-files-list');
    if (!list) return;
    list.innerHTML = _selectedFiles.length
      ? _selectedFiles.map((f, i) =>
          `<span class="ann-file-chip">
             ${ICON_CLIP} ${escHtml(f.name)}
             <button type="button" class="ann-chip-remove" data-idx="${i}" title="Kaldır">×</button>
           </span>`
        ).join('')
      : '';

    list.querySelectorAll('.ann-chip-remove[data-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        _selectedFiles.splice(parseInt(btn.dataset.idx, 10), 1);
        renderFileChips();
      });
    });
  }

  function renderExistingFiles(files) {
    const el = document.getElementById('ann-existing-files');
    if (!el) return;
    if (!files || !files.length) { el.innerHTML = ''; return; }
    el.innerHTML =
      `<span class="ann-existing-label">Mevcut ekler:</span>` +
      files.map(f =>
        `<span class="ann-file-chip">
           ${ICON_CLIP} ${escHtml(f.original_name)}
           <button type="button" class="ann-chip-remove" data-file-id="${f.id}" title="Kaldır">×</button>
         </span>`
      ).join('');

    el.querySelectorAll('.ann-chip-remove[data-file-id]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const fileId = parseInt(btn.dataset.fileId, 10);
        try {
          await apiFetch(
            `/api/classes/${_classId}/announcements/${_editingId}/files/${fileId}`,
            { method: 'DELETE' }
          );
          // Önbelleği güncelle ve yeniden çiz
          const ann = _announcements.find(a => a.id === _editingId);
          if (ann) ann.files = ann.files.filter(f => f.id !== fileId);
          renderExistingFiles(ann ? ann.files : []);
        } catch (err) {
          alert(err.message || 'Dosya silinemedi.');
        }
      });
    });
  }

  // ---- Editör HTML şablonu ----
  const EDITOR_HTML = `
    <div class="ann-editor" id="ann-editor" hidden>
      <input type="text" id="ann-title-input" class="ann-title-input" placeholder="Başlık">
      <div class="ann-toolbar">
        <button type="button" class="ann-tb-btn" data-cmd="bold"                title="Kalın"><strong>B</strong></button>
        <button type="button" class="ann-tb-btn" data-cmd="italic"              title="İtalik"><em>I</em></button>
        <button type="button" class="ann-tb-btn" data-cmd="underline"           title="Altı çizgili"><u>U</u></button>
        <button type="button" class="ann-tb-btn" data-cmd="insertUnorderedList" title="Madde listesi">&#8226;&#8801;</button>
        <button type="button" class="ann-tb-btn" data-cmd="insertOrderedList"   title="Numaralı liste">1.&#8801;</button>
        <button type="button" class="ann-tb-btn" id="ann-attach-btn"            title="Dosya ekle">${ICON_CLIP} Dosya ekle</button>
      </div>
      <div class="ann-body-editor" id="ann-body-editor" contenteditable="true" data-placeholder="Duyuru yaz..."></div>
      <div class="ann-existing-files" id="ann-existing-files"></div>
      <div class="ann-files-list"     id="ann-files-list"></div>
      <input type="file" id="ann-file-input" multiple hidden>
      <p class="modal-error" id="ann-editor-error"></p>
      <div class="ann-editor-footer">
        <button class="btn btn-secondary" id="ann-editor-cancel">İptal</button>
        <button class="btn btn-primary"   id="ann-editor-submit">Duyuru Yap</button>
      </div>
    </div>`;

  // ---- Editör olay dinleyicileri ----
  function setupEditorListeners() {
    document.querySelectorAll('.ann-tb-btn[data-cmd]').forEach(btn => {
      btn.addEventListener('mousedown', e => {
        e.preventDefault(); // odak kaybını önle
        document.execCommand(btn.dataset.cmd, false, null);
      });
    });

    const fileInput = document.getElementById('ann-file-input');
    document.getElementById('ann-attach-btn').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      _selectedFiles = Array.from(fileInput.files);
      renderFileChips();
    });

    document.getElementById('ann-editor-cancel').addEventListener('click', hideEditor);
    document.getElementById('ann-editor-submit').addEventListener('click', submitAnnouncement);
  }

  function showEditor(ann) {
    _editingId = ann ? ann.id : null;
    const editor     = document.getElementById('ann-editor');
    const titleInput = document.getElementById('ann-title-input');
    const bodyEditor = document.getElementById('ann-body-editor');
    const submitBtn  = document.getElementById('ann-editor-submit');

    titleInput.value     = ann ? (ann.title    || '') : '';
    bodyEditor.innerHTML = ann ? (ann.body_html || '') : '';
    submitBtn.textContent = ann ? 'Kaydet' : 'Duyuru Yap';

    _selectedFiles = [];
    document.getElementById('ann-file-input').value = '';
    renderExistingFiles(ann ? (ann.files || []) : []);
    renderFileChips();
    hideEditorError();

    editor.hidden = false;
    titleInput.focus();
    editor.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function hideEditor() {
    const editor = document.getElementById('ann-editor');
    if (editor) editor.hidden = true;
    _editingId = null;
    _selectedFiles = [];
  }

  // ---- Gönder ----
  async function submitAnnouncement() {
    const title   = (document.getElementById('ann-title-input').value || '').trim();
    const bodyRaw = document.getElementById('ann-body-editor').innerHTML || '';

    if (!title) { showEditorError('Lütfen başlık giriniz.'); return; }
    if (!bodyRaw.replace(/<br\s*\/?>/gi, '').trim()) {
      showEditorError('Lütfen duyuru içeriği giriniz.'); return;
    }
    hideEditorError();

    const fd = new FormData();
    fd.append('title', title);
    fd.append('body_html', bodyRaw);
    _selectedFiles.forEach(f => fd.append('files', f));

    try {
      const url = _editingId
        ? `/api/classes/${_classId}/announcements/${_editingId}`
        : `/api/classes/${_classId}/announcements`;
      await apiFetch(url, { method: _editingId ? 'PUT' : 'POST', body: fd });
      hideEditor();
      await loadAnnouncements();
    } catch (err) {
      showEditorError(err.message || 'Bir hata oluştu.');
    }
  }

  // ---- Sil ----
  async function handleDelete(annId) {
    if (!confirm('Bu duyuruyu silmek istediğinizden emin misiniz?')) return;
    try {
      await apiFetch(`/api/classes/${_classId}/announcements/${annId}`, { method: 'DELETE' });
      await loadAnnouncements();
    } catch (err) {
      alert(err.message || 'Duyuru silinemedi.');
    }
  }

  // ---- Duyuru akışı ----
  async function loadAnnouncements() {
    const feed = document.getElementById('ann-feed');
    if (!feed) return;
    try {
      const data = await apiFetch(`/api/classes/${_classId}/announcements`);
      _announcements = data.announcements;
      renderFeed(_announcements);
    } catch {
      feed.innerHTML = '<p class="announcements-empty">Duyurular yüklenemedi.</p>';
    }
  }

  function renderFeed(anns) {
    const feed = document.getElementById('ann-feed');
    if (!feed) return;
    if (!anns.length) {
      feed.innerHTML = '<p class="announcements-empty">Herhangi bir paylaşım yapılmamıştır</p>';
      return;
    }
    feed.innerHTML = anns.map(renderCard).join('');
  }

  function renderCard(ann) {
    const filesHtml = ann.files && ann.files.length
      ? `<div class="ann-files">${ann.files.map(f =>
          `<a class="ann-file-link" href="/api/files/${f.id}/download" target="_blank">${ICON_CLIP} ${escHtml(f.original_name)}</a>`
        ).join('')}</div>`
      : '';

    const menuHtml = _isOwner
      ? `<div class="ann-menu-wrap">
           <button class="ann-menu-toggle">⋮</button>
           <div class="ann-menu-dropdown">
             <button class="ann-menu-item" data-edit-id="${ann.id}">${ICON_EDIT} Düzenle</button>
             <button class="ann-menu-item ann-menu-item--danger" data-delete-id="${ann.id}">${ICON_TRASH} Duyuruyu sil</button>
           </div>
         </div>`
      : '';

    return `
      <div class="ann-card">
        <div class="ann-card-header">
          <div class="ann-meta">
            <span class="ann-author">${escHtml(ann.author_first_name)} ${escHtml(ann.author_last_name)}</span>
            <span class="ann-date">${formatAnnDate(ann.created_at)}</span>
          </div>
          ${menuHtml}
        </div>
        <hr class="ann-divider">
        <h3 class="ann-title">${escHtml(ann.title)}</h3>
        <div class="ann-body">${ann.body_html}</div>
        ${filesHtml}
      </div>`;
  }

  // ---- Event delegation akışta ----
  function setupFeedDelegation() {
    const feed = document.getElementById('ann-feed');
    if (!feed) return;

    feed.addEventListener('click', e => {
      const toggle    = e.target.closest('.ann-menu-toggle');
      const editBtn   = e.target.closest('[data-edit-id]');
      const deleteBtn = e.target.closest('[data-delete-id]');

      if (toggle) {
        e.stopPropagation();
        const dd = toggle.nextElementSibling;
        document.querySelectorAll('.ann-menu-dropdown.open').forEach(d => {
          if (d !== dd) d.classList.remove('open');
        });
        dd.classList.toggle('open');
        return;
      }
      if (editBtn) {
        const ann = _announcements.find(a => a.id === parseInt(editBtn.dataset.editId, 10));
        if (ann) showEditor(ann);
        return;
      }
      if (deleteBtn) {
        handleDelete(parseInt(deleteBtn.dataset.deleteId, 10));
      }
    });

    document.addEventListener('click', () => {
      document.querySelectorAll('.ann-menu-dropdown.open')
        .forEach(d => d.classList.remove('open'));
    });
  }

  // ---- Genel başlatma ----
  function initAnnouncements(classId, isOwner) {
    _classId = classId;
    _isOwner = isOwner;

    const container = document.getElementById('announcements-container');
    if (!container) return;

    container.innerHTML =
      (isOwner ? EDITOR_HTML : '') +
      '<div class="ann-feed" id="ann-feed"></div>';

    if (isOwner) {
      setupEditorListeners();
      document.getElementById('btn-duyuru-yap')
        ?.addEventListener('click', () => showEditor(null));
    }

    setupFeedDelegation();
    loadAnnouncements();
  }

  window.initAnnouncements = initAnnouncements;
})();
