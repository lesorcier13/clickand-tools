# Configuration et exploitation du forum Click&Team

> État actuel : l'environnement de prévisualisation est déployé et relié à Cloudflare Pages, Workers, D1, Turnstile et Brevo. La production reste séparée et ne doit pas être modifiée pendant les tests.

## 1. Environnements

| Élément | Prévisualisation | Production |
|---|---|---|
| Pages | https://clickteam-preview.pages.dev | https://lesorcier13.github.io/clickand-tools/ |
| Worker | clickteam-forum-api-preview | clickteam-forum-api |
| Configuration Wrangler | wrangler.preview.toml | wrangler.toml |
| D1 | clickteam-forum-preview | clickteam-forum |
| Branche Git | preview/forum-backend-corrections | main |

Règle absolue : les commandes npm par défaut de ce dossier ciblent maintenant la prévisualisation. Ne retirez pas l'option --config wrangler.preview.toml. Les fichiers et identifiants de production ne doivent être utilisés qu'après autorisation explicite de mise en production.

## 2. Prérequis locaux

- Node.js et npm.
- Accès au dépôt GitHub et à la branche preview/forum-backend-corrections.
- Compte Cloudflare connecté à Wrangler pour les opérations locales sur le Worker Preview.

Depuis le dossier forum/worker :

    npm install
    npx wrangler login
    npm run check

La commande npm run check vérifie la syntaxe du Worker, des clients JavaScript public/administration et des scripts Node. Elle ne remplace pas une suite de tests d'intégration ou de sécurité.

## 3. Commandes sûres pour la prévisualisation

Toujours depuis forum/worker :

    npm run dev
    npm run check
    npm run deploy

Pour appliquer les migrations à la base de prévisualisation :

    npm run d1:apply

La base Preview a déjà reçu la migration initiale. Ne relancez pas une migration ou ne modifiez pas le schéma sans avoir vérifié le fichier de migration et le résultat attendu.

Les commandes sont définies dans package.json et utilisent explicitement wrangler.preview.toml. La configuration Preview référence exclusivement :
- Worker clickteam-forum-api-preview ;
- base D1 clickteam-forum-preview ;
- origine Pages https://clickteam-preview.pages.dev ;
- Cron */5 * * * *.

## 4. Secrets et variables Preview

Les valeurs secrètes se règlent directement dans Cloudflare → Worker clickteam-forum-api-preview → Settings → Variables and Secrets. Ne placez aucune valeur secrète dans GitHub, les fichiers Wrangler, les pages HTML/JS ou les captures.

Secrets nécessaires :
- ADMIN_PASSWORD_HASH : hash PBKDF2 du mot de passe administrateur ;
- RATE_LIMIT_SECRET : clé HMAC aléatoire ;
- EMAIL_ENCRYPTION_KEY : clé AES-GCM v1, aléatoire de 32 octets ;
- EMAIL_ENCRYPTION_KEY_V2 : nouvelle clé v2, ajoutée comme secret uniquement lors d'une rotation ;
- TURNSTILE_SECRET : clé secrète Turnstile ;
- BREVO_API_KEY : clé API Brevo à portée limitée à l'e-mail transactionnel.

Variables Preview actuellement configurées :
- CORS_ORIGIN : origine exacte de Pages Preview ;
- PUBLIC_SITE_URL : URL publique de Pages Preview ;
- FROM_NAME : nom d'expéditeur ;
- FROM_EMAIL : adresse d'expéditeur vérifiée chez Brevo ;
- ADMIN_NOTIFICATION_EMAIL : boîte de réception des alertes administrateur.
- EMAIL_ENCRYPTION_KEY_VERSION : variable de version active (1 actuellement).

Point de confidentialité à traiter avant production : l'adresse ADMIN_NOTIFICATION_EMAIL est actuellement une variable non chiffrée dans la configuration Preview. Prévoir de la stocker comme secret Worker et de retirer toute valeur privée des fichiers suivis par Git.

## 5. Générer localement les clés et le hash administrateur

Pour générer les clés aléatoires :

    node scripts/create-secrets.mjs

Copiez les valeurs directement dans les champs Secret de Cloudflare pour le Worker Preview. Ne les envoyez jamais dans une conversation.

Pour générer le hash du mot de passe, PowerShell peut lancer le script Node comme suit :

    $env:CLICKTEAM_ADMIN_PASSWORD = Read-Host "Mot de passe administrateur (14 caractères minimum)"
    node scripts/create-admin-hash.mjs
    Remove-Item Env:CLICKTEAM_ADMIN_PASSWORD

Copiez le hash affiché et remplacez uniquement le secret ADMIN_PASSWORD_HASH du Worker Preview. Ne partagez ni le mot de passe ni le hash. Le paramètre PBKDF2 actuel est de 100 000 itérations ; il doit rester synchronisé avec le vérificateur Worker et fait l'objet d'une recommandation de renforcement dans l'audit sécurité. Ne pas augmenter cette valeur sans mesure du temps CPU et test dans le véritable runtime/plan Workers. OWASP recommande 600 000 itérations pour PBKDF2-HMAC-SHA256. Cloudflare documente que node:crypto est disponible à cette date de compatibilité, mais Argon2 natif n'est pas pris en charge ; le plan Free est limité à 10 ms de CPU par requête et 128 Mo par isolate. Évaluer une protection Cloudflare Access avec MFA et/ou une approche compatible et mesurée avant production.

## 6. Turnstile

La clé publique (site key) est dans forum/config.js. Elle n'est pas secrète. Le secret Turnstile est uniquement dans les secrets du Worker. Le widget actuel autorise les hôtes Preview et GitHub Pages de production ; la validation serveur vérifie le hostname et l'action forum_question.

Les expirations et erreurs de jeton désactivent maintenant le bouton de publication jusqu'à une nouvelle validation.

## 7. Notifications Brevo

Le Worker utilise l'API REST transactionnelle de Brevo. Il n'utilise pas de clé SMTP. La clé API Preview est limitée aux e-mails transactionnels et possède une échéance courte ; vérifier sa date d'expiration avant de refaire des essais.

La rotation des clés est décrite dans KEY-ROTATION.md. La version active reste v1 tant que la nouvelle clé n'a pas été ajoutée comme secret et que la variable EMAIL_ENCRYPTION_KEY_VERSION n'a pas été passée à 2. Le Cron ré-encrypte ensuite jusqu'à dix contacts par exécution en conservant la v1 pour les anciens enregistrements.
 
Le traitement des notifications est lancé par un Cron Preview toutes les cinq minutes. Les notifications administrateur et visiteur ont été testées avec succès sur la prévisualisation. Les e-mails de test doivent être supprimés de D1 à la fin de l'audit.

Le mécanisme de file d'attente retente les envois échoués jusqu'à cinq fois. Il est de type at least once : si Brevo accepte un message mais que le Worker s'arrête avant d'enregistrer l'état envoyé dans D1, une nouvelle tentative peut produire un doublon. Ce cas doit rester documenté et faire l'objet d'un test contrôlé.

Délivrabilité : l'expéditeur Gmail est vérifié dans Brevo, mais DKIM/DMARC présentent des avertissements. Avant l'ouverture publique, privilégier une adresse sur un domaine contrôlé et authentifier ce domaine (SPF/DKIM/DMARC).

## 8. Vérifications avant toute évolution

- Vérifier le nom du Worker et le fichier Wrangler avant une commande.
- Garder les journaux d'observabilité persistants désactivés, sauf décision documentée.
- Ne pas afficher, transmettre ou journaliser l'adresse e-mail en clair.
- Garder les textes visiteurs rendus comme texte brut.
- Vérifier les autorisations Bearer sur chaque route d'administration.
- Tester la création, la réponse, le masquage, le rétablissement, la suppression et les notifications.
- Vérifier les versions mobiles dans un vrai navigateur/téléphone.
- Ne jamais inclure les données de test ou secrets dans les captures ou documents publics.

## 9. Conditions de mise en production

La mise en production fera l'objet d'une procédure distincte et d'un plan de retour arrière. Avant toute intervention :
1. finaliser les mentions légales et la politique de confidentialité ;
2. définir les durées de conservation des sujets et adresses ;
3. renforcer et valider la méthode de hachage du mot de passe ;
4. sécuriser l'expéditeur Brevo avec un domaine authentifié ;
5. réaliser les tests de sécurité, d'accessibilité et mobile ;
6. examiner les changements du site et du forum fichier par fichier ;
7. obtenir l'accord explicite du propriétaire avant toute modification de main, du Worker réel ou de la D1 de production.

La prévisualisation reste l'environnement de référence pour les prochaines évolutions.
