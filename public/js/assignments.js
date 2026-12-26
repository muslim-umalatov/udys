(function () {
  // ---- Durum ----
  let _classId;
  let _isOwner;
  let _editingId       = null;
  let _assignments     = [];
  let _selectedFiles   = [];
  let _submitFiles     = [];

  // ---- Sabitler ----
  const MONTHS_TR = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran',
                     'Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];

  const ICON_EDIT  = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
  const ICON_TRASH = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>`;
  const ICON_CLIP  = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`;

  // ---- Yardımcılar ----
  function formatDueDate(str) {
    if (!str) return null;
    const d = new Date(str);
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    return `${d.getDate()} ${MONTHS_TR[d.getMonth()]}, ${h}:${m}`;
  }

  // ISO tarihini datetime-local girişi için yerel saate dönüştür
  function toDatetimeLocal(str) {
    if (!str) return '';
    const d = new Date(str);
    if (isNaN(d)) return '';
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  // ---- Editör dosya chip'leri ----
  function renderFileChips() {
    const list = document.getElementById('hw-files-list');
    if (!list) return;
    list.innerHTML = _selectedFiles.length
      ? _selectedFiles.map((f, i) =>
          `<span class="ann-file-chip">
             ${ICON_CLIP} ${escHtml(f.name)}
             <button type="button" class="ann-chip-remove" data-idx="${i}" title="Kaldır">×</button>
           </span>`).join('')
      : '';
    list.querySelectorAll('.ann-chip-remove[data-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        _selectedFiles.splice(parseInt(btn.dataset.idx, 10), 1);
        renderFileChips();
      });
    });
  }

  // ---- Editör HTML ----
  const EDITOR_HTML = `
    <div class="ann-editor" id="hw-editor" hidden>
      <input type="text" id="hw-title-input" class="ann-title-input" placeholder="Başlık">
      <div class="hw-due-row">
        <label class="hw-due-label" for="hw-due-input">TESLİM TARİHİ</label>
        <input type="datetime-local" id="hw-due-input" class="create-input hw-due-input">
      </div>
      <div class="ann-toolbar">
        <button type="button" class="ann-tb-btn" data-hw-cmd="bold"                title="Kalın"><strong>B</strong></button>
        <button type="button" class="ann-tb-btn" data-hw-cmd="italic"              title="İtalik"><em>I</em></button>
        <button type="button" class="ann-tb-btn" data-hw-cmd="underline"           title="Altı çizgili"><u>U</u></button>
        <button type="button" class="ann-tb-btn" data-hw-cmd="insertUnorderedList" title="Madde listesi">&#8226;&#8801;</button>
        <button type="button" class="ann-tb-btn" data-hw-cmd="insertOrderedList"   title="Numaralı liste">1.&#8801;</button>
        <button type="button" class="ann-tb-btn" id="hw-attach-btn"               title="Dosya ekle">${ICON_CLIP} Dosya ekle</button>
      </div>
      <div class="ann-body-editor" id="hw-body-editor" contenteditable="true" data-placeholder="Ödev açıklaması..."></div>
      <div class="ann-files-list" id="hw-files-list"></div>
      <input type="file" id="hw-file-input" multiple hidden>
      <p class="modal-error" id="hw-editor-error"></p>
      <div class="ann-editor-footer">
        <button class="btn btn-secondary" id="hw-editor-cancel">İptal</button>
        <button class="btn btn-primary"   id="hw-editor-submit">Ödev Ver</button>
      </div>
    </div>`;

  // ---- Editör olay dinleyicileri ----
  function setupEditorListeners() {
    document.querySelectorAll('.ann-tb-btn[data-hw-cmd]').forEach(btn => {
      btn.addEventListener('mousedown', e => {
        e.preventDefault();
        document.execCommand(btn.dataset.hwCmd, false, null);
      });
    });

    const fileInput = document.getElementById('hw-file-input');
    document.getElementById('hw-attach-btn').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      _selectedFiles = Array.from(fileInput.files);
      renderFileChips();
    });

    document.getElementById('hw-editor-cancel').addEventListener('click', hideEditor);
    document.getElementById('hw-editor-submit').addEventListener('click', submitAssignment);
  }

  function showEditor(assignment) {
    _editingId = assignment ? assignment.id : null;
    const editor     = document.getElementById('hw-editor');
    const titleInput = document.getElementById('hw-title-input');
    const bodyEditor = document.getElementById('hw-body-editor');
    const dueInput   = document.getElementById('hw-due-input');
    const submitBtn  = document.getElementById('hw-editor-submit');

    titleInput.value     = assignment ? (assignment.title    || '') : '';
    bodyEditor.innerHTML = assignment ? (assignment.body_html || '') : '';
    dueInput.value       = assignment ? toDatetimeLocal(assignment.due_date) : '';
    submitBtn.textContent = assignment ? 'Kaydet' : 'Ödev Ver';

    _selectedFiles = [];
    document.getElementById('hw-file-input').value = '';
    renderFileChips();
    hideEditorError();

    editor.hidden = false;
    titleInput.focus();
    editor.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function hideEditor() {
    const editor = document.getElementById('hw-editor');
    if (editor) editor.hidden = true;
    _editingId = null;
    _selectedFiles = [];
  }

  function showEditorError(msg) {
    const el = document.getElementById('hw-editor-error');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
  }

  function hideEditorError() {
    const el = document.getElementById('hw-editor-error');
    if (el) el.style.display = 'none';
  }

  // ---- Gönder ----
  async function submitAssignment() {
    const title   = (document.getElementById('hw-title-input').value || '').trim();
    const bodyRaw = document.getElementById('hw-body-editor').innerHTML || '';
    const dueDate = document.getElementById('hw-due-input').value || '';

    if (!title) { showEditorError('Lütfen başlık giriniz.'); return; }
    hideEditorError();

    const fd = new FormData();
    fd.append('title', title);
    fd.append('body_html', bodyRaw);
    if (dueDate) fd.append('due_date', dueDate);
    _selectedFiles.forEach(f => fd.append('files', f));

    try {
      const url = _editingId
        ? `/api/classes/${_classId}/assignments/${_editingId}`
        : `/api/classes/${_classId}/assignments`;
      await apiFetch(url, { method: _editingId ? 'PUT' : 'POST', body: fd });
      hideEditor();
      await loadAssignments();
    } catch (err) {
      showEditorError(err.message || 'Bir hata oluştu.');
    }
  }

  // ---- Sil ----
  async function handleDelete(assignmentId) {
    if (!confirm('Bu ödevi silmek istediğinizden emin misiniz? Tüm teslimler de silinecektir.')) return;
    try {
      await apiFetch(`/api/classes/${_classId}/assignments/${assignmentId}`, { method: 'DELETE' });
      await loadAssignments();
    } catch (err) {
      alert(err.message || 'Ödev silinemedi.');
    }
  }

  // ---- Liste yükleme ----
  async function loadAssignments() {
    const feed = document.getElementById('hw-feed');
    if (!feed) return;
    try {
      const data = await apiFetch(`/api/classes/${_classId}/assignments`);
      _assignments = data.assignments;
      renderFeed(_assignments);
    } catch {
      feed.innerHTML = '<p class="announcements-empty">Ödevler yüklenemedi.</p>';
    }
  }

  function renderFeed(assignments) {
    const feed = document.getElementById('hw-feed');
    if (!feed) return;
    if (!assignments.length) {
      feed.innerHTML = '<p class="announcements-empty">Henüz bir ödev yok</p>';
      return;
    }
    feed.innerHTML = assignments.map(renderCard).join('');
  }

  function renderCard(a) {
    const dueFmt  = formatDueDate(a.due_date);
    const dueHtml = dueFmt
      ? `<span class="hw-card-due">Teslim: ${escHtml(dueFmt)}</span>`
      : '';
    const filesHtml = a.files && a.files.length
      ? `<span class="hw-card-meta">${ICON_CLIP} ${a.files.length} dosya</span>`
      : '';
    const menuHtml = _isOwner
      ? `<div class="ann-menu-wrap">
           <button class="ann-menu-toggle">⋮</button>
           <div class="ann-menu-dropdown">
             <button class="ann-menu-item" data-hw-edit-id="${a.id}">${ICON_EDIT} Düzenle</button>
             <button class="ann-menu-item ann-menu-item--danger" data-hw-del-id="${a.id}">${ICON_TRASH} Ödev Sil</button>
           </div>
         </div>`
      : '';

    return `
      <div class="hw-card" data-hw-open-id="${a.id}">
        <div class="hw-card-header">
          <div class="hw-card-info">
            <span class="hw-card-title">${escHtml(a.title)}</span>
            ${dueHtml}
            ${filesHtml}
          </div>
          ${menuHtml}
        </div>
      </div>`;
  }

  // ---- Detay modali ----
  const DETAIL_MODAL_HTML = `
    <div class="modal-overlay" id="hw-detail-modal">
      <div class="modal hw-detail-modal-content">
        <div class="modal-header">
          <span class="modal-title" id="hw-detail-title"></span>
          <button class="modal-close" id="hw-detail-close">×</button>
        </div>
        <div id="hw-detail-inner"><p class="hw-loading">Yükleniyor…</p></div>
      </div>
    </div>`;

  function openDetail(assignmentId) {
    document.getElementById('hw-detail-modal').classList.add('open');
    document.getElementById('hw-detail-title').textContent = '';
    document.getElementById('hw-detail-inner').innerHTML = '<p class="hw-loading">Yükleniyor…</p>';
    loadDetail(assignmentId);
  }

  function closeDetail() {
    document.getElementById('hw-detail-modal')?.classList.remove('open');
    _submitFiles = [];
  }

  async function loadDetail(assignmentId) {
    try {
      const data = await apiFetch(`/api/assignments/${assignmentId}`);
      renderDetail(data);
    } catch (err) {
      document.getElementById('hw-detail-inner').innerHTML =
        `<p style="color:var(--color-red);padding:1.6rem 0">${escHtml(err.message || 'Ödev yüklenemedi.')}</p>`;
    }
  }

  function renderDetail({ assignment, submission, submissions }) {
    document.getElementById('hw-detail-title').textContent = assignment.title;

    const dueFmt  = formatDueDate(assignment.due_date);
    const dueHtml = dueFmt
      ? `<div class="hw-detail-due">${ICON_CLIP}&nbsp;Teslim tarihi: <strong>${escHtml(dueFmt)}</strong></div>`
      : '';

    const bodyHtml = assignment.body_html
      ? `<div class="hw-detail-body">${assignment.body_html}</div>`
      : '';

    const filesHtml = assignment.files && assignment.files.length
      ? `<div class="hw-detail-section">
           <div class="hw-detail-section-title">Ödev Dosyaları</div>
           <div class="ann-files">
             ${assignment.files.map(f =>
               `<a class="ann-file-link" href="/api/assignments/files/${f.id}/download" target="_blank">${ICON_CLIP} ${escHtml(f.original_name)}</a>`
             ).join('')}
           </div>
         </div>`
      : '';

    const submissionsHtml   = (_isOwner && submissions !== null)
      ? buildSubmissionsList(submissions) : '';
    const submissionSecHtml = !_isOwner
      ? buildSubmissionSection(submission, assignment.id) : '';

    document.getElementById('hw-detail-inner').innerHTML =
      dueHtml + bodyHtml + filesHtml + submissionsHtml + submissionSecHtml;

    if (!_isOwner) setupStudentListeners(assignment.id);
  }

  function buildSubmissionSection(submission, assignmentId) {
    if (!submission) {
      return `
        <div class="hw-detail-section hw-submission-section">
          <div class="hw-detail-section-title">Teslim</div>
          <button type="button" class="hw-attach-files-btn" id="hw-attach-files-btn">${ICON_CLIP} Dosya seç</button>
          <input type="file" id="hw-submit-file-input" multiple style="display:none">
          <div class="ann-files-list" id="hw-submit-chips"></div>
          <button class="btn btn-primary hw-action-btn" id="hw-do-submit-btn">Teslim Et</button>
        </div>`;
    }

    const submittedFmt     = formatDueDate(submission.submitted_at);
    const submittedFilesHtml = submission.files && submission.files.length
      ? `<div class="ann-files">
           ${submission.files.map(f =>
             `<a class="ann-file-link" href="/api/submissions/files/${f.id}/download" target="_blank">${ICON_CLIP} ${escHtml(f.original_name)}</a>`
           ).join('')}
         </div>`
      : '<p class="hw-no-files">Dosya eklenmedi</p>';

    return `
      <div class="hw-detail-section hw-submission-section">
        <div class="hw-detail-section-title">Tesliminiz</div>
        <p class="hw-submitted-at">${ICON_CLIP}&nbsp;Teslim edildi: <strong>${escHtml(submittedFmt || '—')}</strong></p>
        ${submittedFilesHtml}
        <button class="btn btn-secondary hw-action-btn" id="hw-cancel-submit-btn">Teslimi İptal Et</button>
      </div>`;
  }

  function buildSubmissionsList(submissions) {
    const titleHtml = `<div class="hw-detail-section-title">Teslimler (${submissions.length})</div>`;
    if (!submissions.length) {
      return `<div class="hw-detail-section">${titleHtml}<p class="hw-no-files">Henüz teslim yok</p></div>`;
    }
    const items = submissions.map(s => {
      const filesHtml = s.files && s.files.length
        ? s.files.map(f =>
            `<a class="ann-file-link" href="/api/submissions/files/${f.id}/download" target="_blank">${ICON_CLIP} ${escHtml(f.original_name)}</a>`
          ).join('')
        : `<span class="hw-no-files">Dosya yok</span>`;
      return `
        <div class="hw-submission-item">
          <span class="hw-submission-student">${escHtml(s.first_name)} ${escHtml(s.last_name)}</span>
          <div class="ann-files" style="margin-top:0.4rem">${filesHtml}</div>
        </div>`;
    }).join('');
    return `<div class="hw-detail-section">${titleHtml}${items}</div>`;
  }

  // ---- Öğrenci teslim dinleyicileri ----
  function setupStudentListeners(assignmentId) {
    _submitFiles = [];
    const fileInput = document.getElementById('hw-submit-file-input');
    const chips     = document.getElementById('hw-submit-chips');

    document.getElementById('hw-attach-files-btn')?.addEventListener('click', () => fileInput?.click());

    fileInput?.addEventListener('change', () => {
      _submitFiles = Array.from(fileInput.files);
      if (chips) {
        chips.innerHTML = _submitFiles.map(f =>
          `<span class="ann-file-chip">${ICON_CLIP} ${escHtml(f.name)}</span>`
        ).join('');
      }
    });

    document.getElementById('hw-do-submit-btn')?.addEventListener('click', async () => {
      const fd = new FormData();
      _submitFiles.forEach(f => fd.append('files', f));
      try {
        await apiFetch(`/api/assignments/${assignmentId}/submission`, { method: 'POST', body: fd });
        closeDetail();
        await loadAssignments();
      } catch (err) {
        alert(err.message || 'Teslim edilemedi.');
      }
    });

    document.getElementById('hw-cancel-submit-btn')?.addEventListener('click', async () => {
      if (!confirm('Tesliminizi iptal etmek istediğinizden emin misiniz?')) return;
      try {
        await apiFetch(`/api/assignments/${assignmentId}/submission`, { method: 'DELETE' });
        closeDetail();
        await loadAssignments();
      } catch (err) {
        alert(err.message || 'Teslim iptal edilemedi.');
      }
    });
  }

  // ---- Feed event delegation ----
  function setupFeedDelegation() {
    const feed = document.getElementById('hw-feed');
    if (!feed) return;

    feed.addEventListener('click', e => {
      const toggle  = e.target.closest('.ann-menu-toggle');
      const editBtn = e.target.closest('[data-hw-edit-id]');
      const delBtn  = e.target.closest('[data-hw-del-id]');
      const card    = e.target.closest('[data-hw-open-id]');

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
        e.stopPropagation();
        const a = _assignments.find(x => x.id === parseInt(editBtn.dataset.hwEditId, 10));
        if (a) showEditor(a);
        return;
      }
      if (delBtn) {
        e.stopPropagation();
        handleDelete(parseInt(delBtn.dataset.hwDelId, 10));
        return;
      }
      if (card && !e.target.closest('.ann-menu-wrap')) {
        openDetail(parseInt(card.dataset.hwOpenId, 10));
      }
    });

    document.addEventListener('click', () => {
      document.querySelectorAll('.ann-menu-dropdown.open')
        .forEach(d => d.classList.remove('open'));
    });
  }

  // ---- Genel başlatma ----
  function initAssignments(classId, isOwner) {
    _classId = classId;
    _isOwner = isOwner;

    if (!document.getElementById('hw-detail-modal')) {
      document.body.insertAdjacentHTML('beforeend', DETAIL_MODAL_HTML);
      document.getElementById('hw-detail-close').addEventListener('click', closeDetail);
      document.getElementById('hw-detail-modal').addEventListener('click', e => {
        if (e.target === document.getElementById('hw-detail-modal')) closeDetail();
      });
    }

    const container = document.getElementById('assignments-container');
    if (!container) return;

    container.innerHTML = (isOwner ? EDITOR_HTML : '') + '<div class="ann-feed" id="hw-feed"></div>';

    if (isOwner) {
      setupEditorListeners();
      document.getElementById('btn-odev-ver')?.addEventListener('click', () => showEditor(null));
    }

    setupFeedDelegation();
    loadAssignments();
  }

  window.initAssignments = initAssignments;
})();
