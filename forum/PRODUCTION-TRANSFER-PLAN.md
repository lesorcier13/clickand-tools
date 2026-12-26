# Plan de transfert sélectif du forum Click&Team vers la production

> Document de préparation uniquement. Aucun transfert, merge, déploiement, changement de secret ou modification de D1 Production n'est autorisé par ce plan.

## 1. État de la comparaison

La branche preview/forum-backend-corrections est 156 commits devant main et présente 43 fichiers différents. Il ne faut pas effectuer de merge global.

La branche contient à la fois :
- le nouveau forum ;
- ses tests et sa documentation ;
- des changements de marque et de contenu du site principal ;
- des changements de politique de confidentialité, robots, sitemap et styles ;
- des configurations Wrangler preview et production.

Le site actuellement en production conserve sa marque et ses informations commerciales existantes. La branche Preview contient plusieurs changements de présentation/prix/essais et de compatibilité qui ne doivent pas être transférés par défaut avec le forum.

## 2. Périmètre du forum à transférer après validation

### Interface publique
- forum/questions.html
- forum/forum-live.js
- forum/forum.js
- forum/forum.css
- forum/config.js — créer une version Production dédiée ; ne jamais copier l'URL Worker Preview.
- éventuellement forum/admin.html et forum/admin-live.js, avec protection d'accès renforcée.
- forum/admin.css

### API Worker
- forum/worker/src/index.js
- forum/worker/src/email-crypto.js
- forum/worker/migrations/0001_initial.sql
- forum/worker/package.json
- scripts et tests de validation.

La configuration Worker Production doit être relue et gérée indépendamment. Ne pas utiliser wrangler.preview.toml pour Production. Ne pas lancer une commande npm qui ne précise pas explicitement la configuration attendue.

### Documentation
- forum/API.md
- forum/DEPLOYMENT-CHECKLIST.md
- forum/LEGAL-REVIEW.md
- forum/README.md
- forum/worker/SETUP.md
- forum/worker/README.md
- forum/worker/KEY-ROTATION.md

Les documents de travail juridique ne doivent pas être publiés comme des mentions définitives.

## 3. Intégration dans le site principal

La branche Preview a modifié largement index.html, script.js et style.css. Elle a notamment :
- changé la marque affichée de Click& à Click&Team ;
- modifié des textes produit, essais, compatibilités et sections marketing ;
- modifié les styles généraux du site ;
- ajouté une section d'échange et un lien vers forum/questions.html.

Pour préserver la page commerciale validée, ne pas remplacer intégralement ces trois fichiers.

Le transfert devra reprendre uniquement :
- le lien de navigation vers la section d'échange si souhaité ;
- le bloc de présentation « Poser une question » contenant le lien vers forum/questions.html ;
- les traductions FR/EN strictement nécessaires ;
- les règles CSS spécifiques à cette section, sans écraser les styles produit actuels.

Les informations de prix, de durée d'essai, de compatibilité et le branding ne sont pas inclus dans le périmètre forum.

## 4. Configuration Production à confirmer

Worker attendu : clickteam-forum-api
D1 attendue : clickteam-forum
D1 database_id connu dans le dépôt Preview : 53de4246-1a73-4e53-82bb-388ed39fc685
Origine du site : https://lesorcier13.github.io
URL publique des discussions : https://lesorcier13.github.io/clickand-tools/
Cron souhaité : */5 * * * *

À vérifier avant toute commande :
- la D1 de production existe, contient ou non des données et ses tables sont compatibles avec la migration ;
- la juridiction réelle de cette D1 (la juridiction EU de la Preview ne prouve pas celle de la Production) ;
- la sauvegarde et le plan de retour arrière ;
- CORS exact ;
- URL publique exacte ;
- migrations nécessaires, sans réinitialiser ni écraser les données ;
- bindings et secrets propres à Production.

## 5. Secrets Production — jamais copiés depuis Preview

Secrets à confirmer/créer dans le Worker Production :
- ADMIN_PASSWORD_HASH (hash distinct, mot de passe administrateur de production) ;
- RATE_LIMIT_SECRET (clé aléatoire indépendante) ;
- EMAIL_ENCRYPTION_KEY (clé aléatoire indépendante ; ne jamais réutiliser celle de Preview) ;
- TURNSTILE_SECRET (secret du widget Production choisi) ;
- BREVO_API_KEY (clé API dédiée à la Production) ;
- ADMIN_NOTIFICATION_EMAIL (secret Worker, et non variable en clair).

Autres paramètres :
- EMAIL_ENCRYPTION_KEY_VERSION = 1 au départ ;
- FROM_EMAIL doit être une adresse sur domaine contrôlé et authentifié ;
- FROM_NAME = Click&Team ;
- CORS_ORIGIN = https://lesorcier13.github.io ;
- PUBLIC_SITE_URL = https://lesorcier13.github.io/clickand-tools/.

Ne jamais réutiliser les valeurs de secret du Preview. La rotation v1/v2 doit être organisée séparément dans chaque environnement.

## 6. Turnstile, Brevo et délivrabilité

- Vérifier le domaine autorisé dans le widget Turnstile Production.
- Vérifier le hostname et l'action forum_question côté Worker.
- Préférer un widget de Production séparé du widget Preview pour isoler les clés.
- Vérifier une adresse d'expédition Brevo sur un domaine contrôlé.
- Configurer et valider SPF, DKIM et DMARC.
- Créer une clé API Brevo à portée limitée aux e-mails transactionnels.
- Déplacer l'adresse de notification administrateur dans un secret Worker.
- Faire un test de fumée après autorisation, sur un compte/adresse de test et sans donnée personnelle de visiteur.

L'adresse Gmail utilisée dans les essais Preview et sa clé API ne doivent pas être copiées par défaut en Production.

## 7. Politique de confidentialité et mentions légales

La page privacy.html de la branche est un document de travail marqué « DOCUMENT NON PRÊT À PUBLIER ». Elle contient des champs d'éditeur non renseignés et des durées/bases légales à arbitrer.

Avant publication, il faudra confirmer :
- statut professionnel ou non professionnel de l'éditeur ;
- identité/coordonnées à publier ou régime d'anonymat éventuel prévu par la LCEN ;
- directeur de publication et hébergeur ;
- responsable du traitement et coordonnées de contact ;
- base légale de chaque finalité ;
- durées de conservation appliquées en pratique ;
- droits et procédure de retrait/suppression ;
- configuration réelle de GoatCounter et nécessité d'un consentement ;
- traitements fournisseurs et éventuels transferts.

Ne pas publier le fichier privacy.html tant que ces champs et la procédure effective ne sont pas validés. Ne pas ajouter la page brouillon au sitemap public.

## 8. Sécurité et conditions de feu vert

- [ ] Choisir/valider la protection administrateur renforcée ou la solution de hachage mesurée compatible avec le plan Workers réel.
- [ ] Ajouter et vérifier EMAIL_ENCRYPTION_KEY_V2 séparément en Production avant toute rotation.
- [ ] Déplacer ADMIN_NOTIFICATION_EMAIL vers un secret.
- [ ] Exécuter les tests API, D1, CORS, Turnstile, consentement et notification sur Preview après les dernières modifications.
- [ ] Vérifier les en-têtes réellement servis et les violations CSP report-only.
- [ ] Tester sur mobile réel et réaliser l'audit d'accessibilité.
- [ ] Nettoyer le sujet de test Preview et les secrets temporaires inutilisés.
- [ ] Examiner fichier par fichier les changements repris du site principal.
- [ ] Préparer sauvegarde, rollback et ordre des opérations D1/Worker/Pages.
- [ ] Obtenir l'accord explicite du propriétaire avant toute modification de main ou toute publication publique.

## 9. Ordre de déploiement à utiliser après autorisation

1. Sauvegarder la D1 Production et vérifier sa juridiction.
2. Appliquer, après examen, la migration nécessaire sans écraser les données existantes.
3. Configurer les secrets Production dédiés.
4. Déployer le Worker Production avec wrangler.toml explicitement, dans une fenêtre contrôlée.
5. Vérifier /api/health et les contrôles CORS.
6. Publier les fichiers forum sélectionnés et une config.js Production.
7. Intégrer le lien d'accès dans le site principal sans remplacer les textes marketing existants.
8. Tester question publique, refus consentement, Turnstile, notifications admin/visiteur, masquage, restauration, suppression.
9. Surveiller les premières exécutions et les notifications.
10. Conserver une possibilité de rollback à chaque étape.

Ce plan ne constitue pas une autorisation de mise en production.
