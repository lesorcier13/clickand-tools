# Revue de sécurité — forum Click&Team

> Revue du code de la branche preview/forum-backend-corrections et des essais CI disponibles au 27 décembre 2026. Cette revue ne certifie pas l'environnement Cloudflare réel et ne constitue pas un audit d'intrusion externe. La production n'a pas été modifiée.

## 1. Résumé exécutif

Le socle technique est cohérent pour une prévisualisation contrôlée :
- accès administrateur par session Bearer, avec jeton aléatoire conservé en mémoire et seul hash SHA-256 en D1 ;
- limitation des tentatives de connexion et des publications ;
- contrôle CORS exact et vérification de l'origine pour les mutations ;
- Turnstile vérifié côté serveur, honeypot, limites de taille ;
- adresse e-mail chiffrée avec AES-256-GCM et associée au public_id du sujet ;
- séparation des données publiques et privées ;
- file de notification avec tentatives limitées ;
- affichage des textes visiteurs comme texte brut ;
- bandeau public permanent indiquant l'environnement de prévisualisation, avec traductions FR/EN ;
- chargement Turnstile avec messages de défaut explicites et blocage de la publication tant qu'aucun jeton valide n'est reçu ;
- bouton de publication grisé/désactivé par défaut, activé seulement après validation des champs et consentements requis ;
- journaux persistants Worker désactivés dans la configuration Preview.

L'exécution GitHub Actions n°63 sur le commit c20e2d279e109af5a4cad4b8eca3a627b4f620a0 a validé 34 tests automatisés, tous réussis, ainsi qu'un test SQLite de migration D1/suppressions en cascade. L'exécution GitHub Actions n°66 sur le commit 566d647ee7b804ac20433764865fd3e398fa23c8 s'est également terminée avec succès. Ces tests sont unitaires/intégration simulée et ne remplacent pas une revue D1 Cloudflare réelle, un test navigateur ou un test d'intrusion.

## 2. Contrôles vérifiés

| Contrôle | État observé |
|---|---|
| CORS exact | Testé ; origines non autorisées refusées |
| Mutations sans origine approuvée | Refusées |
| Route admin sans Bearer | HTTP 401 testé |
| Mot de passe inférieur à 14 caractères | Refusé côté Worker, même sans JavaScript ; testé |
| Mauvais mot de passe | Refusé, aucune session créée |
| Session | Jeton aléatoire ; seul SHA-256 stocké en D1 |
| Révocation à la déconnexion | Testée |
| Session expirée | Refusée en test |
| Limitation des connexions admin | 6 tentatives par fenêtre de 15 minutes ; testée |
| Limitation des publications | HTTP 429 testé |
| Turnstile | Hôte et action vérifiés côté Worker ; refus des jetons absents et hôtes non autorisés testé |
| Honeypot | Testé |
| Consentement publication publique | Booléen exigé côté Worker ; contournement direct corrigé |
| Consentement notification | Adresse fournie sans consentement refusée côté Worker |
| Données privées API | E-mail absent des réponses publiques/admin ; testé |\n| Effacement contact privé | Route admin authentifiée ; supprime le contact chiffré et annule les notifications visiteur pending/processing ; tests ajoutés |
| AES-GCM | Chiffrement, déchiffrement, altération et liaison AAD public_id testés |
| Rotation AES v1/v2 | Migration réelle Preview vérifiée : 2 contacts en v2, 0 en v1 lors du dernier contrôle D1 ; secret v1 conservé pour le retour arrière |
| Notification Brevo | Échec temporaire remis en file et cinquième échec terminal testés ; réception réelle des notifications de nouvelle question et de réponse vérifiée après migration v2 |
| Suppression en cascade | Migration SQLite testée pour contacts, réponses et travaux de notification |
| XSS | Les clients n'utilisent pas innerHTML, outerHTML, insertAdjacentHTML, document.write, eval ou new Function ; garde-fou CI |
| En-têtes HTTP | En-têtes de sécurité et CSP report-only configurés pour Preview ; vérification navigateur encore requise |

## 3. Points à risque avant Production

### Élevé — hachage du mot de passe administrateur
Le Worker utilise PBKDF2-HMAC-SHA256 à 100 000 itérations. C'est inférieur à la recommandation OWASP de 600 000 itérations pour PBKDF2-HMAC-SHA256. Le test historique à 210 000 itérations provoquait une erreur WebCrypto dans le runtime Workers utilisé. Augmenter le coût sans mesurer le temps CPU sur le vrai plan Cloudflare pourrait rendre la connexion indisponible.

Décision recommandée avant Production :
- évaluer Cloudflare Access avec MFA ou un modèle d'accès administrateur protégé supplémentaire ;
- mesurer les alternatives KDF dans le vrai runtime et sur le vrai plan ;
- ne modifier le hash actuel qu'après validation du coût et plan de migration.

Argon2 n'est pas disponible comme API native dans Workers selon la documentation Node.js compatibility consultée ; une implémentation WASM devrait être mesurée dans les limites CPU/mémoire du plan.

### Élevé — paramètres et secrets d'administration
ADMIN_NOTIFICATION_EMAIL est encore une variable runtime en clair dans wrangler.preview.toml, fichier présent dans un dépôt public. L'adresse est déjà utilisée publiquement comme contact du site, mais elle ne devrait pas être répétée dans une configuration technique versionnée. La déplacer vers un secret Worker avant Production.

Les secrets Preview ne doivent jamais être réutilisés en Production. Le mot de passe/hash administrateur, la clé HMAC, la clé AES-GCM, le secret Turnstile et la clé Brevo doivent être propres à chaque environnement.

### Élevé — confidentialité et conservation
Les sujets et réponses publics restent stockés jusqu'à suppression par l'administration. Les adresses e-mail privées sont supprimées automatiquement après 365 jours sans activité significative sur le sujet. L'activité significative correspond à la création du sujet ou à une réponse de Click&Team ; un changement de statut administratif ne remet pas le délai à zéro. Cette règle est implémentée dans le Worker Preview et sa migration D1 est appliquée. La politique de confidentialité reste à finaliser et à vérifier avant publication.

Une route d'administration authentifiée permet désormais de supprimer l'adresse privée sans supprimer la discussion publique ; les notifications visiteur en attente/en cours sont annulées avant l'effacement. Une notification déjà prise en charge par Brevo peut toutefois être en vol et ne peut pas être rappelée. Il n'existe pas encore de parcours autonome permettant au visiteur de demander directement cet effacement.

L'accord de publication publique est désormais obligatoire côté Worker, mais son horodatage et la version exacte du texte accepté ne sont pas stockés séparément. Évaluer une migration D1 de preuve de consentement si le fondement juridique choisi l'exige.

### Moyen — rotation des clés
La rotation Preview v1 vers v2 a été exécutée et vérifiée le 27 décembre 2026 :
- secret Worker Preview EMAIL_ENCRYPTION_KEY_V2 créé ;
- EMAIL_ENCRYPTION_KEY_VERSION passé à 2 dans wrangler.preview.toml et Worker Preview déployé ;
- dernier comptage D1 Cloudflare Preview communiqué : 2 contacts en version 2 et aucun contact restant en version 1 ;
- notifications réelles de nouvelle question et de réponse reçues après la migration.

Conserver néanmoins le secret v1 dans le Worker Preview pendant la période de validation et de retour arrière ; ne pas le supprimer sur la seule base du comptage D1. La clé Production devra faire l'objet d'une rotation indépendante, sans réutiliser les secrets Preview.

### Moyen — notification au moins une fois
Le traitement est de type at-least-once. Si Brevo accepte un message mais que le Worker s'arrête avant l'enregistrement de l'état sent dans D1, la reprise peut produire un doublon. Les erreurs temporaires sont retentées jusqu'à cinq fois ; la cinquième tentative devient failed. Les échecs sont purgés après 90 jours.

Prévoir une idempotence plus forte ou documenter clairement le risque de doublon et une procédure de surveillance.

### Moyen — en-têtes CSP
Le forum Preview dispose d'une Content-Security-Policy-Report-Only qui autorise les ressources nécessaires connues (Worker Preview, Turnstile, Google Fonts). Elle ne bloque pas encore les ressources ; il faut vérifier les violations dans un navigateur avant d'envisager une CSP appliquée. La configuration Production devra utiliser l'origine Worker de Production, pas celle du Preview.

## 4. Données et architecture

- Les questions et réponses sont publiques immédiatement après validation.
- L'auteur public est toujours « Visiteur ».
- Les adresses facultatives sont conservées dans private_contacts et chiffrées avant écriture ; elles sont supprimées après 365 jours sans activité significative sur le sujet.
- L'API publique et l'administration ne reçoivent qu'un booléen indiquant si une notification est activée.
- Le texte est rendu via textContent et éléments DOM, pas par injection HTML.
- L'adresse IP brute n'est pas écrite dans la base par le code applicatif ; une empreinte HMAC sert aux limites de fréquence. Cloudflare/Turnstile traitent néanmoins des signaux techniques selon leurs politiques.
- Les sessions expirent après huit heures ; rate_limits et sessions expirées sont nettoyés par le Cron.
- Les travaux sent/failed sont supprimés après 90 jours.
- Les listes publiques sont limitées à 30 sujets par page ; l'interface ne charge actuellement que la première page.
- L'administration charge au maximum 100 sujets.

## 5. Éléments non vérifiés dans les comptes / navigateurs

- Juridiction exacte de la D1 de Production.
- Présence réelle des secrets et bindings attendus sur le Worker Production.
- Vérification des headers effectivement servis par Cloudflare Pages Preview.
- Violations CSP dans la console navigateur après déploiement.
- Test mobile réel et audit d'accessibilité.
- D1 distante Preview : l'application des migrations 0001 et 0002 est confirmée ; la suppression en cascade a été testée en SQLite dans CI, mais reste à vérifier directement sur D1 Cloudflare distante.
- Exécution locale de `node --test test/*.test.mjs` après synchronisation de la branche : 36 tests réussis, 0 échec ; ce résultat local ne constitue pas un résultat CI.
- Reprise Brevo en cas d'interruption exactement après acceptation fournisseur et avant l'écriture du statut envoyé.
- Rotation réelle de clé en Production.
- Configuration effective de GoatCounter et choix juridique sur les cookies/traceurs.
- Vérification en direct du déploiement Pages/Worker Preview : déploiement Worker Preview confirmé par la console Cloudflare ; le déploiement Pages reste à vérifier.

## 6. Dépôt public et recherche de secrets

Le dépôt GitHub est public. Des recherches ciblées sur des noms/empreintes de clés usuelles (BREVO_API_KEY, TURNSTILE_SECRET, EMAIL_ENCRYPTION_KEY, clés privées PEM, préfixes API courants) n'ont pas renvoyé de correspondance. Ces recherches GitHub indiquaient cependant des résultats incomplets ; elles ne remplacent pas un scan secret complet de l'historique Git. L'adresse d'expédition/notification présente dans wrangler.preview.toml est une donnée de contact en clair, à déplacer hors du fichier technique.

## 7. Feu vert Production

**Pas de feu vert pour l'instant.** Les tests de code sont bons, mais il reste :
1. la décision de renforcement de l'authentification administrateur ;
2. le secret ADMIN_NOTIFICATION_EMAIL ;
3. l'achèvement des mentions légales et de la politique ;
4. les durées, preuves et procédures de retrait/effacement ;
5. la vérification des ressources réelles Cloudflare et Brevo Production ;
6. les tests navigateur/mobile/accessibilité ;
7. la revue sélective de chaque fichier destiné au site principal.

Aucune modification de main, du Worker Production ou de la D1 Production n'a été effectuée dans cette revue.


## Mise à jour du 27 décembre 2026 — validation opérationnelle Preview

- La rotation AES-GCM v1 vers v2 est terminée dans la D1 Preview : le dernier comptage communiqué indique 2 contacts en v2 et 0 en v1.
- Après cette migration, les notifications réelles de nouvelle question et de réponse ont été reçues.
- La documentation de rotation a été mise à jour ; CI #68 a réussi sur le commit 4602c410cc704cf52f4c272699e1ee0df7ef1e20.
- Le secret v1 doit rester disponible dans Preview pendant la période de retour arrière.
- Le déplacement de ADMIN_NOTIFICATION_EMAIL hors de wrangler.preview.toml reste en attente : le secret Worker doit être créé et vérifié avant de retirer la variable versionnée.
- La politique de confidentialité reste un document de travail non prêt à publier. La règle de conservation des adresses privées est définie et implémentée (365 jours sans activité significative) ; la durée de conservation des sujets et réponses publics, ainsi que les modalités de retrait et d'effacement, restent à formaliser.


## Mise à jour du 27 décembre 2026 — rétention des adresses e-mail privées

- Règle approuvée : suppression automatique de l'adresse privée après 12 mois sans activité significative sur le sujet.
- L'activité significative est la création du sujet ou la publication d'une réponse par Click&Team. Un changement de statut administratif ne remet pas le compteur à zéro.
- Migration D1 0002_private_contact_retention.sql ajoutant private_contacts.last_activity_at et initialisant les contacts existants à partir de la création du sujet ou de la réponse la plus récente.
- Le Worker met à jour last_activity_at lors d'une réponse et supprime les contacts dont la date est antérieure ou égale à 365 jours ; les notifications visiteur en attente/en cours associées sont annulées avant la suppression du contact.
- Les tâches planifiées sont ordonnées : traitement des notifications, nettoyage/rétention, puis rotation des clés.
- Tests automatisés de rétention ajoutés. CI #72 a réussi sur le commit 8bcb53bc20b0fb02d6af9e982e542e2a66e74c68.
- Migration 0002 appliquée à la D1 Preview ; la présence de la colonne `last_activity_at` et son initialisation ont été vérifiées dans la console. Le nettoyage automatique est couvert par les tests automatisés ; son comportement sur un jeu de test isolé dans la D1 distante reste à vérifier. Aucun déploiement Production ni changement D1 Production.
- La page de confidentialité Preview a été actualisée avec la règle des 12 mois ; elle reste un brouillon non prêt à publier tant que les autres mentions et procédures ne sont pas validées.


## Mise à jour du 27 décembre 2026 — effacement manuel d'un contact privé

- Ajout sur Preview d'une route DELETE admin authentifiée pour effacer le contact privé d'un sujet sans supprimer la question ni les réponses publiques.
- Les notifications visiteur en attente ou en cours sont supprimées avant le contact privé. Une notification déjà transmise à Brevo ne peut pas être rappelée.
- L'administration affiche un bouton dédié uniquement lorsqu'un contact privé existe ; une confirmation explique que la discussion publique est conservée.
- Aucun e-mail, identifiant de destinataire ni contenu privé n'est renvoyé par cette route.
- CI #87 sur le commit 017125358ed70a7f2597d8288ec22bd5d4651391 : 42 tests réussis, 0 échec ; contrôle SQLite des migrations et suppressions en cascade réussi.
- Modification limitée à la branche Preview ; aucun déploiement Cloudflare n'est revendiqué et aucune modification Production/main.
