let adminApp;

function getAdminApp() {
  if (adminApp) return adminApp;
  const { initializeApp, getApps, getApp, applicationDefault, cert } = require('firebase-admin/app');
  if (getApps().length > 0) {
    adminApp = getApp();
    return adminApp;
  }
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
  const options = {
    credential: serviceAccount ? cert(JSON.parse(serviceAccount)) : applicationDefault(),
  };
  if (process.env.FIREBASE_PROJECT_ID) {
    options.projectId = process.env.FIREBASE_PROJECT_ID;
  }
  adminApp = initializeApp(options);
  return adminApp;
}

function getAuth() {
  const { getAuth: getFirebaseAuth } = require('firebase-admin/auth');
  return getFirebaseAuth(getAdminApp());
}

function getFirestore() {
  const { getFirestore: getFirebaseFirestore } = require('firebase-admin/firestore');
  return getFirebaseFirestore(getAdminApp());
}

module.exports = { getAdminApp, getAuth, getFirestore };
