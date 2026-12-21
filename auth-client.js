const config = window.ESSURIA_FIREBASE_CONFIG;
const dialog = document.querySelector('#authDialog');
const form = document.querySelector('#authForm');
const authTitle = document.querySelector('#authTitle');
const authEmail = document.querySelector('#authEmail');
const authStatus = document.querySelector('#authStatus');
const authSubmit = document.querySelector('#authSubmit');
const authClose = document.querySelector('#authClose');
const logoutButton = document.querySelector('#logoutButton');
const providerButtons = document.querySelectorAll('[data-auth-provider]');
const providerIds = {
  google: 'google.com',
  microsoft: 'microsoft.com',
  yahoo: 'yahoo.com',
};
const EMAIL_STORAGE_KEY = 'essuria.emailForSignIn';

let auth = null;
let authSdk = null;
let currentUser = null;
let emailLinkPending = false;

function updateAuthUI() {
  const isProfile = Boolean(currentUser);
  form.classList.toggle('is-profile', isProfile);
  logoutButton.hidden = !isProfile;
  authTitle.textContent = isProfile
    ? 'Votre compte'
    : emailLinkPending ? 'Confirmer votre e-mail' : 'Connexion';
  authSubmit.textContent = emailLinkPending ? 'Confirmer la connexion' : 'Recevoir le lien';
  document.querySelectorAll('[data-auth-label]').forEach((element) => {
    element.textContent = currentUser?.email || 'Essai gratuit · 14 jours';
  });
}

function openAuthDialog() {
  updateAuthUI();
  if (!dialog.open) dialog.showModal();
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

async function completeEmailLinkSignIn(email) {
  await authSdk.signInWithEmailLink(auth, email, window.location.href);
  localStorage.removeItem(EMAIL_STORAGE_KEY);
  emailLinkPending = false;
  authStatus.textContent = '';
  if (dialog.open) dialog.close();
}

async function handleEmailLink() {
  if (!authSdk.isSignInWithEmailLink(auth, window.location.href)) return;
  const email = localStorage.getItem(EMAIL_STORAGE_KEY);
  if (!email) {
    emailLinkPending = true;
    openAuthDialog();
    return;
  }
  try {
    await completeEmailLinkSignIn(email);
  } catch {
    localStorage.removeItem(EMAIL_STORAGE_KEY);
    emailLinkPending = false;
    openAuthDialog();
    authStatus.textContent = 'Ce lien est invalide ou a expiré. Demandez-en un nouveau.';
  }
}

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
  });
  await handleEmailLink();
}

document.querySelectorAll('[data-auth-open]').forEach((button) => {
  button.addEventListener('click', openAuthDialog);
});

authClose.addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  if (emailLinkPending) emailLinkPending = false;
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!auth || !authSdk) return;
  const email = authEmail.value.trim();
  if (!email) return;
  authSubmit.disabled = true;
  authStatus.textContent = '';
  try {
    if (emailLinkPending) {
      await completeEmailLinkSignIn(email);
    } else {
      await authSdk.sendSignInLinkToEmail(auth, email, {
        url: `${window.location.origin}${window.location.pathname}`,
        handleCodeInApp: true,
      });
      localStorage.setItem(EMAIL_STORAGE_KEY, email);
      authStatus.textContent = `Lien de connexion envoyé à ${email}.`;
    }
  } catch {
    if (emailLinkPending) {
      emailLinkPending = false;
      authStatus.textContent = 'Connexion impossible. Vérifiez l’e-mail ou demandez un nouveau lien.';
    } else {
      authStatus.textContent = 'Impossible d’envoyer le lien. Vérifiez l’e-mail et réessayez.';
    }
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
