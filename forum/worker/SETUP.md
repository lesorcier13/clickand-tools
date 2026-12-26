# Mise en place du forum Click&Team — guide de configuration

> Guide de préparation uniquement. Aucun service Cloudflare ou Brevo n'est connecté et rien n'est déployé. Ne partagez jamais les secrets dans une conversation ni dans GitHub.

## 1. Prérequis

- Un compte Cloudflare avec Workers, D1 et Turnstile.
- Un compte Brevo avec l'accès aux e-mails transactionnels.
- Node.js et npm installés sur le PC.
- L'accès au dépôt GitHub et à la branche de prévisualisation.

## 2. Créer la base D1 avec juridiction UE

Depuis le dossier `forum/worker`, lancer :

```powershell
npm install
npx wrangler login
npx wrangler d1 create clickteam-forum --jurisdiction eu
```

**Important :** le choix de juridiction d'une base D1 est fait à la création et ne peut pas être ajouté ou changé après coup. Ne créez pas cette base sans l'option `--jurisdiction eu`. Cloudflare précise que cette restriction porte sur la base D1 elle-même ; elle ne garantit pas que tous les traitements du Worker ou les signaux techniques Cloudflare restent dans l'UE.

Copier le `database_id` renvoyé par Wrangler dans le fichier local `wrangler.toml`, à partir de `wrangler.example.toml`. Le fichier `wrangler.toml` est ignoré par Git et ne doit pas être ajouté au dépôt.

## 3. Appliquer la migration

Une fois le `database_id` renseigné dans `wrangler.toml`, lancer :

```powershell
npx wrangler d1 migrations apply clickteam-forum --remote
```

La commande doit indiquer que la migration initiale a été appliquée. En cas d'erreur, ne tentez pas de modifier une base déjà créée au hasard : conserver le message d'erreur et vérifier la configuration avant de recommencer.

## 4. Générer localement les secrets du Worker

Générer les deux clés aléatoires :

```powershell
node scripts/create-secrets.mjs
```

La commande affiche `RATE_LIMIT_SECRET` et `EMAIL_ENCRYPTION_KEY`. Ces valeurs sont des secrets : les copier directement dans les invites Wrangler ci-dessous, ne pas les envoyer dans ChatGPT et ne pas les enregistrer dans des fichiers suivis par Git.

```powershell
npx wrangler secret put RATE_LIMIT_SECRET
npx wrangler secret put EMAIL_ENCRYPTION_KEY
```

Créer le mot de passe administrateur. Dans PowerShell :

```powershell
$env:CLICKTEAM_ADMIN_PASSWORD = Read-Host "Mot de passe administrateur (14 caractères minimum)"
node scripts/create-admin-hash.mjs
Remove-Item Env:CLICKTEAM_ADMIN_PASSWORD
```

Copier le hash affiché, puis lancer :

```powershell
npx wrangler secret put ADMIN_PASSWORD_HASH
```

Le mot de passe en clair n'est ni enregistré dans le dépôt ni transmis au Worker. Le Worker ne reçoit que le hash PBKDF2 configuré comme secret.

## 5. Déployer le Worker de développement

Après avoir renseigné le `database_id` local et appliqué la migration, déployer le Worker de développement :

```powershell
npx wrangler deploy
```

Cette opération crée le Worker Cloudflare ; elle ne publie pas les pages GitHub Pages et ne modifie pas la branche `main`. Tant que les secrets ne sont pas configurés, les fonctions qui en dépendent restent indisponibles.

## 6. Configurer Turnstile

Dans Cloudflare, créer un widget Turnstile qui autorise le domaine :

`lesorcier13.github.io`

- Copier la clé publique (*site key*) dans le fichier public `forum/config.js`, dans `turnstileSiteKey`.
- Enregistrer la clé secrète (*secret key*) dans le Worker :

```powershell
npx wrangler secret put TURNSTILE_SECRET
```

La clé publique peut être présente dans le JavaScript du site. La clé secrète reste uniquement dans les secrets du Worker. La validation serveur Siteverify est obligatoire.

## 7. Configurer Brevo

Dans Brevo, vérifier une adresse d'expédition. L'authentification du domaine avec SPF/DKIM est recommandée pour la délivrabilité. Créer ou récupérer une clé API transactionnelle.

Configurer ensuite les secrets :

```powershell
npx wrangler secret put BREVO_API_KEY
npx wrangler secret put ADMIN_NOTIFICATION_EMAIL
npx wrangler secret put FROM_EMAIL
```

La valeur `ADMIN_NOTIFICATION_EMAIL` reçoit les alertes de nouvelle question. `FROM_EMAIL` est l'adresse d'expédition vérifiée chez Brevo. Les clés API et adresses privées ne doivent pas être placées dans le JavaScript public.

## 8. Configurer l'URL publique du Worker

Après le premier déploiement de développement, copier l'origine du Worker (sans `/api` et sans barre oblique finale) dans `apiBaseUrl` du fichier `forum/config.js`.

Le site statique utilise l'origine :

`https://lesorcier13.github.io`

Cette valeur correspond à `CORS_ORIGIN` dans le fichier Wrangler. Ne pas utiliser `*` pour CORS.

## 9. Développement et tests — pas de mise en service publique

- Vérifier le code : `npm run check`.
- Démarrer l'environnement de développement : `npx wrangler dev`.
- Tester `GET /api/health`, les pré-vols CORS et les routes publiques/administrateur.
- Tester la création d'une question sans e-mail puis avec e-mail et consentement.
- Tester une réponse, une notification Brevo, le masquage, le rétablissement et la suppression.
- Vérifier qu'aucune réponse API, capture ou log ne contient l'adresse e-mail.
- Tester les longues questions, les longues chaînes sans espaces et les écrans mobiles.
- Garder le Worker de test distinct du service destiné à l'ouverture publique.

Le fichier Wrangler fourni désactive les journaux d'observabilité persistants. Toute modification de cette option doit être prise en compte dans la politique de confidentialité et dans les vérifications avant ouverture.

## 10. Garde-fous

- Ne jamais ajouter de secret dans GitHub.
- Ne jamais saisir de secret dans une conversation ChatGPT.
- Ne pas créer D1 sans `--jurisdiction eu`.
- Ne pas déployer sur le site public ni modifier `main` sans autorisation explicite.
- L'ouverture publique attend la validation du responsable de traitement, des mentions légales, des durées de conservation, de la politique de confidentialité et des tests réels.
