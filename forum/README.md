# Espace public de questions-réponses Click&Team

> Socle technique préparatoire — non déployé, sans connexion à un service réel.

## Objectif fonctionnel validé

- Chaque nouvelle question crée un sujet public possédant une URL propre.
- Le nom public de l'auteur est toujours **Visiteur**.
- Les réponses officielles sont publiées dans le même sujet sous **Click&Team**.
- L'adresse e-mail est facultative, privée et utilisée uniquement pour notifier le visiteur d'une réponse.
- Sans adresse e-mail, le visiteur retrouve la discussion à partir de son URL publique.
- Les visiteurs n'ont pas besoin de créer un compte.
- L'administration est distincte de l'espace public et réservée à l'administrateur.

## Architecture retenue

| Élément | Rôle |
|---|---|
| GitHub Pages | Pages publiques du site et interface web |
| Cloudflare Worker | API, contrôles d'accès, validation, logique métier |
| Cloudflare D1 | Sujets, réponses, sessions d'administration et suivi des notifications |
| Cloudflare Turnstile | Protection anti-robot des publications |
| Brevo | Notifications transactionnelles par e-mail |

Le navigateur ne reçoit jamais de liaison directe vers D1. Toutes les lectures et écritures passent par le Worker.

## Protection des données

- Les données publiques et les coordonnées privées sont conservées dans des tables distinctes.
- L'adresse e-mail est chiffrée côté Worker avec AES-GCM avant son enregistrement. La clé de chiffrement est un secret Cloudflare, jamais une valeur du dépôt.
- Les réponses publiques ne contiennent jamais l'adresse e-mail ni les métadonnées privées.
- Les textes utilisateur sont affichés comme texte brut, jamais injectés comme HTML.
- Les jetons et clés secrètes (Turnstile, Brevo, session, chiffrement) sont stockés uniquement dans les secrets Cloudflare.
- Le jeton Turnstile est validé côté serveur avec Siteverify avant toute publication.
- Une limitation de fréquence côté Worker complète Turnstile. Elle constitue une protection anti-abus, pas une garantie absolue de blocage.

## Règles d'interface

- Aucun débordement horizontal.
- `min-width: 0` sur les éléments flexibles et grilles.
- `overflow-wrap: anywhere` pour les titres, e-mails et longues chaînes.
- Les questions et réponses utilisent des hauteurs adaptatives et conservent les retours à la ligne.
- Les boutons peuvent passer sur plusieurs lignes sur petit écran.
- Vérification obligatoire en largeur mobile et ordinateur avant validation.

## Limites de cette étape

Ce dossier est une préparation technique. Aucun compte Cloudflare ou Brevo n'est connecté, aucune base D1 n'a été créée, aucun Worker n'est déployé et aucun message n'est envoyé. Les interfaces validées restent des maquettes tant que le développement et les tests ne sont pas terminés.

## Étapes de réalisation

1. Valider le modèle de données et les règles de confidentialité.
2. Implémenter le Worker et les contrôles de sécurité.
3. Construire les pages publiques et l'administration sur la branche de prévisualisation.
4. Configurer les services et secrets avec l'administrateur.
5. Tester les scénarios normaux, les erreurs, les tentatives de spam et l'affichage mobile.
6. Présenter une prévisualisation complète.
7. Attendre une autorisation explicite avant toute mise en ligne publique.
