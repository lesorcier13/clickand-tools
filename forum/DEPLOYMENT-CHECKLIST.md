# Audit et préparation de mise en production — Click&Team

> État arrêté après les tests sur la prévisualisation. La mise en production n'est ni autorisée ni réalisée. Les cases [x] correspondent à des éléments vérifiés par le code ou par les essais manuels Preview ; [ ] indique un travail restant.

## Infrastructure Preview opérationnelle

- [x] Site Cloudflare Pages isolé : clickteam-preview.pages.dev.
- [x] Worker Preview distinct : clickteam-forum-api-preview.
- [x] D1 Preview distinct : clickteam-forum-preview, juridiction EU.
- [x] Migration initiale appliquée.
- [x] Liaison Worker-D1 vérifiée.
- [x] CORS limité à l'origine Pages Preview.
- [x] Secrets d'administration, HMAC, chiffrement et Turnstile présents dans Cloudflare.
- [x] Brevo API REST configurée sur le Worker Preview.
- [x] Cron Preview toutes les cinq minutes ; journaux persistants Worker désactivés.
- [x] Commandes npm par défaut modifiées pour cibler explicitement Preview.

## Parcours fonctionnels validés manuellement

- [x] Création d'une question publique avec Turnstile.
- [x] Affichage de la question dans le tableau de bord administrateur.
- [x] Connexion administrateur et session protégée.
- [x] Rédaction et publication d'une réponse officielle.
- [x] Affichage de la réponse sur la page publique.
- [x] Masquage d'un sujet et disparition du flux public.
- [x] Rétablissement d'un sujet masqué.
- [x] Suppression d'un sujet de test.
- [x] Notification administrateur par Brevo à l'arrivée d'une question.
- [x] Notification visiteur après réponse et consentement.
- [x] Correction de la récupération des champs e-mail chiffrés avant déchiffrement.
- [x] Adresse e-mail absente de l'interface d'administration et du flux public.
- [x] Textes utilisateur rendus comme texte brut côté navigateur.

## Correctifs récents sur la branche Preview

- [x] Correction des noms de colonnes e-mail utilisés par le traitement des notifications visiteur.
- [x] Mise à jour immédiate du compteur admin après suppression, même lorsque la liste devient vide.
- [x] Désactivation du bouton d'envoi après expiration ou erreur du jeton Turnstile.
- [x] Commentaire du format PBKDF2 aligné sur 100 000 itérations.

## Tests techniques et sécurité encore à réaliser

- [ ] Exécuter npm run check après installation des dépendances sur un environnement local.
- [ ] Tests automatisés des routes API et de leurs codes HTTP.
- [ ] Vérifier toutes les routes admin sans jeton, avec jeton invalide, expiré et révoqué.
- [ ] Tests négatifs Turnstile, honeypot et limites de fréquence.
- [ ] Tests XSS/HTML, caractères spéciaux, longues chaînes et charge maximale.
- [ ] Tests d'échec Brevo, reprises, cinq tentatives et scénario de doublon.
- [ ] Vérifier les notifications lorsque l'adresse est absente ou sans consentement.
- [ ] Vérifier les suppressions en cascade dans la D1 distante Preview.
- [ ] Contrôle des en-têtes HTTP de sécurité et politique CSP adaptée au véritable hébergeur HTML.
- [ ] Test d'affichage mobile réel (petits écrans) sur page publique et administration.
- [ ] Vérification d'accessibilité clavier, focus, contrastes et lecteur d'écran.
- [ ] Vérifier les filtres et le comportement avec plus de 30 sujets publics / plus de 100 sujets administrateur.

## Sécurité à renforcer avant production

- [ ] Remplacer ou renforcer PBKDF2-HMAC-SHA256 à 100 000 itérations, inférieur au niveau recommandé par OWASP ; choisir une solution compatible Workers et la tester avant migration du hash.
- [ ] Retirer les diagnostics temporaires de vérification du mot de passe une fois l'audit terminé.
- [ ] Déplacer ADMIN_NOTIFICATION_EMAIL d'une variable non chiffrée vers un secret Worker ; retirer l'adresse privée des fichiers suivis par Git.
- [ ] Prévoir une rotation versionnée de EMAIL_ENCRYPTION_KEY : la colonne encryption_key_version existe, mais le code actuel ne gère qu'une seule clé et ne sait pas réencrypter les anciens e-mails.
- [ ] Vérifier la juridiction réelle de la D1 de production. La juridiction EU de la base Preview ne prouve pas celle de production ; une juridiction D1 ne peut pas être changée après création.
- [ ] Ajouter des tests automatisés de régression et d'intégration.
- [ ] Définir une procédure sûre de rotation des secrets et du mot de passe administrateur.
- [ ] Prévoir un mécanisme de surveillance des files d'e-mails en échec.

## Limites fonctionnelles à arbitrer

- [ ] Ajouter pagination ou chargement progressif côté public (l'API renvoie 30 sujets par page, mais l'interface ne charge actuellement que la première page).
- [ ] Ajouter pagination/filtres côté admin (l'API renvoie au plus 100 sujets ; pas de pagination admin actuelle).
- [ ] Décider du rôle réel des onglets Réponses et Paramètres de l'administration, qui ne sont pas encore des modules fonctionnels autonomes.
- [ ] Décider si les visiteurs pourront ajouter des messages complémentaires après la question initiale.
- [ ] Décider si les pages de discussions doivent rester noindex,nofollow ou être indexables pour le référencement.

## Confidentialité, mentions légales et délivrabilité — bloquant

- [ ] Compléter l'identité et les coordonnées du responsable de traitement / éditeur.
- [ ] Finaliser les mentions légales adaptées à la situation juridique réelle de l'éditeur et à l'hébergement retenu.
- [ ] Définir et publier les bases légales, finalités, destinataires et durées de conservation.
- [ ] Définir une procédure opérationnelle d'accès/effacement des questions et adresses e-mail.
- [ ] Vérifier la configuration réelle de GoatCounter et sa conformité au régime retenu ; documenter les mesures.
- [ ] Vérifier les informations sur les polices Google Fonts ou envisager leur hébergement local.
- [ ] Authentifier un domaine d'expédition Brevo (SPF/DKIM/DMARC). L'expéditeur Gmail actuel a des avertissements DKIM/DMARC.
- [ ] Vérifier le contenu final des versions FR et EN de la politique de confidentialité.
- [ ] Faire relire les mentions d'information et le dispositif de collecte avant ouverture publique.

## Nettoyage de la prévisualisation

- [ ] Supprimer le sujet de test « Test notifications e-mail » après la fin des vérifications afin de supprimer aussi l'adresse e-mail chiffrée et les réponses associées.
- [ ] Révoquer la clé SMTP Preview créée par erreur si elle n'est utilisée par aucun autre service ; conserver la clé API Preview utilisée par le Worker jusqu'à la fin des tests et ne pas toucher à la clé API de production.

## Préparation de la mise en production — après accord explicite seulement

- [ ] Revue fichier par fichier des différences entre main et la branche Preview ; ne pas fusionner les 109 commits de la branche en bloc.
- [ ] Déterminer le périmètre exact des fichiers du site principal à transférer, séparément des fichiers du forum.
- [ ] Créer une configuration de production distincte, sans reprendre les secrets Preview.
- [ ] Vérifier la sauvegarde et le plan de retour arrière de la D1 de production.
- [ ] Configurer secrets, expéditeur et Cron de production après validation juridique/sécurité.
- [ ] Déployer le Worker de production dans une fenêtre contrôlée.
- [ ] Relier les pages publiques de production à l'API réelle.
- [ ] Effectuer les tests de fumée sur le site réel, sans injecter de données personnelles de visiteurs.
- [ ] Autorisation explicite du propriétaire avant toute modification de main, du Worker réel, de D1 ou du site public.

## Garde-fous

- Aucun secret dans GitHub, le JavaScript public, les captures d'écran ou les conversations.
- Aucun déploiement public sans accord explicite.
- Ne jamais confondre wrangler.preview.toml et wrangler.toml.
- La prévisualisation reste l'environnement de référence pour les prochaines évolutions.
