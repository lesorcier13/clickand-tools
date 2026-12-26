# API — contrat préparatoire

> Les routes Worker sont présentes dans le code source, mais restent non déployées tant que le compte Cloudflare, la base D1 et les secrets ne sont pas configurés.

Base path prévu : `/api`.

## Routes publiques

### `GET /topics`

Retourne une liste paginée des seuls sujets `published`.

Champs publics : identifiant public opaque, outil concerné, catégorie, titre, date de création, date de mise à jour et nombre de réponses. Aucun e-mail, identifiant interne ou champ d'administration n'est renvoyé.

### `GET /topics/:publicId`

Retourne le sujet public et ses réponses officielles. L'identifiant public est généré aléatoirement côté Worker et n'est pas l'identifiant séquentiel D1.

### `POST /topics`

Crée une question publique après validation serveur.

Champs attendus : outil, catégorie, titre, question, jeton Turnstile, champ anti-robot caché, e-mail facultatif et booléen `emailNotificationConsent`.

La case de consentement e-mail est indépendante de l'accord de publication publique. Si une adresse est fournie, le consentement e-mail doit être vrai ; si l'adresse est vide, le consentement doit être faux.

Contrôles prévus :
- limites de taille et validation des champs côté serveur ;
- validation du jeton Turnstile avec Siteverify ;
- contrôle du domaine/hostname et de l'action Turnstile attendus ;
- champ honeypot et limitation de fréquence ;
- génération de l'identifiant public aléatoire côté serveur ;
- chiffrement de l'e-mail avant stockage ;
- enregistrement de l'e-mail uniquement si une adresse valide et le consentement de notification sont présents.

## Routes d'administration

Toutes les routes ci-dessous nécessitent un jeton de session dans l'en-tête `Authorization: Bearer <token>`. Le jeton est aléatoire, limité à huit heures, conservé en mémoire dans le navigateur et stocké sous forme de hash côté serveur. Il n'est jamais enregistré dans `localStorage` ni dans `sessionStorage`.

- `POST /admin/session` — authentification.
- `DELETE /admin/session` — fermeture de session.
- `GET /admin/topics?status=unanswered|all|hidden` — liste des sujets et états de réponse ; `hidden` permet de retrouver les sujets masqués pour les rétablir.
- `GET /admin/topics/:publicId` — détail d'un sujet et historique des réponses.
- `POST /admin/topics/:publicId/replies` — publication d'une réponse Click&Team.
- `PATCH /admin/topics/:publicId` — masquer, rétablir ou supprimer un sujet.

Les vérifications d'autorisation sont faites dans le Worker à chaque requête. Masquer un lien dans l'interface ne constitue jamais une protection.

## Notifications

- À la réception d'une nouvelle question, création d'un travail de notification vers l'adresse d'administration configurée dans un secret Worker.
- Après publication d'une réponse, notification du visiteur uniquement si une adresse e-mail facultative a été fournie avec consentement.
- Brevo est appelé uniquement depuis le Worker ; la clé API n'est jamais transmise au navigateur.
- Les échecs de notification sont tracés sans enregistrer l'adresse e-mail en clair dans les journaux.

## Réponses d'erreur

Les messages visibles restent génériques : données invalides, vérification anti-robot échouée, session expirée, ressource introuvable ou service temporairement indisponible. Aucun secret, contenu d'exception ni détail SQL n'est renvoyé au navigateur.

## Points à tester avant ouverture

- E-mail absent, présent et invalide.
- Jeton Turnstile manquant, expiré, rejoué ou invalide.
- Tentative d'accès aux routes d'administration sans session.
- Réponse Brevo indisponible et reprise d'une notification.
- Titres, questions, réponses et e-mails très longs.
- Caractères accentués, apostrophes, liens et longues chaînes sans espaces.
- Affichage mobile sans débordement horizontal.
