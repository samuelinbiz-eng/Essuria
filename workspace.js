(function () {
  const utils = window.EssuriaFiles;
  const dialog = document.querySelector('#workspaceDialog');
  if (!utils || !dialog) return;

  const fileList = document.querySelector('#workspaceFileList');
  const emptyState = document.querySelector('#workspaceEmpty');
  const editor = document.querySelector('#workspaceEditor');
  const pathInput = document.querySelector('#workspaceFilePath');
  const contentInput = document.querySelector('#workspaceFileContent');
  const saveButton = document.querySelector('#workspaceSaveFile');
  const downloadButton = document.querySelector('#workspaceDownloadFile');
  const newFileButton = document.querySelector('#workspaceNewFile');
  const closeButton = document.querySelector('#workspaceClose');
  const status = document.querySelector('#workspaceStatus');
  const storageKey = 'essuria.workspace';
  const maxContextContent = 50000;
  let selectedPath = null;
  let files = loadFiles();

  function loadFiles() {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (!Array.isArray(stored)) return [];
      return stored.slice(0, 50).map((file) => {
        const path = utils.normalizeFilePath(file?.path || file?.name);
        if (!path || typeof file.content !== 'string' || file.content.length > 100000) return null;
        return { path, name: path.split('/').pop(), content: file.content, type: utils.inferType(path) };
      }).filter(Boolean);
    } catch {
      return [];
    }
  }

  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(files));
    } catch {}
  }

  function setStatus(message = '', isError = false) {
    status.textContent = message;
    status.classList.toggle('is-error', isError);
  }

  function renderList() {
    fileList.replaceChildren();
    emptyState.hidden = files.length > 0;
    files.forEach((file) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `workspace-file-item${selectedPath === file.path ? ' is-selected' : ''}`;
      button.textContent = file.path;
      button.addEventListener('click', () => selectFile(file.path));
      fileList.append(button);
    });
  }

  function selectFile(path) {
    const file = files.find((item) => item.path === path);
    if (!file) return;
    selectedPath = path;
    editor.hidden = false;
    pathInput.value = file.path;
    pathInput.readOnly = true;
    contentInput.value = file.content;
    downloadButton.disabled = false;
    renderList();
    setStatus();
  }

  function openWorkspace(path) {
    if (path) selectFile(path);
    else if (!selectedPath && files[0]) selectFile(files[0].path);
    else renderList();
    if (typeof dialog.showModal === 'function' && !dialog.open) dialog.showModal();
    else dialog.setAttribute('open', '');
  }

  function closeWorkspace() {
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }

  function startNewFile() {
    selectedPath = null;
    editor.hidden = false;
    pathInput.value = '';
    pathInput.readOnly = false;
    contentInput.value = '';
    downloadButton.disabled = true;
    renderList();
    setStatus();
    pathInput.focus();
  }

  function saveFile() {
    const path = utils.normalizeFilePath(pathInput.value);
    if (!path) {
      setStatus('Choisis un chemin de fichier relatif valide.', true);
      return;
    }
    if (contentInput.value.length > 100000) {
      setStatus('Le contenu ne doit pas dépasser 100 000 caractères.', true);
      return;
    }
    const index = files.findIndex((file) => file.path === path);
    if (!selectedPath && index >= 0) {
      setStatus('Ce fichier existe déjà. Sélectionne-le pour le modifier.', true);
      return;
    }
    const file = { path, name: path.split('/').pop(), content: contentInput.value, type: utils.inferType(path) };
    if (index >= 0) files[index] = file;
    else files.push(file);
    selectedPath = path;
    persist();
    selectFile(path);
    setStatus('Fichier enregistré localement.');
  }

  function downloadWorkspaceFile(path, fallbackContent) {
    const file = files.find((item) => item.path === path);
    const content = file ? file.content : fallbackContent;
    if (typeof content !== 'string' || typeof URL.createObjectURL !== 'function') return false;
    const blob = new Blob([content], { type: file?.type || utils.inferType(path) });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = path.split('/').pop();
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return true;
  }

  function downloadFile() {
    downloadWorkspaceFile(selectedPath);
  }

  function addAttachments(items) {
    if (!Array.isArray(items)) return;
    let changed = false;
    items.forEach((item) => {
      if (!item || typeof item.name !== 'string' || typeof item.content !== 'string'
        || item.content.length > maxContextContent || String(item.type || '').startsWith('image/') || item.dataUrl) return;
      const path = utils.normalizeFilePath(item.name);
      if (!path) return;
      const index = files.findIndex((file) => file.path === path);
      const file = { path, name: path.split('/').pop(), content: item.content, type: item.type || utils.inferType(path) };
      if (index >= 0) files[index] = file;
      else files.push(file);
      changed = true;
    });
    if (changed) {
      persist();
      renderList();
    }
  }

  function getRequestAttachments(currentAttachments, includeWorkspace = false) {
    const current = (Array.isArray(currentAttachments) ? currentAttachments : []).slice(0, 5).map(({ dataUrl, ...item }) => item);
    const localCount = Math.max(0, 5 - current.length);
    const local = includeWorkspace && localCount > 0 ? files.slice(-localCount).map((file) => ({
      name: file.path,
      type: file.type || utils.inferType(file.path),
      content: file.content,
    })).filter((file) => utils.isTextWorkspaceFile(file) && file.content.length <= maxContextContent) : [];
    const byName = new Map();
    local.forEach((file) => byName.set(file.name, file));
    current.forEach((file) => byName.set(file.name, file));
    return Array.from(byName.values()).slice(0, 5);
  }

  function applyOperations(operations, currentAttachments) {
    addAttachments(currentAttachments);
    const result = utils.applyFileOperations(files, operations);
    files = result.files;
    if (selectedPath && !files.some((file) => file.path === selectedPath)) {
      selectedPath = null;
      editor.hidden = true;
    }
    persist();
    renderList();
    if (result.errors.length) setStatus(result.errors.join(' '), true);
    return { errors: result.errors };
  }

  function createOperationPreview(operations, errors = []) {
    const container = document.createElement('div');
    container.className = 'workspace-operation-preview';
    const labels = { create: 'Fichier créé', update: 'Fichier modifié', transform: 'Fichier remplacé', delete: 'Fichier supprimé' };
    operations.forEach((operation) => {
      const row = document.createElement('div');
      row.className = 'workspace-operation-row';
      const operationErrors = errors.filter((error) => error.includes(operation.path));
      const label = document.createElement('span');
      label.textContent = `${operationErrors.length ? 'Opération impossible' : labels[operation.action] || operation.action} · ${operation.path}`;
      const actions = document.createElement('div');
      actions.className = 'workspace-operation-actions';
      const hasFile = files.some((file) => file.path === operation.path);
      const canDownload = operation.action !== 'delete' && operationErrors.length === 0
        && utils.isTextWorkspaceFile(operation) && (hasFile || typeof operation.content === 'string');
      if (operation.action !== 'delete') {
        const download = document.createElement('button');
        download.type = 'button';
        download.textContent = 'Télécharger';
        download.disabled = !canDownload;
        download.title = canDownload ? `Télécharger ${operation.path}` : 'Téléchargement indisponible pour ce fichier.';
        download.addEventListener('click', () => downloadWorkspaceFile(operation.path, operation.content));
        actions.append(download);
      }
      const open = document.createElement('button');
      open.type = 'button';
      open.textContent = 'Ouvrir';
      open.addEventListener('click', () => openWorkspace(operation.path));
      actions.append(open);
      row.append(label, actions);
      container.append(row);
    });
    errors.forEach((error) => {
      const row = document.createElement('p');
      row.className = 'workspace-operation-error';
      row.textContent = error;
      container.append(row);
    });
    return container;
  }

  document.querySelectorAll('[data-workspace-open]').forEach((button) => {
    button.addEventListener('click', () => openWorkspace());
  });
  closeButton.addEventListener('click', closeWorkspace);
  newFileButton.addEventListener('click', startNewFile);
  saveButton.addEventListener('click', saveFile);
  downloadButton.addEventListener('click', downloadFile);
  renderList();

  window.EssuriaWorkspace = { addAttachments, applyOperations, createOperationPreview, getRequestAttachments, open: openWorkspace };
})();
