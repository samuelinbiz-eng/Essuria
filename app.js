const menuButton = document.querySelector('#menuButton');
const closeMenuButton = document.querySelector('#closeMenuButton');
const sideMenu = document.querySelector('#sideMenu');
const scrim = document.querySelector('#scrim');
const conversationSearch = document.querySelector('#conversationSearch');
const newChatButton = document.querySelector('#newChatButton');
const desktopNewChatButton = document.querySelector('#desktopNewChatButton');
const desktopChatTab = document.querySelector('#desktopChatTab');
const desktopSampleTab = document.querySelector('#desktopSampleTab');
const sidebarSearch = document.querySelector('#sidebarSearch');
const desktopConversationList = document.querySelector('#desktopConversationList');
const mobileConversationList = document.querySelector('#mobileConversationList');
const desktopConversationEmpty = document.querySelector('#desktopConversationEmpty');
const mobileConversationEmpty = document.querySelector('#mobileConversationEmpty');
const homeScreen = document.querySelector('#homeScreen');
const greeting = document.querySelector('#greeting');
const chatScreen = document.querySelector('#chatScreen');
const chatMessages = document.querySelector('#chatMessages');
const chatForm = document.querySelector('#chatForm');
const messageInput = document.querySelector('#messageInput');
const sendButton = document.querySelector('#sendButton');
const addButton = document.querySelector('#addButton');
const microphoneButton = document.querySelector('#microphoneButton');
const fileInput = document.querySelector('#fileInput');
const attachmentList = document.querySelector('#attachmentList');
const modelPicker = document.querySelector('#modelPicker');
const modelButton = document.querySelector('#modelButton');
const modelMenu = document.querySelector('#modelMenu');
const selectedModel = document.querySelector('#selectedModel');
const selectedModelLogo = document.querySelector('#selectedModelLogo');
const modelOptions = document.querySelectorAll('.model-option');
const windowCredits = document.querySelector('#windowCredits');
const weekCredits = document.querySelector('#weekCredits');
const sidebarWeekCredits = document.querySelector('#sidebarWeekCredits');
const mobileSidebarWeekCredits = document.querySelector('#mobileSidebarWeekCredits');
const WEEKLY_CREDIT_LIMIT = 100000;
let conversationVersion = 0;
let isResponding = false;
let selectedModelId = 'claude-haiku-5-5';
let attachments = [];
let recognition = null;

function setMenu(open) {
  sideMenu.classList.toggle('is-open', open);
  scrim.classList.toggle('is-visible', open);
  sideMenu.setAttribute('aria-hidden', String(!open));
  menuButton.setAttribute('aria-expanded', String(open));
}

function setModelMenu(open) {
  modelMenu.hidden = !open;
  modelButton.setAttribute('aria-expanded', String(open));
}

function setView(view) {
  const isHome = view === 'home';
  homeScreen.classList.toggle('is-active', isHome);
  chatScreen.classList.toggle('is-active', !isHome);
  homeScreen.setAttribute('aria-hidden', String(!isHome));
  chatScreen.setAttribute('aria-hidden', String(isHome));
  if (isHome) updateGreeting(true);
  scrollToBottom();
}

function scrollToBottom() {
  requestAnimationFrame(() => {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  });
}

function setDesktopTab(activeTab) {
  [desktopChatTab, desktopSampleTab].forEach((tab) => {
    const isActive = tab === activeTab;
    tab.classList.toggle('is-active', isActive);
    tab.setAttribute('aria-selected', String(isActive));
  });
}

function closeMessageActions() {
  document.querySelectorAll('.message.is-active').forEach((message) => message.classList.remove('is-active'));
}

function toggleMessageActions(message) {
  const shouldOpen = !message.classList.contains('is-active');
  closeMessageActions();
  if (shouldOpen) message.classList.add('is-active');
}

const greetingPhrases = {
  night: [
    'Discussion nocturne ? Dis-moi tout.',
    'Une idée qui te trotte dans la tête ? Je t’écoute.',
    'On fait le point sur tes pensées ? Je suis là.',
    'Envie de discuter de tes projets ? Raconte-moi.',
    'Une question qui te tourmente ? On en parle.',
    'Tu as besoin de souffler un peu ? Je t’écoute.',
    'Qu’est-ce qui te trotte dans la tête ? Dis-moi.',
    'On parle de tes idées de la nuit ? Je suis là.',
    'Une pensée à partager avant de dormir ? Je t’écoute.',
    'Envie d’échanger sans filtre ? Raconte-moi.',
    'Tu as une question en tête ? Je suis là.',
    'On fait une pause pour discuter ? Dis-moi tout.',
  ],
  morning: [
    'Un nouveau jour, une nouvelle idée ? Dis-moi.',
    'Qu’est-ce qui te trotte dans la tête ce matin ? Je t’écoute.',
    'On commence la journée par une conversation ? Raconte-moi.',
    'Une idée à explorer aujourd’hui ? Je suis là.',
    'Tu as un projet en tête ? Dis-m’en plus.',
    'On fait le point sur tes envies ? Je t’écoute.',
    'Une question à poser avant de se lancer ? Je suis là.',
    'Quoi de neuf dans ta tête ce matin ? Raconte.',
    'Envie de partager une idée ? Je t’écoute.',
    'On transforme une idée en conversation ? Dis-moi.',
    'Tu as besoin d’une étincelle ? Je suis là.',
    'Parle-moi de ce qui t’anime aujourd’hui.',
  ],
  afternoon: [
    'Pause pour échanger ? Dis-moi tout.',
    'On fait le point sur tes idées ? Je t’écoute.',
    'Une question en tête cet après-midi ? Je suis là.',
    'Envie de partager une idée ? Raconte-moi.',
    'On prend cinq minutes pour discuter ? Je t’écoute.',
    'Qu’est-ce qui te trotte dans la tête ? Dis-m’en plus.',
    'Tu veux avancer sur un projet ? Je suis là.',
    'Une idée à creuser ensemble ? Raconte.',
    'On en parle un peu ? Je t’écoute.',
    'Tu as besoin d’un nouvel angle ? Je suis là.',
    'Quoi de neuf dans tes projets ? Dis-moi.',
    'On échange sur ce qui te trotte dans la tête ?',
  ],
  evening: [
    'On discute de ta journée ? Je t’écoute.',
    'Qu’est-ce qui t’a marqué aujourd’hui ? Raconte.',
    'Envie de faire le point sur tes idées ? Je suis là.',
    'Une pensée à partager avant de dormir ? Dis-moi.',
    'On termine la journée en discutant ? Je t’écoute.',
    'Tu as une question qui te trotte dans la tête ? Je suis là.',
    'Parle-moi de ce qui t’anime ce soir.',
    'On fait un petit bilan de la journée ? Raconte.',
    'Envie d’échanger sans filtre ? Je t’écoute.',
    'Qu’est-ce qui te trotte dans la tête ce soir ? Dis-moi.',
    'Tu veux partager une idée de la journée ? Je suis là.',
    'On en parle avant de continuer ? Je t’écoute.',
  ],
};
let greetingPeriod = '';
let greetingPhrase = '';

function getGreetingPeriod(hour) {
  if (hour < 6) return 'night';
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

function updateGreeting(forceNew = false) {
  const period = getGreetingPeriod(new Date().getHours());
  if (forceNew || period !== greetingPeriod) {
    const phrases = greetingPhrases[period];
    const nextPhrase = phrases[Math.floor(Math.random() * phrases.length)];
    greetingPhrase = nextPhrase === greetingPhrase
      ? phrases[(phrases.indexOf(nextPhrase) + 1) % phrases.length]
      : nextPhrase;
    greetingPeriod = period;
  }
  greeting.textContent = greetingPhrase;
}

updateGreeting(true);
setInterval(() => updateGreeting(), 60000);

const CONVERSATIONS_STORAGE_KEY = 'essuria.conversations.v1';
let activeConversationId = null;
let conversationFilter = 'all';
const conversationFilterOptions = ['all', 'active', 'archived'];
const conversationFilterLabels = { all: 'Toutes', active: 'Actives', archived: 'Archivées' };
const conversationFilterIcons = { all: 'filter', active: 'message', archived: 'archive' };
let conversations = loadConversations();

function createId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function createConversation(title = 'Nouvelle conversation') {
  const now = new Date().toISOString();
  return {
    id: createId(),
    title,
    archived: false,
    sample: false,
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

function createSampleConversation() {
  const conversation = createConversation('Exemple de conversation');
  conversation.sample = true;
  conversation.messages = [
    { role: 'user', content: 'Je lance une application de productivité. Peux-tu me proposer une campagne marketing ?', attachments: [] },
    { role: 'assistant', content: 'Voici une première piste : cibler les travailleurs à distance, mettre en avant un gain de temps concret et partager des conseils courts sur LinkedIn et Instagram.', model: 'claude-haiku-5-5' },
    { role: 'user', content: 'Quels canaux privilégier ?', attachments: [] },
    { role: 'assistant', content: 'Commencez par LinkedIn pour une audience professionnelle, Instagram pour des conseils rapides et YouTube Shorts pour des tutoriels.', model: 'claude-haiku-5-5' },
  ];
  return conversation;
}

function loadConversations() {
  try {
    const stored = localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
    if (stored !== null) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return parsed.filter((conversation) => conversation && typeof conversation.id === 'string' && Array.isArray(conversation.messages));
      }
    }
  } catch {}
  return [createSampleConversation()];
}

function saveConversations() {
  try {
    localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(conversations));
  } catch {}
}

function getConversation(id) {
  return conversations.find((conversation) => conversation.id === id);
}

function touchConversation(conversation) {
  conversation.updatedAt = new Date().toISOString();
}

function createConversationOpenButton(conversation, mobile) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `${mobile ? 'menu-item' : 'history-item'} conversation-open${activeConversationId === conversation.id ? ' is-current' : ''}`;
  button.dataset.conversation = conversation.id;
  const icon = document.createElement('span');
  icon.className = 'conversation-open-icon';
  icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/></svg>';
  const title = document.createElement('span');
  title.className = 'conversation-title';
  title.textContent = conversation.title;
  button.append(icon, title);
  button.addEventListener('click', () => openConversation(conversation.id));
  return button;
}

function startConversationRename(item, conversation) {
  if (item.querySelector('.conversation-rename')) return;
  closeConversationMenus();
  const row = item.querySelector('.conversation-row');
  const input = document.createElement('input');
  input.className = 'conversation-rename';
  input.value = conversation.title;
  input.setAttribute('aria-label', 'Nom de la conversation');
  const saveButton = createIconButton('Enregistrer le nom', 'save', () => {
    const value = input.value.trim();
    if (!value) return;
    conversation.title = value;
    touchConversation(conversation);
    saveConversations();
    renderConversationLists();
  }, 'conversation-rename-action');
  const cancelButton = createIconButton('Annuler le renommage', 'close', () => renderConversationLists(), 'conversation-rename-action');
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      saveButton.click();
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      cancelButton.click();
    }
  });
  row.replaceChildren(input, saveButton, cancelButton);
  input.focus();
}

function exportConversation(conversation) {
  const data = {
    title: conversation.title,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
    messages: conversation.messages,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${conversation.title.replace(/[^a-z0-9_-]/gi, '-') || 'conversation'}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function deleteConversation(id) {
  conversations = conversations.filter((conversation) => conversation.id !== id);
  if (activeConversationId === id) resetConversation();
  saveConversations();
  renderConversationLists();
}

function toggleConversationArchive(id) {
  const conversation = getConversation(id);
  if (!conversation) return;
  conversation.archived = !conversation.archived;
  touchConversation(conversation);
  saveConversations();
  renderConversationLists();
}

function closeConversationMenus() {
  document.querySelectorAll('.conversation-item').forEach((item) => {
    const menu = item.querySelector('.conversation-menu');
    const trigger = item.querySelector('.conversation-menu-trigger');
    if (menu) menu.hidden = true;
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
  });
}

function toggleConversationMenu(item) {
  const menu = item.querySelector('.conversation-menu');
  const trigger = item.querySelector('.conversation-menu-trigger');
  if (!menu || !trigger) return;
  const shouldOpen = menu.hidden;
  closeConversationMenus();
  menu.hidden = !shouldOpen;
  trigger.setAttribute('aria-expanded', String(shouldOpen));
}

function createConversationMenuButton(label, icon, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'conversation-menu-item';
  button.setAttribute('role', 'menuitem');
  button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[icon]}</svg>`;
  const text = document.createElement('span');
  text.textContent = label;
  button.append(text);
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    closeConversationMenus();
    onClick();
  });
  return button;
}

function createConversationItem(conversation, mobile) {
  const item = document.createElement('div');
  item.className = 'conversation-item';
  const row = document.createElement('div');
  row.className = 'conversation-row';
  const openButton = createConversationOpenButton(conversation, mobile);
  const trigger = createIconButton('Actions de la conversation', 'more', () => toggleConversationMenu(item), 'conversation-menu-trigger');
  trigger.setAttribute('aria-haspopup', 'menu');
  trigger.setAttribute('aria-expanded', 'false');
  row.append(openButton, trigger);
  const menu = document.createElement('div');
  menu.className = 'conversation-menu';
  menu.setAttribute('role', 'menu');
  menu.hidden = true;
  menu.append(
    createConversationMenuButton('Renommer', 'edit', () => startConversationRename(item, conversation)),
    createConversationMenuButton('Exporter', 'export', () => exportConversation(conversation)),
    createConversationMenuButton(conversation.archived ? 'Désarchiver' : 'Archiver', 'archive', () => toggleConversationArchive(conversation.id)),
    createConversationMenuButton('Supprimer', 'delete', () => deleteConversation(conversation.id)),
  );
  item.append(row, menu);
  return item;
}

function renderConversationList(container, empty, query) {
  const normalizedQuery = query.trim().toLowerCase();
  const visibleConversations = conversations.filter((conversation) => {
    const matchesFilter = conversationFilter === 'all'
      || (conversationFilter === 'archived' ? conversation.archived : !conversation.archived);
    const matchesQuery = !normalizedQuery
      || conversation.title.toLowerCase().includes(normalizedQuery)
      || conversation.messages.some((message) => message.content.toLowerCase().includes(normalizedQuery));
    return matchesFilter && matchesQuery;
  });
  container.replaceChildren(...visibleConversations.map((conversation) => createConversationItem(conversation, container === mobileConversationList)));
  empty.hidden = visibleConversations.length > 0;
  empty.textContent = visibleConversations.length > 0
    ? ''
    : normalizedQuery || conversationFilter !== 'all' ? 'Aucune conversation.' : 'Vos conversations apparaîtront ici.';
}

function renderConversationLists() {
  renderConversationList(desktopConversationList, desktopConversationEmpty, sidebarSearch.value);
  renderConversationList(mobileConversationList, mobileConversationEmpty, conversationSearch.value);
}

function openConversation(id) {
  const conversation = getConversation(id);
  if (!conversation) return;
  activeConversationId = id;
  conversationVersion += 1;
  isResponding = false;
  chatMessages.replaceChildren();
  attachments = [];
  renderAttachments();
  messageInput.value = '';
  resizeInput();
  conversation.messages.forEach((message, index) => {
    if (message.role === 'user') {
      appendUserMessage(message.content, message.attachments || [], message.content, id, index);
    } else {
      const previousUser = conversation.messages.slice(0, index).reverse().find((item) => item.role === 'user');
      appendAssistantText(message.content, previousUser?.content || '', previousUser?.attachments || [], message.model || selectedModelId, id, index);
    }
  });
  setMenu(false);
  setView('chat');
  setDesktopTab(conversation.sample ? desktopSampleTab : desktopChatTab);
  renderConversationLists();
  scrollToBottom();
}

function loadSampleConversation() {
  let sample = conversations.find((conversation) => conversation.sample);
  if (!sample) {
    sample = createSampleConversation();
    conversations.push(sample);
    saveConversations();
  }
  openConversation(sample.id);
}

function setConversationFilter(value) {
  conversationFilter = value;
  const currentIndex = conversationFilterOptions.indexOf(value);
  const nextValue = conversationFilterOptions[(currentIndex + 1) % conversationFilterOptions.length];
  document.querySelectorAll('.conversation-filter').forEach((button) => {
    const label = conversationFilterLabels[value];
    const nextLabel = conversationFilterLabels[nextValue];
    button.dataset.filter = value;
    button.setAttribute('aria-label', `Filtrer les conversations : ${label}. Cliquer pour ${nextLabel}.`);
    button.title = `Filtre : ${label}`;
    button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[conversationFilterIcons[value]]}</svg>`;
  });
  renderConversationLists();
}

saveConversations();

function updateSendState() {
  sendButton.disabled = isResponding || (!messageInput.value.trim() && attachments.length === 0);
}

function resizeInput() {
  messageInput.style.height = 'auto';
  messageInput.style.height = `${Math.min(messageInput.scrollHeight, 120)}px`;
  updateSendState();
}

const messageMetadata = new WeakMap();
const iconPaths = {
  filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/>',
  message: '<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  regenerate: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  save: '<path d="M20 6 9 17l-5-5"/>',
  close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  export: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8"/><path d="M10 12h4"/>',
  delete: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v5"/><path d="M14 11v5"/>',
  more: '<circle cx="12" cy="5" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.5" fill="currentColor" stroke="none"/>',
};

function createIconButton(label, icon, onClick, className = 'message-action') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `icon-button ${className}`;
  button.dataset.action = icon;
  button.setAttribute('aria-label', label);
  button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[icon]}</svg>`;
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    onClick();
  });
  return button;
}

function createMessageActions(...buttons) {
  const actions = document.createElement('div');
  actions.className = 'message-actions';
  actions.append(...buttons);
  return actions;
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
  } catch {}
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.append(textarea);
  textarea.select();
  try {
    document.execCommand('copy');
  } catch {}
  textarea.remove();
}

function renderUserActions(article) {
  const metadata = messageMetadata.get(article);
  const actions = article.querySelector('.message-actions');
  actions.replaceChildren(
    createIconButton('Modifier le prompt', 'edit', () => startPromptEdit(article)),
    createIconButton('Copier le prompt', 'copy', () => copyText(metadata.prompt)),
  );
}

function startPromptEdit(article) {
  if (article.querySelector('.prompt-edit')) return;
  const bubble = article.querySelector('.user-bubble');
  const paragraph = article.querySelector('.message-text');
  const actions = article.querySelector('.message-actions');
  const metadata = messageMetadata.get(article);
  const textarea = document.createElement('textarea');
  textarea.className = 'prompt-edit';
  textarea.rows = 2;
  textarea.value = metadata.prompt;
  const saveButton = createIconButton('Enregistrer le prompt', 'save', () => {
    const value = textarea.value.trim();
    if (!value) return;
    metadata.prompt = value;
    paragraph.textContent = value;
    const conversation = getConversation(metadata.conversationId);
    if (conversation?.messages[metadata.messageIndex]) {
      conversation.messages[metadata.messageIndex].content = value;
      touchConversation(conversation);
      saveConversations();
      renderConversationLists();
    }
    bubble.replaceChildren(paragraph);
    renderUserActions(article);
  });
  const cancelButton = createIconButton('Annuler la modification', 'close', () => {
    bubble.replaceChildren(paragraph);
    renderUserActions(article);
  });
  actions.replaceChildren(saveButton, cancelButton);
  bubble.replaceChildren(textarea);
  textarea.focus();
}

function appendUserMessage(text, attachments = [], prompt = text, conversationId = activeConversationId, messageIndex = -1) {
  const article = document.createElement('article');
  const bubble = document.createElement('div');
  const paragraph = document.createElement('p');
  article.className = 'message user';
  bubble.className = 'user-bubble';
  paragraph.className = 'message-text';
  paragraph.textContent = text;
  bubble.append(paragraph);
  messageMetadata.set(article, { prompt, attachments, conversationId, messageIndex });
  article.append(bubble, createMessageActions());
  chatMessages.append(article);
  renderUserActions(article);
  return article;
}

function createAssistantMessage(text, prompt, attachments, model, conversationId = activeConversationId, messageIndex = -1) {
  const article = document.createElement('article');
  const paragraph = document.createElement('p');
  article.className = 'message assistant';
  paragraph.className = 'assistant-text message-text';
  paragraph.textContent = text;
  const metadata = { prompt, attachments, model, response: text, conversationId, messageIndex };
  messageMetadata.set(article, metadata);
  const copyButton = createIconButton('Copier la réponse', 'copy', () => copyText(metadata.response));
  const regenerateButton = createIconButton('Recommencer la réponse', 'regenerate', () => regenerateAssistantMessage(article));
  const reportButton = createIconButton('Signaler la réponse', 'flag', () => reportAssistantMessage(article));
  article.append(paragraph, createMessageActions(copyButton, regenerateButton, reportButton));
  return article;
}

function appendAssistantText(text, prompt = '', attachments = [], model = selectedModelId, conversationId = activeConversationId, messageIndex = -1) {
  const article = createAssistantMessage(text, prompt, attachments, model, conversationId, messageIndex);
  chatMessages.append(article);
  return article;
}

function updateQuotaDisplay(remaining) {
  if (!remaining) return;
  if (windowCredits) windowCredits.textContent = `${remaining.window.toLocaleString('fr-FR')} crédits`;
  if (weekCredits) weekCredits.textContent = `${remaining.week.toLocaleString('fr-FR')} crédits`;
  const sidebarQuota = `${remaining.week.toLocaleString('fr-FR')} crédits restants`;
  if (sidebarWeekCredits) sidebarWeekCredits.textContent = sidebarQuota;
  if (mobileSidebarWeekCredits) mobileSidebarWeekCredits.textContent = sidebarQuota;
  const used = Math.min(WEEKLY_CREDIT_LIMIT, Math.max(0, WEEKLY_CREDIT_LIMIT - remaining.week));
  const percentage = (used / WEEKLY_CREDIT_LIMIT) * 100;
  document.querySelectorAll('[data-quota-track]').forEach((track) => {
    track.setAttribute('aria-valuenow', String(Math.round(percentage)));
    track.setAttribute('aria-valuetext', `${used.toLocaleString('fr-FR')} crédits utilisés sur ${WEEKLY_CREDIT_LIMIT.toLocaleString('fr-FR')}`);
  });
  document.querySelectorAll('[data-quota-progress]').forEach((progress) => {
    progress.style.width = `${percentage}%`;
  });
  document.querySelectorAll('[data-quota-used]').forEach((label) => {
    label.textContent = `${used.toLocaleString('fr-FR')} utilisés`;
  });
}

function renderAttachments() {
  attachmentList.replaceChildren();
  attachments.forEach((attachment, index) => {
    const chip = document.createElement('span');
    chip.className = 'attachment-chip';
    const label = document.createElement('span');
    label.textContent = attachment.name;
    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.textContent = '×';
    removeButton.setAttribute('aria-label', `Retirer ${attachment.name}`);
    removeButton.addEventListener('click', () => {
      attachments.splice(index, 1);
      renderAttachments();
    });
    chip.append(label, removeButton);
    attachmentList.append(chip);
  });
  updateSendState();
}

async function handleFiles(event) {
  const files = Array.from(event.target.files || []);
  event.target.value = '';
  const allowedExtensions = ['txt', 'md', 'csv', 'json'];
  for (const file of files) {
    if (attachments.length >= 5) {
      break;
    }
    const extension = file.name.split('.').pop().toLowerCase();
    const isText = file.type.startsWith('text/') || file.type === 'application/json';
    if (!allowedExtensions.includes(extension) && !isText) {
      continue;
    }
    if (file.size > 100 * 1024) {
      continue;
    }
    try {
      const content = await file.text();
      if (content.length > 50000) {
        continue;
      }
      attachments.push({ name: file.name, type: file.type || 'text/plain', size: file.size, content });
    } catch {
      continue;
    }
  }
  renderAttachments();
}

function toggleVoiceRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    return;
  }
  if (recognition) {
    recognition.stop();
    return;
  }
  try {
    recognition = new SpeechRecognition();
    recognition.lang = 'fr-FR';
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onstart = () => {
      microphoneButton.classList.add('is-listening');
    };
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0].transcript).join(' ');
      messageInput.value = `${messageInput.value}${messageInput.value ? ' ' : ''}${transcript}`;
      resizeInput();
    };
    recognition.onend = () => {
      recognition = null;
      microphoneButton.classList.remove('is-listening');
    };
    recognition.start();
  } catch {
    recognition = null;
  }
}

async function getAuthToken() {
  try {
    return await window.essuriaAuth?.getIdToken();
  } catch {
    return null;
  }
}

async function refreshQuotaDisplay() {
  const token = await getAuthToken();
  if (!token) return;
  try {
    const response = await fetch('/api/credits?plan=gratuit', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return;
    const data = await response.json();
    updateQuotaDisplay(data);
  } catch {}
}

window.essuriaRefreshQuota = refreshQuotaDisplay;

async function sendChatMessage(text, currentAttachments, token, version, replaceArticle = null, model = selectedModelId) {
  const replaceMetadata = replaceArticle ? messageMetadata.get(replaceArticle) : null;
  const conversationId = replaceMetadata?.conversationId || activeConversationId;
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      plan: 'gratuit',
      model,
      messages: [{ role: 'user', content: text }],
      attachments: currentAttachments,
      useSearch: false,
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Erreur du service IA');
    throw error;
  }
  if (version !== conversationVersion || conversationId !== activeConversationId) return;
  const conversation = getConversation(conversationId);
  if (!conversation || (replaceArticle && !replaceMetadata)) return;
  if (replaceMetadata) {
    const messageIndex = replaceMetadata.messageIndex;
    if (!conversation.messages[messageIndex]) return;
    conversation.messages[messageIndex] = { role: 'assistant', content: data.message, model };
    touchConversation(conversation);
    saveConversations();
    replaceArticle.replaceWith(createAssistantMessage(data.message, replaceMetadata.prompt, replaceMetadata.attachments, model, conversationId, messageIndex));
  } else {
    const messageIndex = conversation.messages.length;
    conversation.messages.push({ role: 'assistant', content: data.message, model });
    touchConversation(conversation);
    saveConversations();
    appendAssistantText(data.message, text, currentAttachments, model, conversationId, messageIndex);
  }
  renderConversationLists();
  updateQuotaDisplay(data.remaining);
}

async function regenerateAssistantMessage(article) {
  if (isResponding) return;
  const metadata = messageMetadata.get(article);
  if (!metadata) return;
  const version = conversationVersion;
  const token = await getAuthToken();
  if (version !== conversationVersion) return;
  if (!token) {
    window.essuriaAuth?.open();
    return;
  }
  isResponding = true;
  updateSendState();
  try {
    await sendChatMessage(metadata.prompt, metadata.attachments, token, version, article, metadata.model || selectedModelId);
  } catch {
    return;
  } finally {
    if (version === conversationVersion) {
      isResponding = false;
      updateSendState();
      scrollToBottom();
    }
  }
}

async function reportAssistantMessage(article) {
  const metadata = messageMetadata.get(article);
  const reportButton = article.querySelector('[data-action="flag"]');
  if (!metadata || !metadata.response || reportButton.disabled) return;
  const token = await getAuthToken();
  if (!token) {
    window.essuriaAuth?.open();
    return;
  }
  reportButton.disabled = true;
  try {
    const response = await fetch('/api/report', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: metadata.prompt,
        response: metadata.response,
        model: metadata.model,
      }),
    });
    if (response.ok) {
      article.classList.add('is-reported');
      reportButton.setAttribute('aria-label', 'Réponse signalée');
    } else {
      reportButton.disabled = false;
    }
  } catch {
    reportButton.disabled = false;
  }
}

function resetConversation() {
  activeConversationId = null;
  conversationVersion += 1;
  isResponding = false;
  if (recognition) recognition.stop();
  attachments = [];
  renderAttachments();
  chatMessages.replaceChildren();
  messageInput.value = '';
  setView('home');
  setDesktopTab(desktopChatTab);
  resizeInput();
  renderConversationLists();
}

renderConversationLists();

menuButton.addEventListener('click', () => setMenu(true));
closeMenuButton.addEventListener('click', () => setMenu(false));
scrim.addEventListener('click', () => setMenu(false));
newChatButton.addEventListener('click', () => {
  setMenu(false);
  resetConversation();
});
desktopNewChatButton.addEventListener('click', resetConversation);
desktopChatTab.addEventListener('click', resetConversation);
desktopSampleTab.addEventListener('click', loadSampleConversation);
sidebarSearch.addEventListener('input', renderConversationLists);
conversationSearch.addEventListener('input', renderConversationLists);
document.querySelectorAll('.conversation-filter').forEach((button) => {
  button.addEventListener('click', () => {
    const currentIndex = conversationFilterOptions.indexOf(conversationFilter);
    setConversationFilter(conversationFilterOptions[(currentIndex + 1) % conversationFilterOptions.length]);
  });
});
setConversationFilter(conversationFilter);
addButton.addEventListener('click', () => fileInput.click());
microphoneButton.addEventListener('click', toggleVoiceRecognition);
fileInput.addEventListener('change', handleFiles);

modelButton.addEventListener('click', (event) => {
  event.stopPropagation();
  setModelMenu(modelMenu.hidden);
});

modelOptions.forEach((option) => {
  option.addEventListener('click', () => {
    selectedModel.textContent = option.dataset.model;
    selectedModelLogo.src = option.dataset.logo;
    selectedModelId = option.dataset.modelId || selectedModelId;
    modelOptions.forEach((item) => item.setAttribute('aria-selected', String(item === option)));
    setModelMenu(false);
  });
});

chatMessages.addEventListener('click', (event) => {
  const message = event.target.closest('.message');
  if (!message || event.target.closest('.message-action, .message-actions')) return;
  if (event.target.closest('.prompt-edit')) {
    message.classList.add('is-active');
    return;
  }
  toggleMessageActions(message);
});

document.addEventListener('click', (event) => {
  if (!modelPicker.contains(event.target)) setModelMenu(false);
  if (!event.target.closest('.message')) closeMessageActions();
  if (!event.target.closest('.conversation-item')) closeConversationMenus();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    setMenu(false);
    setModelMenu(false);
    closeMessageActions();
    closeConversationMenus();
  }
});

messageInput.addEventListener('input', resizeInput);
messageInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    chatForm.requestSubmit();
  }
});

chatForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (isResponding) return;
  const text = messageInput.value.trim();
  const currentAttachments = [...attachments];
  if (!text && currentAttachments.length === 0) return;
  const token = await getAuthToken();
  if (!token) {
    window.essuriaAuth?.open();
    return;
  }
  let conversation = getConversation(activeConversationId);
  if (!conversation) {
    conversation = createConversation(text.slice(0, 60) || 'Nouvelle conversation');
    conversations.push(conversation);
    activeConversationId = conversation.id;
  }
  conversation.messages.push({ role: 'user', content: text, attachments: currentAttachments });
  const userMessageIndex = conversation.messages.length - 1;
  touchConversation(conversation);
  saveConversations();
  setView('chat');
  appendUserMessage(text || currentAttachments.map((attachment) => attachment.name).join(', '), currentAttachments, text, conversation.id, userMessageIndex);
  renderConversationLists();
  scrollToBottom();
  messageInput.value = '';
  attachments = [];
  renderAttachments();
  resizeInput();
  isResponding = true;
  updateSendState();
  const version = conversationVersion;
  try {
    await sendChatMessage(text, currentAttachments, token, version);
  } catch {
    return;
  } finally {
    if (version === conversationVersion) {
      isResponding = false;
      updateSendState();
      scrollToBottom();
    }
  }
});
