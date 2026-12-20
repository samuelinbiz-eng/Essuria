const menuButton = document.querySelector('#menuButton');
const closeMenuButton = document.querySelector('#closeMenuButton');
const sideMenu = document.querySelector('#sideMenu');
const scrim = document.querySelector('#scrim');
const homeButton = document.querySelector('#homeButton');
const newChatButton = document.querySelector('#newChatButton');
const sampleChatButton = document.querySelector('#sampleChatButton');
const desktopNewChatButton = document.querySelector('#desktopNewChatButton');
const desktopSampleButton = document.querySelector('#desktopSampleButton');
const desktopChatTab = document.querySelector('#desktopChatTab');
const desktopSampleTab = document.querySelector('#desktopSampleTab');
const sidebarSearch = document.querySelector('#sidebarSearch');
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
  if (isHome) updateGreeting();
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

function updateGreeting() {
  const hour = new Date().getHours();
  if (hour < 6) {
    greeting.textContent = 'Discussion nocturne ? Allons-y !';
  } else if (hour < 12) {
    greeting.textContent = 'Une idée pour ce matin ? On y va !';
  } else if (hour < 18) {
    greeting.textContent = 'Pause pour échanger ? Allons-y !';
  } else {
    greeting.textContent = 'On discute de ta journée ? On y va !';
  }
}

updateGreeting();
setInterval(updateGreeting, 60000);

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
    throw error;
  }
  if (version !== conversationVersion) return;
  appendAssistantText(data.message);
  updateQuotaDisplay(data.remaining);
}

function resetConversation() {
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
}

function loadSampleConversation() {
  conversationVersion += 1;
  isResponding = false;
  chatMessages.innerHTML = `
    <article class="message user"><p>Je lance une application de productivité. Peux-tu me proposer une campagne marketing ?</p></article>
    <article class="message assistant"><p>Voici une première piste :</p><ul><li>Cibler les travailleurs à distance.</li><li>Mettre en avant un gain de temps concret.</li><li>Partager des conseils courts sur LinkedIn et Instagram.</li></ul></article>
    <article class="message user"><p>Quels canaux privilégier ?</p></article>
    <article class="message assistant"><p>Commencez par LinkedIn pour une audience professionnelle, Instagram pour des conseils rapides et YouTube Shorts pour des tutoriels.</p></article>
  `;
  setView('chat');
  setDesktopTab(desktopSampleTab);
  scrollToBottom();
}

menuButton.addEventListener('click', () => setMenu(true));
closeMenuButton.addEventListener('click', () => setMenu(false));
scrim.addEventListener('click', () => setMenu(false));
homeButton.addEventListener('click', () => {
  setMenu(false);
  setView('home');
  setDesktopTab(desktopChatTab);
});
newChatButton.addEventListener('click', () => {
  setMenu(false);
  resetConversation();
});
sampleChatButton.addEventListener('click', () => {
  setMenu(false);
  loadSampleConversation();
});
desktopNewChatButton.addEventListener('click', resetConversation);
desktopSampleButton.addEventListener('click', loadSampleConversation);
desktopChatTab.addEventListener('click', () => {
  setView('home');
  setDesktopTab(desktopChatTab);
});
desktopSampleTab.addEventListener('click', loadSampleConversation);
sidebarSearch.addEventListener('input', () => {
  const query = sidebarSearch.value.trim().toLowerCase();
  const items = document.querySelectorAll('.history-item');
  const empty = document.querySelector('.history-empty');
  let visible = 0;
  items.forEach((item) => {
    const matches = item.textContent.toLowerCase().includes(query);
    item.hidden = !matches;
    if (matches) visible += 1;
  });
  empty.hidden = visible > 0 || !query;
  empty.textContent = query ? 'Aucun résultat.' : 'Vos conversations apparaîtront ici.';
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
    return;
  }
  setView('chat');
  appendUserMessage(text || currentAttachments.map((attachment) => attachment.name).join(', '));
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
