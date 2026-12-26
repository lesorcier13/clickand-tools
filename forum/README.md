# Espace public de questions-réponses Click&Team

> État actuel : le forum fonctionne sur l'environnement isolé de prévisualisation. La mise en production publique n'est pas autorisée et n'a pas été effectuée dans le cadre de ce chantier.

## Fonctionnement

- Chaque nouvelle question crée un sujet public possédant une URL propre.
- Le nom public de l'auteur est toujours **Visiteur**.
- Les réponses officielles sont publiées dans le même sujet sous **Click&Team**.
- L'adresse e-mail est facultative, privée et utilisée uniquement pour notifier le visiteur d'une réponse, après consentement distinct.
- Sans adresse e-mail, le visiteur retrouve la discussion à partir de son URL publique.
- Les visiteurs n'ont pas besoin de créer un compte.
- L'administration est séparée de l'espace public et protégée par une session serveur.

## Environnements

| Élément | Prévisualisation | Production |
|---|---|---|
| Site | https://clickteam-preview.pages.dev | https://lesorcier13.github.io/clickand-tools/ |
| Worker | clickteam-forum-api-preview | clickteam-forum-api |
| D1 | clickteam-forum-preview | clickteam-forum |
| Branche | preview/forum-backend-corrections | main |

Tous les tests réalisés jusqu'ici ont été effectués sur la prévisualisation. Aucune modification du Worker ou de la base D1 de production n'est incluse dans cette validation.

## Architecture

| Élément | Rôle |
|---|---|
| GitHub Pages / Cloudflare Pages | Pages publiques et interface d'administration |
| Cloudflare Worker | API, contrôles d'accès, validation, logique métier |
| Cloudflare D1 | Sujets, réponses, sessions d'administration et suivi des notifications |
| Cloudflare Turnstile | Protection anti-robot |
| Brevo | Notifications transactionnelles par e-mail |

Le navigateur ne reçoit jamais de liaison directe vers D1. Toutes les lectures et écritures passent par le Worker.

## Protection des données et sécurité

- Les questions et réponses sont publiques après publication.
- L'adresse e-mail facultative est chiffrée côté Worker avec AES-GCM avant son enregistrement dans une table distincte.
- L'API publique et l'administration ne reçoivent jamais l'adresse en clair.
- Le visiteur doit cocher un consentement distinct pour recevoir une notification.
- Les textes utilisateur sont affichés comme texte brut, jamais injectés comme HTML.
- Turnstile est validé côté serveur ; un honeypot et une limitation de fréquence complètent cette protection.
- Les secrets Turnstile, Brevo, session et chiffrement sont conservés dans les secrets Cloudflare, jamais dans le JavaScript public.
- Le jeton d'administration est gardé en mémoire dans le navigateur ; seul son hash est conservé dans D1.
- Les journaux d'observabilité persistants du Worker Preview sont désactivés.

## Tests manuels confirmés sur Preview

- Création d'une question publique et réception côté administration.
- Réponse officielle et affichage public.
- Masquage et restauration d'un sujet.
- Suppression du sujet.
- Notification administrateur à l'arrivée d'une question.
- Notification visiteur après réponse et consentement.
- Chiffrement/déchiffrement de l'adresse e-mail corrigé et testé en environnement Worker réel.

La vérification mobile, les tests négatifs/sécurité avancés et les scénarios de reprise de notification restent à compléter.

## Limites fonctionnelles à traiter avant croissance

- La page publique charge actuellement les 30 sujets de la première page seulement.
- L'administration charge au maximum 100 sujets et ne possède pas encore de pagination.
- La navigation « Réponses » et « Paramètres » de l'administration ne mène pas encore à de véritables modules autonomes.
- Il n'existe pas encore de tableau de suivi des notifications échouées ou en attente.

## Avant la mise en production

Les mentions légales et la politique de confidentialité restent un document de travail. Il faut notamment confirmer le responsable du traitement, les bases légales, les durées de conservation, la procédure d'effacement, les paramètres d'audience et l'authentification de l'expéditeur Brevo.

L'authentification administrateur utilise actuellement PBKDF2-HMAC-SHA256 avec 100 000 itérations ; ce niveau est inférieur à la recommandation OWASP actuelle et doit être renforcé ou remplacé après validation de compatibilité Workers.

La mise en production nécessite une revue fichier par fichier, un plan de retour arrière et une autorisation explicite. Ne pas fusionner toute la branche de prévisualisation vers main sans cette revue.
