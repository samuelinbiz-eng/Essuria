const config = window.ESSURIA_FIREBASE_CONFIG;
const dialog = document.querySelector('#authDialog');
const form = document.querySelector('#authForm');
const authTitle = document.querySelector('#authTitle');
const authEmail = document.querySelector('#authEmail');
const authPassword = document.querySelector('#authPassword');
const authSubmit = document.querySelector('#authSubmit');
const authToggle = document.querySelector('#authToggle');
const authClose = document.querySelector('#authClose');
const logoutButton = document.querySelector('#logoutButton');
const providerButtons = document.querySelectorAll('[data-auth-provider]');
const providerIds = {
  google: 'google.com',
  microsoft: 'microsoft.com',
  yahoo: 'yahoo.com',
};

let auth = null;
let authSdk = null;
let currentUser = null;
let mode = 'signin';

function updateAuthUI() {
  const isProfile = Boolean(currentUser);
  form.classList.toggle('is-profile', isProfile);
  logoutButton.hidden = !isProfile;
  authTitle.textContent = isProfile ? 'Votre compte' : mode === 'signin' ? 'Connexion' : 'Créer un compte';
  authSubmit.textContent = mode === 'signin' ? 'Se connecter' : 'Créer mon compte';
  authToggle.textContent = mode === 'signin' ? 'Créer un compte' : 'J’ai déjà un compte';
  authPassword.autocomplete = mode === 'signin' ? 'current-password' : 'new-password';
  document.querySelectorAll('[data-auth-label]').forEach((element) => {
    element.textContent = currentUser?.email || 'Formule gratuite';
  });
}

function openAuthDialog() {
  updateAuthUI();
  dialog.showModal();
}

function setProviderButtonsDisabled(disabled) {
  providerButtons.forEach((button) => {
    button.disabled = disabled;
  });
}

async function signInWithProvider(providerId) {
  if (!auth || !authSdk) return;
  setProviderButtonsDisabled(true);
  try {
    const provider = providerId === 'google.com'
      ? new authSdk.GoogleAuthProvider()
      : new authSdk.OAuthProvider(providerId);
    await authSdk.signInWithPopup(auth, provider);
    dialog.close();
  } catch {
    return;
  } finally {
    setProviderButtonsDisabled(false);
  }
}

providerButtons.forEach((button) => {
  button.addEventListener('click', () => signInWithProvider(providerIds[button.dataset.authProvider]));
});

async function initializeAuth() {
  if (!config) return;
  const [{ initializeApp }, sdk] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),
  ]);
  authSdk = sdk;
  const app = initializeApp(config);
  auth = authSdk.getAuth(app);
  authSdk.onAuthStateChanged(auth, (user) => {
    currentUser = user;
    updateAuthUI();
    window.essuriaRefreshQuota?.();
  });
}

document.querySelectorAll('[data-auth-open]').forEach((button) => {
  button.addEventListener('click', openAuthDialog);
});

authClose.addEventListener('click', () => dialog.close());
authToggle.addEventListener('click', () => {
  mode = mode === 'signin' ? 'signup' : 'signin';
  updateAuthUI();
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!auth || !authSdk) return;
  authSubmit.disabled = true;
  try {
    if (mode === 'signin') {
      await authSdk.signInWithEmailAndPassword(auth, authEmail.value, authPassword.value);
    } else {
      await authSdk.createUserWithEmailAndPassword(auth, authEmail.value, authPassword.value);
    }
    dialog.close();
  } catch {
    return;
  } finally {
    authSubmit.disabled = false;
  }
});

logoutButton.addEventListener('click', async () => {
  if (!auth || !authSdk) return;
  await authSdk.signOut(auth);
  dialog.close();
});

window.essuriaAuth = {
  available: Boolean(config),
  get currentUser() {
    return currentUser;
  },
  async getIdToken() {
    if (!currentUser) return null;
    return currentUser.getIdToken();
  },
  open: openAuthDialog,
};

initializeAuth().catch(() => {
  auth = null;
  authSdk = null;
});
