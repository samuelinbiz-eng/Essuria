const menuButton = document.querySelector('#menuButton');
const closeMenuButton = document.querySelector('#closeMenuButton');
const sideMenu = document.querySelector('#sideMenu');
const scrim = document.querySelector('#scrim');
const homeButton = document.querySelector('#homeButton');
const newChatButton = document.querySelector('#newChatButton');
const sampleChatButton = document.querySelector('#sampleChatButton');
const planButton = document.querySelector('#planButton');
const upgradeButton = document.querySelector('#upgradeButton');
const desktopNewChatButton = document.querySelector('#desktopNewChatButton');
const desktopUpgradeButton = document.querySelector('#desktopUpgradeButton');
const sidebarSearch = document.querySelector('#sidebarSearch');
const homeScreen = document.querySelector('#homeScreen');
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
const suggestionCards = document.querySelectorAll('.suggestion-card');
const windowCredits = document.querySelector('#windowCredits');
const weekCredits = document.querySelector('#weekCredits');
const composerMessage = document.querySelector('#composerMessage');
let conversationVersion = 0;
let isResponding = false;
let selectedModelId = 'claude-haiku-5-5';
let attachments = [];
let recognition = null;

function showComposerMessage(message) {
  composerMessage.textContent = message;
}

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
  scrollToBottom();
}

function scrollToBottom() {
  requestAnimationFrame(() => {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  });
}

function updateSendState() {
  sendButton.disabled = isResponding || (!messageInput.value.trim() && attachments.length === 0);
}

function resizeInput() {
  messageInput.style.height = 'auto';
  messageInput.style.height = `${Math.min(messageInput.scrollHeight, 120)}px`;
  updateSendState();
}

function appendUserMessage(text) {
  const article = document.createElement('article');
  const paragraph = document.createElement('p');
  article.className = 'message user';
  paragraph.textContent = text;
  article.append(paragraph);
  chatMessages.append(article);
}

function appendAssistantText(text) {
  const article = document.createElement('article');
  const paragraph = document.createElement('p');
  article.className = 'message assistant';
  paragraph.className = 'assistant-text';
  paragraph.textContent = text;
  article.append(paragraph);
  chatMessages.append(article);
}

function showTyping() {
  const typing = document.createElement('div');
  typing.className = 'message typing';
  typing.id = 'typingIndicator';
  typing.setAttribute('aria-label', 'Essuria écrit');
  typing.innerHTML = '<span></span><span></span><span></span>';
  chatMessages.append(typing);
  scrollToBottom();
}

function removeTyping() {
  document.querySelector('#typingIndicator')?.remove();
}

function updateQuotaDisplay(remaining) {
  if (!remaining) return;
  if (windowCredits) windowCredits.textContent = `${remaining.window.toLocaleString('fr-FR')} crédits`;
  if (weekCredits) weekCredits.textContent = `${remaining.week.toLocaleString('fr-FR')} crédits`;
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
      showComposerMessage('Vous pouvez joindre 5 fichiers au maximum.');
      break;
    }
    const extension = file.name.split('.').pop().toLowerCase();
    const isText = file.type.startsWith('text/') || file.type === 'application/json';
    if (!allowedExtensions.includes(extension) && !isText) {
      showComposerMessage(`Format non pris en charge : ${file.name}`);
      continue;
    }
    if (file.size > 100 * 1024) {
      showComposerMessage(`Fichier trop volumineux : ${file.name}`);
      continue;
    }
    try {
      const content = await file.text();
      if (content.length > 50000) {
        showComposerMessage(`Contenu trop long : ${file.name}`);
        continue;
      }
      attachments.push({ name: file.name, type: file.type || 'text/plain', size: file.size, content });
    } catch {
      showComposerMessage(`Impossible de lire : ${file.name}`);
    }
  }
  renderAttachments();
}

function toggleVoiceRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    showComposerMessage('La dictée vocale n’est pas disponible dans ce navigateur.');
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
      showComposerMessage('Dictée en cours…');
    };
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0].transcript).join(' ');
      messageInput.value = `${messageInput.value}${messageInput.value ? ' ' : ''}${transcript}`;
      resizeInput();
    };
    recognition.onerror = () => showComposerMessage('La dictée vocale a échoué.');
    recognition.onend = () => {
      recognition = null;
      microphoneButton.classList.remove('is-listening');
    };
    recognition.start();
  } catch {
    recognition = null;
    showComposerMessage('Impossible de démarrer la dictée vocale.');
  }
}

async function getAuthToken() {
  try {
    return await window.essuriaAuth?.getIdToken();
  } catch {
    return null;
  }
}

async function sendChatMessage(text, currentAttachments, token, version) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      plan: 'gratuit',
      model: selectedModelId,
      messages: [{ role: 'user', content: text }],
      attachments: currentAttachments,
      useSearch: false,
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Erreur du service IA');
    error.resetAt = data.resetAt;
    throw error;
  }
  if (version !== conversationVersion) return;
  appendAssistantText(data.message);
  updateQuotaDisplay(data.remaining);
}

function resetConversation() {
  conversationVersion += 1;
  isResponding = false;
  removeTyping();
  if (recognition) recognition.stop();
  attachments = [];
  renderAttachments();
  chatMessages.replaceChildren();
  messageInput.value = '';
  setView('home');
  resizeInput();
}

function loadSampleConversation() {
  conversationVersion += 1;
  isResponding = false;
  removeTyping();
  chatMessages.innerHTML = `
    <article class="message user"><p>Je lance une application de productivité. Peux-tu me proposer une campagne marketing ?</p></article>
    <article class="message assistant"><p>Voici une première piste :</p><ul><li>Cibler les travailleurs à distance.</li><li>Mettre en avant un gain de temps concret.</li><li>Partager des conseils courts sur LinkedIn et Instagram.</li></ul></article>
    <article class="message user"><p>Quels canaux privilégier ?</p></article>
    <article class="message assistant"><p>Commencez par LinkedIn pour une audience professionnelle, Instagram pour des conseils rapides et YouTube Shorts pour des tutoriels.</p></article>
  `;
  setView('chat');
  scrollToBottom();
}

menuButton.addEventListener('click', () => setMenu(true));
closeMenuButton.addEventListener('click', () => setMenu(false));
scrim.addEventListener('click', () => setMenu(false));
homeButton.addEventListener('click', () => {
  setMenu(false);
  setView('home');
});
newChatButton.addEventListener('click', () => {
  setMenu(false);
  resetConversation();
});
sampleChatButton.addEventListener('click', () => {
  setMenu(false);
  loadSampleConversation();
});
planButton.addEventListener('click', () => showComposerMessage('Les abonnements seront disponibles au lancement des paiements.'));
upgradeButton.addEventListener('click', () => showComposerMessage('Les abonnements seront disponibles au lancement des paiements.'));
desktopNewChatButton.addEventListener('click', resetConversation);
sidebarSearch.addEventListener('input', () => {
  const query = sidebarSearch.value.trim().toLowerCase();
  const items = document.querySelectorAll('.workspace-item');
  const empty = document.querySelector('.workspace-empty');
  let visible = 0;
  items.forEach((item) => {
    const matches = item.textContent.toLowerCase().includes(query);
    item.hidden = !matches;
    if (matches) visible += 1;
  });
  empty.hidden = visible > 0 || !query;
  empty.textContent = 'Aucun résultat.';
});

document.querySelectorAll('.sidebar-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.sidebar-tab').forEach((item) => {
      const active = item === tab;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-selected', String(active));
    });
    if (tab.dataset.tab === 'chat') {
      setView('home');
    } else {
      showComposerMessage(`${tab.dataset.tab} sera disponible prochainement.`);
    }
  });
});

document.querySelectorAll('.sidebar-menu-item').forEach((item) => {
  item.addEventListener('click', () => showComposerMessage(`${item.dataset.label} sera disponible prochainement.`));
});

document.querySelectorAll('.workspace-item').forEach((item) => {
  item.addEventListener('click', () => showComposerMessage(`${item.dataset.workspace} sera disponible prochainement.`));
});
desktopUpgradeButton.addEventListener('click', () => showComposerMessage('Les abonnements seront disponibles au lancement des paiements.'));
suggestionCards.forEach((card) => {
  card.addEventListener('click', () => {
    messageInput.value = card.dataset.prompt;
    resizeInput();
    messageInput.focus();
  });
});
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
    showComposerMessage(`${option.dataset.model} sélectionné`);
  });
});

document.addEventListener('click', (event) => {
  if (!modelPicker.contains(event.target)) setModelMenu(false);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    setMenu(false);
    setModelMenu(false);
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
    showComposerMessage('Connectez-vous pour utiliser le chat IA.');
    return;
  }
  setView('chat');
  appendUserMessage(text || currentAttachments.map((attachment) => attachment.name).join(', '));
  messageInput.value = '';
  attachments = [];
  renderAttachments();
  resizeInput();
  isResponding = true;
  updateSendState();
  showTyping();
  const version = conversationVersion;
  try {
    await sendChatMessage(text, currentAttachments, token, version);
  } catch (error) {
    if (version === conversationVersion) {
      appendAssistantText(`Erreur : ${error.message}`);
      if (error.resetAt) showComposerMessage(`Quota épuisé, renouvellement à ${error.resetAt}`);
    }
  } finally {
    if (version === conversationVersion) {
      removeTyping();
      isResponding = false;
      updateSendState();
      scrollToBottom();
    }
  }
});
