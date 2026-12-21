(function () {
  const utils = window.EssuriaFiles;
  const dialog = document.querySelector('#workspaceDialog');
  if (!utils || !dialog) return;

  const previewPath = document.querySelector('#workspacePreviewPath');
  const filePreview = document.querySelector('#workspaceFilePreview');
  const closeButton = document.querySelector('#workspaceClose');
  const storageKey = 'essuria.workspace';
  const maxContextContent = 50000;
  let currentPath = null;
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

  function renderPreview(path) {
    const file = files.find((item) => item.path === path);
    previewPath.textContent = file ? file.path : 'Aucun fichier à visualiser';
    filePreview.textContent = file ? file.content : 'Ouvre un fichier depuis une carte du chat.';
  }

  function openWorkspace(path) {
    currentPath = path || null;
    renderPreview(currentPath);
    if (typeof dialog.showModal === 'function' && !dialog.open) dialog.showModal();
    else dialog.setAttribute('open', '');
  }

  function closeWorkspace() {
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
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
      if (currentPath) renderPreview(currentPath);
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
    persist();
    if (currentPath) renderPreview(currentPath);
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

  closeButton.addEventListener('click', closeWorkspace);
  renderPreview(null);

  window.EssuriaWorkspace = { addAttachments, applyOperations, createOperationPreview, getRequestAttachments, open: openWorkspace };
})();
