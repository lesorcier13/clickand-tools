# API du forum Click&Team — état de prévisualisation

> Les routes ci-dessous sont implémentées et déployées sur le Worker isolé Preview. Le Worker et la base D1 de production restent séparés et ne sont pas modifiés par les commandes de prévisualisation.

Base path : /api.

## Routes publiques

### GET /topics?page=1

Retourne une page de sujets published (30 sujets par page). Les champs publics sont l'identifiant opaque, l'outil, la catégorie, le titre, les dates et le nombre de réponses. Aucun e-mail, identifiant interne ou champ d'administration n'est renvoyé.

### GET /topics/:publicId

Retourne le sujet public et ses réponses officielles. L'identifiant public est généré aléatoirement côté Worker et n'est pas l'identifiant séquentiel D1.

### POST /topics

Crée une question publique après validation serveur.

Champs attendus : outil, catégorie, titre, question, jeton Turnstile, champ honeypot, e-mail facultatif et booléen emailNotificationConsent.

La case de consentement e-mail est indépendante de l'accord de publication publique. Si une adresse est fournie, le consentement e-mail doit être vrai ; si l'adresse est vide, le consentement doit être faux.

Contrôles :
- tailles et validation des champs côté serveur ;
- validation Turnstile Siteverify avec contrôle du hostname et de l'action ;
- honeypot et limitation de fréquence ;
- génération d'un identifiant public aléatoire ;
- chiffrement AES-GCM de l'e-mail avant stockage ;
- enregistrement de l'e-mail uniquement si une adresse valide et le consentement sont présents.

## Routes d'administration

Toutes les routes suivantes nécessitent un jeton Bearer dans l'en-tête Authorization. Le jeton aléatoire a une durée de vie de huit heures, reste en mémoire dans le navigateur et son hash SHA-256 est stocké côté serveur. Il n'est pas enregistré dans localStorage ni dans sessionStorage.

- POST /admin/session — ouverture de session.
- DELETE /admin/session — fermeture et révocation de session.
- GET /admin/topics?status=all|unanswered|hidden — liste des sujets. La liste admin est actuellement limitée aux 100 sujets les plus récents.
- GET /admin/topics/:publicId — détail d'un sujet et historique des réponses.
- POST /admin/topics/:publicId/replies — publication d'une réponse Click&Team.
- PATCH /admin/topics/:publicId — statut published ou hidden (masquer/rétablir).
- DELETE /admin/topics/:publicId — suppression du sujet et de ses données liées, sous réserve des règles de cascade D1.

Les vérifications d'autorisation sont faites dans le Worker à chaque requête. Masquer un lien dans l'interface ne constitue jamais une protection.

## Notifications

- Une nouvelle question crée un travail de notification vers l'adresse d'administration configurée.
- Une réponse crée un travail de notification visiteur uniquement si une adresse a été fournie avec le consentement requis.
- Brevo est appelé uniquement depuis le Worker ; la clé API n'est jamais transmise au navigateur.
- Les échecs sont suivis dans la file D1 sans enregistrer l'adresse e-mail en clair dans les journaux.
- Le Cron Preview traite la file toutes les cinq minutes ; les traitements échoués peuvent être retentés jusqu'à cinq fois.
- La livraison est de type at least once : une interruption entre l'acceptation Brevo et l'écriture du statut sent peut occasionner un doublon.

## Réponses d'erreur

Les messages visibles restent génériques : données invalides, vérification anti-robot échouée, session expirée, ressource introuvable ou service temporairement indisponible. Aucun secret, contenu d'exception ni détail SQL n'est renvoyé au navigateur.

## Tests encore requis avant production

- accès anonyme/refusé aux routes d'administration et vérification de chaque méthode HTTP ;
- jeton Turnstile manquant, expiré, rejoué ou invalide ;
- e-mail absent, présent, invalide et consentement absent ;
- limites de fréquence et tailles maximales ;
- défaillance Brevo, reprise de file, épuisement des cinq tentatives et risque de doublon ;
- caractères spéciaux, contenu HTML/XSS, longues chaînes et liens ;
- pagination au-delà de 30 discussions publiques et au-delà de 100 discussions administrateur ;
- affichage réel sur téléphone et accessibilité clavier/lecteur d'écran.
