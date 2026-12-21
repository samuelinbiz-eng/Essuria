# Essuria

**Toutes vos IA dans une application tout-en-un.**

Essuria centralise l’accès à différentes intelligences artificielles dans une expérience unique et simplifiée.

## Prototype d’interface

- Écrans Accueil et Conversation inspirés de la maquette fournie
- Interface dédiée PC avec sidebar SaaS de 260 px, nouveau chat, recherche, conversations, formule et profil
- Bouton de nouvelle conversation en bas de la sidebar
- Panneau des quotas, de l’essai de 14 jours, des 21 modèles du PDF et du modèle Groq OSS 120B de test
- Conversations locales avec recherche, filtres, renommage, export JSON, archive et suppression
- Design mobile responsive, fond ivoire et cartes blanches arrondies
- Menu latéral, sélecteur de modèle et conversation d’exemple
- Interface en HTML, CSS et JavaScript natifs
- Logos des fournisseurs du PDF avec sources dans `assets/logos/README.md`
- Icônes Lucide avec licence ISC dans `assets/icons`
- Police globale Inter et textes agrandis

## Compteur de crédits

Les règles du PDF sont partagées dans `server/creditRules.js` : quotas de 2,5 h et 7 jours, 4 formules avec 4/9/19/21 modèles, essai gratuit de 14 jours, recherche web et remboursement des réservations.

- `server/creditCounter.js` utilise un stockage en mémoire pour la démonstration.
- `server/firestoreCreditCounter.js` utilise des transactions Firestore pour la version serveur.

Pour exécuter tous les tests :

```bash
npm test
```

## Firebase Auth et Firestore

- `server/firebaseAdmin.js` initialise Firebase Admin.
- `server/firebaseAuth.js` vérifie les jetons d’authentification Firebase et extrait les jetons Bearer.
- `server/firestoreCreditCounter.js` stocke les crédits avec des transactions Firestore.
- `POST /api/report` enregistre les réponses signalées dans la collection Firestore `reports` via Firebase Admin.
- `firestore.rules` bloque l’accès client direct aux données ; seul le serveur Admin écrit les crédits et les signalements.

Configuration locale :

```bash
npm install
export FIREBASE_PROJECT_ID="votre-project-id"
export GOOGLE_APPLICATION_CREDENTIALS="/chemin/absolu/service-account.json"
```

Sur Vercel, configurez `FIREBASE_PROJECT_ID` et `FIREBASE_SERVICE_ACCOUNT` avec le JSON du compte de service. Ne committez jamais ce fichier JSON.

Pour l’authentification dans l’interface, copiez `firebase-config.example.js` en `firebase-config.js` et renseignez la configuration web Firebase. Ce fichier est ignoré par Git.

Pour la connexion par e-mail sans mot de passe, activez **Email link (passwordless)** dans Firebase Authentication → Sign-in method et ajoutez le domaine de l’application aux domaines autorisés.

## Déploiement Vercel

L’interface statique est servie depuis `index.html` et les fonctions serverless sont dans `api/`.

- `GET /api/auth` retourne l’utilisateur Firebase authentifié.
- `GET /api/credits?plan=gratuit` retourne les crédits restants.
- `POST /api/credits/check` valide une réservation sans la persister.
- `POST /api/chat` authentifie l’utilisateur, réserve les crédits, appelle le fournisseur IA, puis règle ou rembourse les crédits. Les réponses JSON structurées sont converties en texte lisible avant stockage et affichage.
- `POST /api/report` authentifie l’utilisateur et enregistre un prompt/une réponse dans Firestore.

Pour le fournisseur IA compatible OpenAI, configurez sur Vercel :

- `AI_API_KEY`
- `AI_BASE_URL` (optionnel, valeur par défaut OpenAI)
- `AI_MODEL_MAP` : JSON associant les identifiants Essuria aux modèles du fournisseur ; chaque modèle utilisé doit avoir sa correspondance.
- `GROQ_API_KEY` : clé Groq côté serveur pour tester `GPT OSS 120B`.
- `GROQ_BASE_URL` (optionnel, valeur par défaut `https://api.groq.com/openai/v1`).
- Pour les demandes de fichiers, Essuria utilise une boucle d’outils avec mémoire (`list_files`, `analyze_file`, `create_file`, `update_file`) et réinjecte chaque résultat dans l’historique. Les conversations générales restent sans outils. Les opérations de fichiers texte sont validées puis appliquées dans le navigateur ; le panneau **Espace local** est en lecture seule et le bouton **Télécharger** reste dans le chat.

`GPT OSS 120B` est ajouté en formule Gratuit pour le test, avec 0 crédit/token puisque l’API Groq est gratuite. Il utilise le modèle Groq `openai/gpt-oss-120b`.

Pour une configuration permanente, renseigne `GROQ_API_KEY` sur Vercel. Tu peux aussi saisir la clé dans **Paramètres** : elle reste en mémoire, n’est ni affichée ni enregistrée et n’est envoyée qu’avec les requêtes Groq. Ne la committe jamais.

Le chat Groq sans compte fonctionne avec la clé saisie dans **Paramètres**. Pour les autres modèles, la connexion Firebase reste requise.

Pour déployer avec la CLI Vercel :

```bash
vercel link
vercel deploy
```

## Démarrage

Pour lancer l’interface en local :

```bash
python3 -m http.server 8080
```

Ouvrez ensuite `http://localhost:8080`.

Les paiements ne sont pas implémentés. La dictée vocale dépend du navigateur. Les fichiers joints texte sont limités à 5 fichiers de 100 Ko maximum ; les images PNG, JPG, GIF et WebP sont acceptées jusqu’à 250 Ko pour leur aperçu local. Le panneau **Espace local** visualise les fichiers texte en lecture seule ; leur création et modification passent par les opérations de l’agent.

## Tarification

[Consultez le document de tarification](plans-tarifs.pdf).

## Contribution

Pour signaler un problème ou proposer une amélioration, ouvrez une issue sur GitHub.

## Licence

La licence du projet sera définie ultérieurement.
