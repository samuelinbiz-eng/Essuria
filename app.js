const menuButton = document.querySelector('#menuButton');
const closeMenuButton = document.querySelector('#closeMenuButton');
const sideMenu = document.querySelector('#sideMenu');
const scrim = document.querySelector('#scrim');
const conversationSearch = document.querySelector('#conversationSearch');
const newChatButton = document.querySelector('#newChatButton');
const desktopNewChatButton = document.querySelector('#desktopNewChatButton');
const topbarNewChatButton = document.querySelector('#topbarNewChatButton');
const settingsDialog = document.querySelector('#settingsDialog');
const settingsClose = document.querySelector('#settingsClose');
const animationsToggle = document.querySelector('#animationsToggle');
const groqApiKeyInput = document.querySelector('#groqApiKey');
const groqKeyStatus = document.querySelector('#groqKeyStatus');
const saveGroqKeyButton = document.querySelector('#saveGroqKey');
const clearGroqKeyButton = document.querySelector('#clearGroqKey');
const settingsButtons = [document.querySelector('#settingsButton'), document.querySelector('#mobileSettingsButton')].filter(Boolean);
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
let modelOptions = [];
let modelProviderButtons = [];
const windowCredits = document.querySelector('#windowCredits');
const weekCredits = document.querySelector('#weekCredits');
const planEyebrow = document.querySelector('#planEyebrow');
const planName = document.querySelector('#planName');
const includedModels = document.querySelector('#includedModels');
const trialEndsAtElement = document.querySelector('#trialEndsAt');
const planModelsCard = document.querySelector('#planModelsCard');
let conversationVersion = 0;
let isResponding = false;
let selectedModelId = 'claude-haiku-5-5';
const selectedModelsByProvider = new Map();
let attachments = [];
let recognition = null;
let currentPlan = 'gratuit';
let groqApiKey = '';

const PLAN_RANK = Object.freeze({ gratuit: 0, standard: 1, pro: 2, premium: 3 });
const PLAN_LABELS = Object.freeze({ gratuit: 'Gratuit', standard: 'Standard', pro: 'Pro', premium: 'Premium' });
const MODEL_CATALOG = Object.freeze([
  { id: 'claude-haiku-5-5', label: 'Haiku 5.5', provider: 'Anthropic', logo: 'assets/logos/claude.svg', rate: 1, plan: 'gratuit' },
  { id: 'gpt-6-luna', label: 'GPT-6 Luna', provider: 'OpenAI', logo: 'assets/logos/openai.svg', rate: 1, plan: 'gratuit' },
  { id: 'qwen3.8-flash', label: 'Qwen3.8 Flash', provider: 'Alibaba', logo: 'assets/logos/qwen.png', rate: 1, plan: 'standard' },
  { id: 'llama-4-scout', label: 'Llama 4 Scout', provider: 'Meta', logo: 'assets/logos/meta.svg', rate: 2, plan: 'gratuit' },
  { id: 'mistral-small-4', label: 'Mistral Small 4', provider: 'Mistral', logo: 'assets/logos/mistral.svg', rate: 2, plan: 'gratuit' },
  { id: 'mimo-v2.6-pro', label: 'MiMo V2.6 Pro', provider: 'Xiaomi', logo: 'assets/logos/xiaomi.svg', rate: 2, plan: 'standard' },
  { id: 'llama-4-maverick', label: 'Llama 4 Maverick', provider: 'Meta', logo: 'assets/logos/meta.svg', rate: 3, plan: 'pro' },
  { id: 'deepseek-flash', label: 'DeepSeek V4.1 Flash', provider: 'DeepSeek', logo: 'assets/logos/deepseek.ico', rate: 3, plan: 'standard' },
  { id: 'grok-4-3', label: 'Grok 4.3', provider: 'xAI', logo: 'assets/logos/grok.svg', rate: 6, plan: 'standard' },
  { id: 'mistral-large-4', label: 'Mistral Large 4', provider: 'Mistral', logo: 'assets/logos/mistral.svg', rate: 9, plan: 'pro' },
  { id: 'deepseek-v4-pro', label: 'DeepSeek V4 Pro', provider: 'DeepSeek', logo: 'assets/logos/deepseek.ico', rate: 9, plan: 'pro' },
  { id: 'gpt-6.1-terra', label: 'GPT-6.1 Terra', provider: 'OpenAI', logo: 'assets/logos/openai.svg', rate: 10, plan: 'standard' },
  { id: 'qwen4-max', label: 'Qwen4 Max', provider: 'Alibaba', logo: 'assets/logos/qwen.png', rate: 10, plan: 'pro' },
  { id: 'glm-5.2', label: 'GLM 5.2', provider: 'Zhipu', logo: 'assets/logos/zhipu.svg', rate: 10, plan: 'pro' },
  { id: 'grok-4-7', label: 'Grok 4.7', provider: 'xAI', logo: 'assets/logos/grok.svg', rate: 13, plan: 'pro' },
  { id: 'gemini-3-7-flash', label: 'Gemini 3.7 Flash', provider: 'Google', logo: 'assets/logos/google.svg', rate: 15, plan: 'pro' },
  { id: 'kimi-k3.1-pro', label: 'Kimi K3.1 Pro', provider: 'Moonshot', logo: 'assets/logos/kimi.svg', rate: 20, plan: 'pro' },
  { id: 'gpt-6.1-sol', label: 'GPT-6.1 Sol', provider: 'OpenAI', logo: 'assets/logos/openai.svg', rate: 20, plan: 'pro' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', provider: 'Anthropic', logo: 'assets/logos/claude.svg', rate: 30, plan: 'pro' },
  { id: 'claude-fable-5-2', label: 'Claude Fable 5.2', provider: 'Anthropic', logo: 'assets/logos/claude.svg', rate: 80, plan: 'premium' },
  { id: 'gpt-6-3-astra', label: 'GPT-6.3 Astra', provider: 'OpenAI', logo: 'assets/logos/openai.svg', rate: 80, plan: 'premium' },
  { id: 'gpt-oss-120b', label: 'GPT OSS 120B', provider: 'Groq', logo: 'assets/logos/groq-cloud.ico', rate: 0, plan: 'gratuit' },
].sort((a, b) => PLAN_RANK[a.plan] - PLAN_RANK[b.plan] || a.label.localeCompare(b.label, 'fr')));

const VISIBLE_PROVIDERS = Object.freeze(['Anthropic', 'OpenAI', 'xAI', 'Mistral', 'Meta', 'Groq']);
const PROVIDER_LABELS = Object.freeze({
  Anthropic: 'Anthropic',
  OpenAI: 'ChatGPT',
  xAI: 'Grok',
  Mistral: 'Mistral',
  Meta: 'Meta',
  Groq: 'Groq',
});

function setMenu(open) {
  sideMenu.classList.toggle('is-open', open);
  scrim.classList.toggle('is-visible', open);
  sideMenu.setAttribute('aria-hidden', String(!open));
  menuButton.setAttribute('aria-expanded', String(open));
}

function setAnimationsEnabled(enabled) {
  document.body.classList.toggle('reduce-motion', !enabled);
  animationsToggle.checked = enabled;
  try {
    localStorage.setItem('essuria.animations', String(enabled));
  } catch {}
}

function isGroqModel(model = selectedModelId) {
  return MODEL_CATALOG.find((item) => item.id === model)?.provider === 'Groq';
}

function openGroqSettings() {
  groqApiKeyInput.value = '';
  updateGroqKeyStatus();
  if (!settingsDialog.open) settingsDialog.showModal();
  groqApiKeyInput.focus();
}

function updateGroqKeyStatus() {
  groqKeyStatus.textContent = groqApiKey
    ? 'Clé Groq active pour ce test, non enregistrée et envoyée uniquement avec les requêtes Groq.'
    : 'Aucune clé Groq en mémoire. La configuration serveur sera utilisée si elle existe.';
}

function saveGroqApiKey() {
  const value = groqApiKeyInput.value.trim();
  if (!value) {
    groqKeyStatus.textContent = 'Saisis une clé Groq valide.';
    return;
  }
  groqApiKey = value;
  groqApiKeyInput.value = '';
  updateGroqKeyStatus();
}

function clearGroqApiKey() {
  groqApiKey = '';
  groqApiKeyInput.value = '';
  updateGroqKeyStatus();
}

function setModelMenu(open) {
  modelMenu.hidden = !open;
  modelButton.setAttribute('aria-expanded', String(open));
}

function isModelAvailable(model) {
  return PLAN_RANK[model.plan] <= PLAN_RANK[currentPlan];
}

function selectModel(option) {
  if (option.disabled) return;
  const model = MODEL_CATALOG.find((item) => item.id === option.dataset.modelId);
  if (!model) return;
  selectedModel.textContent = model.label;
  if (model.logo) {
    selectedModelLogo.src = model.logo;
    selectedModelLogo.hidden = false;
  } else {
    selectedModelLogo.removeAttribute('src');
    selectedModelLogo.hidden = true;
  }
  selectedModelId = model.id;
  selectedModelsByProvider.set(model.provider, model.id);
  modelOptions.forEach((item) => item.setAttribute('aria-selected', String(item === option)));
  setModelMenu(false);
}

function renderModelOptions() {
  modelOptions = MODEL_CATALOG.map((model) => {
    const option = document.createElement('button');
    option.type = 'button';
    option.className = 'model-option';
    option.setAttribute('role', 'option');
    option.dataset.model = model.label;
    option.dataset.modelId = model.id;
    option.dataset.provider = model.provider;
    option.dataset.plan = model.plan;
    const available = isModelAvailable(model);
    option.disabled = !available;
    option.setAttribute('aria-disabled', String(!available));
    option.setAttribute('aria-selected', String(model.id === selectedModelId));
    const label = document.createElement('span');
    label.className = 'model-option-label';
    if (model.logo) {
      const logo = document.createElement('img');
      logo.className = 'model-logo';
      logo.src = model.logo;
      logo.alt = '';
      label.append(logo);
    } else {
      const mark = document.createElement('span');
      mark.className = 'model-provider-mark';
      mark.textContent = model.provider.charAt(0);
      mark.setAttribute('aria-hidden', 'true');
      label.append(mark);
    }
    const name = document.createElement('span');
    name.textContent = model.label;
    label.append(name);
    if (available) {
      option.append(label);
    } else {
      const detail = document.createElement('small');
      detail.setAttribute('data-plan', model.plan);
      detail.textContent = PLAN_LABELS[model.plan];
      option.append(label, detail);
    }
    option.addEventListener('click', () => selectModel(option));
    return option;
  });
  const groups = new Map();
  modelOptions.forEach((option) => {
    const provider = option.dataset.provider;
    if (!groups.has(provider)) groups.set(provider, []);
    groups.get(provider).push(option);
  });
  modelProviderButtons = [...groups.entries()]
    .sort(([providerA], [providerB]) => providerA.localeCompare(providerB, 'fr'))
    .map(([provider]) => {
      const providerModel = MODEL_CATALOG.find((model) => model.provider === provider);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'model-provider-button';
      button.dataset.provider = provider;
      if (providerModel.logo) {
        const logo = document.createElement('img');
        logo.className = 'model-logo';
        logo.src = providerModel.logo;
        logo.alt = '';
        button.append(logo);
      } else {
        const mark = document.createElement('span');
        mark.className = 'model-provider-mark';
        mark.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6c2.8 14.2 11.8 23.2 26 26-14.2 2.8-23.2 11.8-26 26C29.2 43.8 20.2 34.8 6 32 20.2 29.2 29.2 20.2 32 6Z" fill="currentColor"/></svg>';
        mark.setAttribute('aria-hidden', 'true');
        button.append(mark);
      }
      const providerLabel = PROVIDER_LABELS[provider] || provider;
      button.setAttribute('aria-label', providerLabel);
      button.title = providerLabel;
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        renderModelProviderPanel(provider);
      });
      return button;
    })
    .filter((button) => VISIBLE_PROVIDERS.includes(button.dataset.provider))
    .sort((a, b) => VISIBLE_PROVIDERS.indexOf(a.dataset.provider) - VISIBLE_PROVIDERS.indexOf(b.dataset.provider));
  renderModelProviderPanel();
}

function renderModelProviderPanel(provider) {
  const selectedModel = MODEL_CATALOG.find((model) => model.id === selectedModelId);
  let activeProvider = provider;
  if (!VISIBLE_PROVIDERS.includes(activeProvider)) {
    activeProvider = selectedModel && VISIBLE_PROVIDERS.includes(selectedModel.provider)
      ? selectedModel.provider
      : VISIBLE_PROVIDERS[0];
  }
  const providerList = document.createElement('div');
  providerList.className = 'model-provider-list';
  modelProviderButtons.forEach((button) => {
    const isActive = button.dataset.provider === activeProvider;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
    providerList.append(button);
  });
  const options = modelOptions
    .filter((option) => option.dataset.provider === activeProvider)
    .sort((a, b) => PLAN_RANK[a.dataset.plan] - PLAN_RANK[b.dataset.plan] || a.dataset.model.localeCompare(b.dataset.model, 'fr'));
  const lastSelectedModelId = selectedModelsByProvider.get(activeProvider)
    || (selectedModel && selectedModel.provider === activeProvider ? selectedModelId : null);
  options.forEach((option) => {
    option.setAttribute('aria-selected', String(option.dataset.modelId === lastSelectedModelId));
  });
  const modelList = document.createElement('div');
  modelList.className = 'model-provider-models';
  modelList.append(...options);
  const panel = document.createElement('div');
  panel.className = 'model-provider-panel';
  panel.append(modelList, providerList);
  modelMenu.replaceChildren(panel);
}

function renderPlanDetails() {
  const label = PLAN_LABELS[currentPlan];
  if (planEyebrow) planEyebrow.textContent = currentPlan === 'gratuit' ? 'Essai gratuit · 14 jours' : `Formule ${label}`;
  if (planName) planName.textContent = label;
  if (planModelsCard) planModelsCard.setAttribute('data-plan', currentPlan);
  if (!includedModels) return;
  includedModels.replaceChildren(...MODEL_CATALOG.filter(isModelAvailable).map((model) => {
    const item = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = model.label;
    item.append(name);
    return item;
  }));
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
        return parsed
          .filter((conversation) => conversation && typeof conversation.id === 'string' && Array.isArray(conversation.messages))
          .map((conversation) => ({
            ...conversation,
            messages: conversation.messages.map((message) => message?.role === 'assistant'
              ? { ...message, content: normalizeAssistantContent(message.content) }
              : message),
          }));
      }
    }
  } catch {}
  return [createSampleConversation()];
}

function saveConversations() {
  try {
    localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(conversations));
  } catch {
    try {
      localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(conversations, (key, value) => key === 'dataUrl' ? undefined : value));
    } catch {}
  }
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
      appendAssistantText(message.content, previousUser?.content || '', previousUser?.attachments || [], message.model || selectedModelId, id, index, message.fileOperations || [], message.fileErrors || []);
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

function renderMarkdownContent(text) {
  const value = String(text ?? '');
  if (window.EssuriaMarkdown?.renderMarkdown) {
    return window.EssuriaMarkdown.renderMarkdown(value);
  }
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]).replace(/\n/g, '<br>');
}

function isImageAttachment(attachment) {
  const type = String(attachment?.type || '').toLowerCase();
  if (type) return ['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(type);
  return /\.(?:png|jpe?g|gif|webp)$/i.test(attachment?.name || '');
}

function hasImagePreview(attachment) {
  return isImageAttachment(attachment)
    && typeof attachment?.dataUrl === 'string'
    && /^data:image\/(?:png|jpeg|gif|webp);base64,/i.test(attachment.dataUrl);
}

function formatFileSize(size) {
  if (!Number.isFinite(size) || size <= 0) return '';
  if (size < 1024) return `${size} o`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1).replace('.', ',')} Ko`;
  return `${(size / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}

function createAttachmentPreview(attachment, compact = false) {
  const attachmentName = String(attachment?.name || 'Fichier');
  const card = document.createElement('div');
  card.className = `attachment-preview${compact ? ' is-compact' : ''}`;
  const media = document.createElement('span');
  media.className = 'attachment-preview-media';
  if (hasImagePreview(attachment)) {
    const image = document.createElement('img');
    image.className = 'attachment-thumbnail';
    image.src = attachment.dataUrl;
    image.alt = attachmentName;
    image.loading = 'lazy';
    media.append(image);
  } else {
    const badge = document.createElement('span');
    badge.className = 'attachment-file-badge';
    const extension = attachmentName.split('.').pop();
    badge.textContent = (extension === attachmentName ? 'FILE' : extension).slice(0, 4).toUpperCase();
    media.append(badge);
  }
  const details = document.createElement('span');
  details.className = 'attachment-preview-details';
  const name = document.createElement('strong');
  name.textContent = attachmentName;
  name.title = attachmentName;
  details.append(name);
  if (!compact) {
    const meta = document.createElement('small');
    meta.className = 'attachment-preview-meta';
    const content = typeof attachment?.content === 'string' && !isImageAttachment(attachment)
      ? attachment.content.replace(/\s+/g, ' ').trim()
      : '';
    meta.textContent = content
      ? content.slice(0, 180)
      : [isImageAttachment(attachment) ? 'Image jointe' : 'Fichier joint', formatFileSize(attachment?.size)].filter(Boolean).join(' · ');
    details.append(meta);
  }
  card.append(media, details);
  return card;
}

function createMessageAttachments(attachments) {
  if (!attachments?.length) return null;
  const container = document.createElement('div');
  container.className = 'message-attachments';
  attachments.forEach((attachment) => container.append(createAttachmentPreview(attachment)));
  return container;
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
  const attachmentPreview = bubble.querySelector('.message-attachments');
  const textarea = document.createElement('textarea');
  textarea.className = 'prompt-edit';
  textarea.rows = 2;
  textarea.value = metadata.prompt;
  const restoreBubble = () => {
    bubble.replaceChildren(paragraph);
    if (attachmentPreview) bubble.append(attachmentPreview);
  };
  const saveButton = createIconButton('Enregistrer le prompt', 'save', () => {
    const value = textarea.value.trim();
    if (!value) return;
    metadata.prompt = value;
    paragraph.hidden = false;
    paragraph.innerHTML = renderMarkdownContent(value);
    const conversation = getConversation(metadata.conversationId);
    if (conversation?.messages[metadata.messageIndex]) {
      conversation.messages[metadata.messageIndex].content = value;
      touchConversation(conversation);
      saveConversations();
      renderConversationLists();
    }
    restoreBubble();
    renderUserActions(article);
  });
  const cancelButton = createIconButton('Annuler la modification', 'close', () => {
    restoreBubble();
    renderUserActions(article);
  });
  actions.replaceChildren(saveButton, cancelButton);
  bubble.replaceChildren(textarea);
  if (attachmentPreview) bubble.append(attachmentPreview);
  textarea.focus();
}

function appendUserMessage(text, attachments = [], prompt = text, conversationId = activeConversationId, messageIndex = -1) {
  const article = document.createElement('article');
  const bubble = document.createElement('div');
  const paragraph = document.createElement('div');
  article.className = 'message user';
  bubble.className = 'user-bubble';
  paragraph.className = 'message-text markdown-body';
  paragraph.innerHTML = renderMarkdownContent(text);
  paragraph.hidden = !text;
  bubble.append(paragraph);
  const attachmentPreview = createMessageAttachments(attachments);
  if (attachmentPreview) bubble.append(attachmentPreview);
  messageMetadata.set(article, { prompt, attachments, conversationId, messageIndex });
  article.append(bubble, createMessageActions());
  chatMessages.append(article);
  renderUserActions(article);
  return article;
}

function createAssistantMessage(text, prompt, attachments, model, conversationId = activeConversationId, messageIndex = -1, fileOperations = [], fileErrors = []) {
  fileOperations = Array.isArray(fileOperations) ? fileOperations : [];
  fileErrors = Array.isArray(fileErrors) ? fileErrors : [];
  const article = document.createElement('article');
  const paragraph = document.createElement('div');
  article.className = 'message assistant';
  paragraph.className = 'assistant-text message-text markdown-body';
  const normalizedText = normalizeAssistantContent(text);
  paragraph.innerHTML = renderMarkdownContent(normalizedText);
  const metadata = { prompt, attachments, model, response: normalizedText, conversationId, messageIndex, fileOperations, fileErrors };
  messageMetadata.set(article, metadata);
  const copyButton = createIconButton('Copier la réponse', 'copy', () => copyText(metadata.response));
  const regenerateButton = createIconButton('Recommencer la réponse', 'regenerate', () => regenerateAssistantMessage(article));
  const reportButton = createIconButton('Signaler la réponse', 'flag', () => reportAssistantMessage(article));
  article.append(paragraph);
  if (fileOperations.length && window.EssuriaWorkspace?.createOperationPreview) {
    article.append(window.EssuriaWorkspace.createOperationPreview(fileOperations, fileErrors));
  }
  article.append(createMessageActions(copyButton, regenerateButton, reportButton));
  return article;
}

function appendAssistantText(text, prompt = '', attachments = [], model = selectedModelId, conversationId = activeConversationId, messageIndex = -1, fileOperations = [], fileErrors = []) {
  const article = createAssistantMessage(text, prompt, attachments, model, conversationId, messageIndex, fileOperations, fileErrors);
  chatMessages.append(article);
  return article;
}

function updateQuotaDisplay(remaining) {
  if (!remaining) return;
  if (windowCredits) windowCredits.textContent = `${remaining.window.toLocaleString('fr-FR')} crédits`;
  if (weekCredits) weekCredits.textContent = `${remaining.week.toLocaleString('fr-FR')} crédits`;
  if (trialEndsAtElement) {
    if (!remaining.trialEndsAt) {
      trialEndsAtElement.textContent = 'Non applicable';
    } else {
      const date = new Date(remaining.trialEndsAt).toLocaleDateString('fr-FR');
      trialEndsAtElement.textContent = remaining.trialExpired ? `Terminé le ${date}` : `Jusqu’au ${date}`;
    }
  }
  if (remaining.trialExpired && planEyebrow) planEyebrow.textContent = 'Essai gratuit terminé';
}

async function loadCreditStatus() {
  const token = await getAuthToken();
  if (!token) return;
  try {
    const response = await fetch(`/api/credits?plan=${encodeURIComponent(currentPlan)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return;
    const data = await response.json().catch(() => null);
    if (data) updateQuotaDisplay(data);
  } catch {}
}

function renderAttachments() {
  attachmentList.replaceChildren();
  attachments.forEach((attachment, index) => {
    const attachmentName = String(attachment?.name || 'fichier');
    const chip = document.createElement('div');
    chip.className = 'attachment-chip';
    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.textContent = '×';
    removeButton.setAttribute('aria-label', `Retirer ${attachmentName}`);
    removeButton.addEventListener('click', () => {
      attachments.splice(index, 1);
      renderAttachments();
    });
    chip.append(createAttachmentPreview(attachment, true), removeButton);
    attachmentList.append(chip);
  });
  updateSendState();
}

function readFileDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function handleFiles(event) {
  const files = Array.from(event.target.files || []);
  event.target.value = '';
  const allowedExtensions = ['txt', 'md', 'csv', 'json'];
  const imageExtensions = ['png', 'jpg', 'jpeg', 'gif', 'webp'];
  const imageTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
  for (const file of files) {
    if (attachments.length >= 5) {
      break;
    }
    const extension = file.name.split('.').pop().toLowerCase();
    const isText = file.type.startsWith('text/') || file.type === 'application/json';
    const isImage = imageTypes.includes(file.type) || (!file.type && imageExtensions.includes(extension));
    if (!allowedExtensions.includes(extension) && !isText && !isImage) {
      continue;
    }
    const maxSize = isImage ? 250 * 1024 : 100 * 1024;
    if (file.size > maxSize) {
      continue;
    }
    try {
      if (isImage) {
        const dataUrl = await readFileDataUrl(file);
        const type = file.type || `image/${extension === 'jpg' ? 'jpeg' : extension}`;
        attachments.push({ name: file.name, type, size: file.size, content: `[Image jointe : ${file.name}]`, dataUrl });
        continue;
      }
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
  window.EssuriaWorkspace?.addAttachments(attachments);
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

function buildChatHistory(conversationId, replaceMetadata, text) {
  const conversation = getConversation(conversationId);
  const messages = conversation?.messages || [];
  const endIndex = replaceMetadata ? replaceMetadata.messageIndex : messages.length;
  const history = messages.slice(0, endIndex).map((message) => ({
    role: message.role,
    content: message.content,
  }));
  if (!history.length || history[history.length - 1].role !== 'user') {
    history.push({ role: 'user', content: text });
  }
  return history;
}

async function sendChatMessage(text, currentAttachments, token, version, replaceArticle = null, model = selectedModelId) {
  const replaceMetadata = replaceArticle ? messageMetadata.get(replaceArticle) : null;
  const conversationId = replaceMetadata?.conversationId || activeConversationId;
  const requestBody = {
    plan: currentPlan,
    model,
    messages: buildChatHistory(conversationId, replaceMetadata, text),
    attachments: window.EssuriaWorkspace?.getRequestAttachments
      ? window.EssuriaWorkspace.getRequestAttachments(currentAttachments)
      : currentAttachments.map(({ dataUrl, ...attachment }) => attachment),
    useSearch: false,
  };
  if (isGroqModel(model) && groqApiKey) {
    requestBody.groqApiKey = groqApiKey;
  }
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(requestBody),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Erreur du service IA');
    throw error;
  }
  const message = normalizeAssistantContent(data.message);
  const fileOperations = Array.isArray(data.fileOperations) ? data.fileOperations : [];
  if (version !== conversationVersion || conversationId !== activeConversationId) return;
  const conversation = getConversation(conversationId);
  if (!conversation || (replaceArticle && !replaceMetadata)) return;
  let fileErrors = [];
  if (fileOperations.length && window.EssuriaWorkspace?.applyOperations) {
    try {
      const operationAttachments = replaceMetadata?.attachments || currentAttachments;
      fileErrors = window.EssuriaWorkspace.applyOperations(fileOperations, operationAttachments).errors || [];
    } catch {
      fileErrors = ['Les opérations de fichiers n’ont pas pu être appliquées.'];
    }
  }
  if (replaceMetadata) {
    const messageIndex = replaceMetadata.messageIndex;
    if (!conversation.messages[messageIndex]) return;
    conversation.messages[messageIndex] = { role: 'assistant', content: message, model, fileOperations, fileErrors };
    touchConversation(conversation);
    saveConversations();
    replaceArticle.replaceWith(createAssistantMessage(message, replaceMetadata.prompt, replaceMetadata.attachments, model, conversationId, messageIndex, fileOperations, fileErrors));
  } else {
    const messageIndex = conversation.messages.length;
    conversation.messages.push({ role: 'assistant', content: message, model, fileOperations, fileErrors });
    touchConversation(conversation);
    saveConversations();
    appendAssistantText(message, text, currentAttachments, model, conversationId, messageIndex, fileOperations, fileErrors);
  }
  renderConversationLists();
  updateQuotaDisplay(data.remaining);
}

async function regenerateAssistantMessage(article) {
  if (isResponding) return;
  const metadata = messageMetadata.get(article);
  if (!metadata) return;
  const version = conversationVersion;
  const model = metadata.model || selectedModelId;
  const token = await getAuthToken();
  if (version !== conversationVersion) return;
  const groqMode = isGroqModel(model);
  if (!token && !groqMode) {
    window.essuriaAuth?.open();
    return;
  }
  if (!token && groqMode && !groqApiKey) {
    openGroqSettings();
    return;
  }
  isResponding = true;
  updateSendState();
  try {
    await sendChatMessage(metadata.prompt, metadata.attachments, token, version, article, model);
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

let animationsEnabled = true;
try {
  animationsEnabled = localStorage.getItem('essuria.animations') !== 'false';
} catch {}
setAnimationsEnabled(animationsEnabled);
updateGroqKeyStatus();
renderConversationLists();
renderModelOptions();
renderPlanDetails();
loadCreditStatus();

menuButton.addEventListener('click', () => setMenu(true));
settingsButtons.forEach((button) => {
  button.addEventListener('click', () => {
    animationsToggle.checked = !document.body.classList.contains('reduce-motion');
    groqApiKeyInput.value = '';
    updateGroqKeyStatus();
    if (!settingsDialog.open) settingsDialog.showModal();
  });
});
settingsClose.addEventListener('click', () => settingsDialog.close());
saveGroqKeyButton.addEventListener('click', saveGroqApiKey);
clearGroqKeyButton.addEventListener('click', clearGroqApiKey);
groqApiKeyInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    saveGroqApiKey();
  }
});
settingsDialog.addEventListener('close', () => {
  groqApiKeyInput.value = '';
});
animationsToggle.addEventListener('change', () => setAnimationsEnabled(animationsToggle.checked));
closeMenuButton.addEventListener('click', () => setMenu(false));
scrim.addEventListener('click', () => setMenu(false));
newChatButton.addEventListener('click', () => {
  setMenu(false);
  resetConversation();
});
desktopNewChatButton.addEventListener('click', resetConversation);
topbarNewChatButton.addEventListener('click', resetConversation);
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
  const open = modelMenu.hidden;
  setModelMenu(open);
  if (open) renderModelProviderPanel();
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
  const model = selectedModelId;
  const token = await getAuthToken();
  const groqMode = isGroqModel(model);
  if (!token && !groqMode) {
    window.essuriaAuth?.open();
    return;
  }
  if (!token && groqMode && !groqApiKey) {
    openGroqSettings();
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
  appendUserMessage(text, currentAttachments, text, conversation.id, userMessageIndex);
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
    await sendChatMessage(text, currentAttachments, token, version, null, model);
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
