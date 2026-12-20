const menuButton = document.querySelector('#menuButton');
const closeMenuButton = document.querySelector('#closeMenuButton');
const sideMenu = document.querySelector('#sideMenu');
const scrim = document.querySelector('#scrim');
const homeButton = document.querySelector('#homeButton');
const newChatButton = document.querySelector('#newChatButton');
const sampleChatButton = document.querySelector('#sampleChatButton');
const planButton = document.querySelector('#planButton');
const upgradeButton = document.querySelector('#upgradeButton');
const accountButton = document.querySelector('#accountButton');
const desktopHomeButton = document.querySelector('#desktopHomeButton');
const desktopNewChatButton = document.querySelector('#desktopNewChatButton');
const desktopSampleButton = document.querySelector('#desktopSampleButton');
const desktopModelsButton = document.querySelector('#desktopModelsButton');
const desktopUpgradeButton = document.querySelector('#desktopUpgradeButton');
const desktopProfileButton = document.querySelector('#desktopProfileButton');
const suggestionCards = document.querySelectorAll('.suggestion-card');
const homeScreen = document.querySelector('#homeScreen');
const chatScreen = document.querySelector('#chatScreen');
const chatMessages = document.querySelector('#chatMessages');
const chatForm = document.querySelector('#chatForm');
const messageInput = document.querySelector('#messageInput');
const sendButton = document.querySelector('#sendButton');
const addButton = document.querySelector('#addButton');
const microphoneButton = document.querySelector('#microphoneButton');
const modelPicker = document.querySelector('#modelPicker');
const modelButton = document.querySelector('#modelButton');
const modelMenu = document.querySelector('#modelMenu');
const selectedModel = document.querySelector('#selectedModel');
const modelOptions = document.querySelectorAll('.model-option');
const toast = document.querySelector('#toast');

let toastTimer;
let responseTimer;
let conversationVersion = 0;
let isResponding = false;

const assistantReply = `
  <p>Merci pour votre message. Essuria peut vous aider à :</p>
  <ul>
    <li>Répondre à vos questions et expliquer des concepts.</li>
    <li>Rédiger, reformuler et structurer vos textes.</li>
    <li>Brainstormer des idées et préparer des plans d’action.</li>
  </ul>
  <p class="prototype-note">Prototype d’interface : la connexion aux modèles d’IA sera ajoutée prochainement.</p>
`;

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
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
  desktopHomeButton.classList.toggle('is-active', isHome);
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
  sendButton.disabled = isResponding || !messageInput.value.trim();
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

function appendAssistantMessage(content) {
  const article = document.createElement('article');
  article.className = 'message assistant';
  article.innerHTML = content;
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

function resetConversation() {
  conversationVersion += 1;
  clearTimeout(responseTimer);
  isResponding = false;
  chatMessages.replaceChildren();
  messageInput.value = '';
  setView('home');
  resizeInput();
}

function loadSampleConversation() {
  conversationVersion += 1;
  clearTimeout(responseTimer);
  isResponding = false;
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
planButton.addEventListener('click', () => showToast('Les abonnements seront disponibles au lancement des paiements.'));
upgradeButton.addEventListener('click', () => showToast('Les abonnements seront disponibles au lancement des paiements.'));
accountButton.addEventListener('click', () => showToast('Mithila · Formule gratuite'));
desktopHomeButton.addEventListener('click', () => setView('home'));
desktopNewChatButton.addEventListener('click', resetConversation);
desktopSampleButton.addEventListener('click', loadSampleConversation);
desktopModelsButton.addEventListener('click', () => showToast('Les modèles inclus dans votre formule sont affichés dans le panneau de droite.'));
desktopUpgradeButton.addEventListener('click', () => showToast('Les abonnements seront disponibles au lancement des paiements.'));
desktopProfileButton.addEventListener('click', () => showToast('Mithila · Formule gratuite'));
suggestionCards.forEach((card) => {
  card.addEventListener('click', () => {
    messageInput.value = card.dataset.prompt;
    resizeInput();
    messageInput.focus();
  });
});
addButton.addEventListener('click', () => showToast('L’ajout de fichiers arrive prochainement.'));
microphoneButton.addEventListener('click', () => showToast('La dictée vocale arrive prochainement.'));

modelButton.addEventListener('click', (event) => {
  event.stopPropagation();
  setModelMenu(modelMenu.hidden);
});

modelOptions.forEach((option) => {
  option.addEventListener('click', () => {
    selectedModel.textContent = option.dataset.model;
    modelOptions.forEach((item) => item.setAttribute('aria-selected', String(item === option)));
    setModelMenu(false);
    showToast(`${option.dataset.model} sélectionné`);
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

chatForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (isResponding) return;
  const text = messageInput.value.trim();
  if (!text) return;

  setView('chat');
  appendUserMessage(text);
  messageInput.value = '';
  resizeInput();
  isResponding = true;
  updateSendState();
  const version = conversationVersion;
  showTyping();

  responseTimer = setTimeout(() => {
    if (version !== conversationVersion) return;
    removeTyping();
    appendAssistantMessage(assistantReply);
    isResponding = false;
    updateSendState();
    scrollToBottom();
  }, 700);
});
