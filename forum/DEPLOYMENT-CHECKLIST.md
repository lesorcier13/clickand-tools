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
- [x] Badge de la page publique corrigé et bandeau permanent « Environnement de prévisualisation » ajouté en français et anglais.
- [x] Tests CI de présence et de traduction du bandeau Preview.
- [x] État de chargement, erreur, expiration et échec du widget Turnstile rendus explicitement ; le bouton reste désactivé sans jeton valide.
- [x] Dernière CI Node 22 : 30 tests réussis, 0 échec.

## Correctifs récents sur la branche Preview

- [x] Correction des noms de colonnes e-mail utilisés par le traitement des notifications visiteur.
- [x] Mise à jour immédiate du compteur admin après suppression, même lorsque la liste devient vide.
- [x] Désactivation du bouton d'envoi après expiration ou erreur du jeton Turnstile.
- [x] Réinitialisation du widget Turnstile après refus anti-robot ou limitation de fréquence.
- [x] Accord de publication publique explicitement contrôlé par le Worker, et pas uniquement par le navigateur.
- [x] Commentaire du format PBKDF2 aligné sur 100 000 itérations.

## Tests techniques et sécurité encore à réaliser

- [x] Ajouter une CI GitHub sur la branche Preview qui exécute npm run check avec Node 22.
- [x] Tests automatisés AES-GCM v1/v2, migration progressive de clés, chiffrement lié au public_id, altération des chiffrés, accès admin non authentifié, refus d'origine CORS et forme des réponses publiques.
- [x] Tester la limite de fréquence des publications publiques (HTTP 429).
- [x] Vérifier le refus des routes admin sans session, le mot de passe erroné, le hash de session stocké en D1, la déconnexion et le refus du jeton révoqué.
- [x] Vérifier le refus d'une session administrateur expirée et la limitation à six tentatives de connexion par fenêtre de quinze minutes.
- [x] Tester le refus Turnstile absent, hostname non autorisé et honeypot rempli.
- [x] Tester les échecs Brevo : remise en file après erreur temporaire et statut failed après la cinquième tentative.
- [x] Dernière CI GitHub : Node 22, 30 tests automatisés, 30 réussis, 0 échec (la dernière exécution après le correctif Turnstile est verte).
- [x] Test SQLite de migration D1 et de suppression en cascade (topics → private_contacts, replies, notification_jobs).
- [x] Plan de transfert sélectif sans merge global ajouté dans forum/PRODUCTION-TRANSFER-PLAN.md.
- [ ] Exécuter npm run check localement dans le même environnement Node/Wrangler que le poste de déploiement.
- [ ] Tester l'expiration réelle d'une session après huit heures dans un navigateur.
- [x] Garde-fou CI contre innerHTML, outerHTML, insertAdjacentHTML, document.write, eval et new Function dans les clients du forum.
- [ ] Tests XSS/HTML dans un vrai navigateur, caractères spéciaux, longues chaînes et charge maximale.
- [ ] Tester le scénario de doublon possible si Brevo accepte un message avant interruption du Worker.
- [ ] Tester le mécanisme de désabonnement/retrait du consentement ; il n'existe pas encore d'API de retrait distincte.
- [ ] Vérifier les notifications lorsque l'adresse est absente ou sans consentement.
- [ ] Vérifier les suppressions en cascade dans la D1 distante Preview (le schéma SQLite local/CI confirme les règles, mais le contrôle direct de la D1 Cloudflare distante reste à faire).
- [x] Ajouter les en-têtes X-Frame-Options, nosniff, Referrer-Policy et Permissions-Policy pour les pages forum Preview.
- [x] Ajouter une CSP report-only limitée au forum Preview pour observer Turnstile, Cloudflare Worker et Google Fonts sans bloquer la page.
- [x] CI statique vérifiant l'absence de sinks HTML dangereux dans les clients du forum.
- [x] Ajouter des tests statiques empêchant l'usage des principaux sinks HTML dangereux dans les clients du forum.
- [ ] Vérifier les en-têtes réellement servis par Cloudflare Pages et corriger les violations CSP observées dans le navigateur.
- [ ] Test d'affichage mobile réel (petits écrans) sur page publique et administration.
- [ ] Vérification d'accessibilité clavier, focus, contrastes et lecteur d'écran.
- [ ] Vérifier les filtres et le comportement avec plus de 30 sujets publics / plus de 100 sujets administrateur.

## Sécurité à renforcer avant production

- [ ] Renforcer la protection administrateur : PBKDF2-HMAC-SHA256 est actuellement à 100 000 itérations, inférieur aux 600 000 recommandées par OWASP. Mesurer le CPU dans le plan Workers réel avant de changer le paramètre ; évaluer Cloudflare Access avec MFA, Argon2id (non natif dans Workers) ou une solution compatible, sans bloquer la connexion existante.
- [x] Retirer les diagnostics temporaires de vérification du mot de passe ; les erreurs ne journalisent plus de stade interne d'authentification.
- [ ] Déplacer ADMIN_NOTIFICATION_EMAIL d'une variable non chiffrée vers un secret Worker ; retirer l'adresse privée des fichiers suivis par Git.
- [x] Implémenter le chiffrement AES-GCM versionné v1/v2, le déchiffrement selon encryption_key_version et la rotation automatique par lots de dix contacts au Cron.
- [x] Ajouter les tests de rotation v1 vers v2, lecture des anciens enregistrements, substitution de sujet et détection de données altérées.
- [ ] Ajouter le secret EMAIL_ENCRYPTION_KEY_V2 dans Cloudflare Preview, passer EMAIL_ENCRYPTION_KEY_VERSION à 2, puis vérifier que tous les contacts sont en version 2 avant de retirer la v1. Le Preview est encore en version 1.
- [ ] Documenter et exécuter une rotation distincte pour chaque environnement ; ne jamais réutiliser les mêmes clés Preview et Production.
- [ ] Vérifier la juridiction réelle de la D1 de production. La juridiction EU de la base Preview ne prouve pas celle de production ; une juridiction D1 ne peut pas être changée après création.
- [x] Ajouter des tests automatisés de régression et d'intégration ciblés ; compléter les cas d'intégration navigateur/D1 réelle avant production.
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
- [ ] Vérifier le contenu final des versions FR et EN de la politique de confidentialité. (Le document de travail détaillé est préparé dans forum/LEGAL-REVIEW.md ; champs éditeur, bases légales et durées restent à confirmer.)
- [ ] Faire relire les mentions d'information et le dispositif de collecte avant ouverture publique.

## Nettoyage de la prévisualisation

- [ ] Supprimer le sujet de test « Test notifications e-mail » après la fin des vérifications afin de supprimer aussi l'adresse e-mail chiffrée et les réponses associées.
- [ ] Révoquer la clé SMTP Preview créée par erreur si elle n'est utilisée par aucun autre service ; conserver la clé API Preview utilisée par le Worker jusqu'à la fin des tests et ne pas toucher à la clé API de production.

## Préparation de la mise en production — après accord explicite seulement

- [ ] Revue fichier par fichier des différences entre main et la branche Preview ; ne pas fusionner toute la branche en bloc.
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
