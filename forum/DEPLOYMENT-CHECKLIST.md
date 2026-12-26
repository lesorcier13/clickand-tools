# Liste de préparation avant mise en service

## Déjà préparé

- [x] Architecture gratuite Cloudflare Workers + D1, Turnstile et Brevo.
- [x] Modèle de données D1 initial.
- [x] Séparation entre contenus publics et e-mails privés.
- [x] Contrat des routes publiques et privées.
- [x] Règle de session d'administration côté serveur.
- [x] Contrôles de validation et de notification documentés.
- [x] Exigences de mise en page : aucun débordement, textes longs et mobile.
- [x] Syntaxe du schéma SQL vérifiée localement avec SQLite.
- [x] Colonne catégorie ajoutée au modèle D1 et aux réponses API.
- [x] Migration D1 nettoyée : pas de modification de `PRAGMA foreign_keys`.
- [x] Consentement distinct et facultatif pour la notification e-mail.
- [x] Honeypot ajouté au formulaire et masqué visuellement.
- [x] Authentification documentée avec jeton Bearer temporaire, hashé en base.
- [x] File de notifications avec réservation atomique, tentatives limitées et récupération des traitements interrompus après 15 minutes.
- [x] Configuration Worker de départ avec journaux d'observabilité persistants désactivés.
- [x] Guide de configuration imposant la création D1 avec juridiction `eu`.

## À réaliser dans la branche de prévisualisation

- [x] Construire la page publique des sujets et le formulaire de démonstration bilingue.
- [x] Construire la maquette du tableau de bord privé d'administration.
- [x] Relier la carte « Poser une question » de l'accueil à l'espace public.
- [x] Prévoir les états « en attente » et « réponse publiée » dans les discussions de démonstration.
- [x] Prévoir le retour à la ligne, les hauteurs adaptatives et les règles responsive.
- [x] Ajouter le client public relié à l'API et à Turnstile, avec mode démonstration tant que l'URL Worker reste vide.
- [x] Ajouter une page d'administration distincte avec connexion Bearer, liste des sujets, réponses et commandes de gestion.
- [x] Isoler le mode réel du script de démonstration pour éviter l'écrasement des sujets après un changement FR/EN.
- [x] Implémenter les routes principales du Worker (source non déployée).
- [x] Vérifier la syntaxe JavaScript du Worker et du formulaire.
- [x] Exécuter la migration et tester les suppressions en cascade dans SQLite local.
- [ ] Renseigner l'URL du Worker et la clé publique Turnstile dans `forum/config.js` après déploiement de développement.
- [ ] Tester les routes HTTP sur un environnement Worker de développement avec D1.
- [ ] Tester le chiffrement/déchiffrement AES-GCM dans l'environnement Worker.
- [ ] Tester Turnstile sur un domaine réel.
- [ ] Tester les notifications Brevo et leur reprise en cas d'échec, y compris le scénario de reprise pouvant produire un doublon si Brevo a accepté l'e-mail avant une interruption.
- [ ] Effectuer les essais de sécurité et d'affichage dans un navigateur sur mobile/ordinateur.

## Configuration à effectuer avec le propriétaire des comptes

Aucune clé secrète ne doit être communiquée dans une conversation ni ajoutée à Git.

- [ ] Compte Cloudflare et espace de déploiement Worker.
- [ ] Base D1 créée et migration appliquée.
- [ ] Clés publique et secrète Turnstile.
- [ ] Secrets Worker : secret d'administration/session, clé de chiffrement, clé API Brevo, adresse de notification administrateur et adresse d'expédition vérifiée.
- [ ] Vérification du nom de domaine et des paramètres DNS nécessaires à l'expédition des e-mails.

## Décisions à finaliser avant ouverture publique

- [ ] Durée de conservation des adresses e-mail privées.
- [ ] Procédure de suppression d'une question et de ses données personnelles.
- [ ] Autoriser ou non les visiteurs à ajouter un message après leur question initiale.
- [ ] Adresse de notification de l'administrateur et adresse d'expédition Brevo.
- [ ] Vérifier et compléter les mentions d'information et la politique de confidentialité.

## Garde-fous de publication

- Aucun déploiement vers le site public sans autorisation explicite.
- Aucun changement sur la branche `main` pendant la phase de développement.
- Les maquettes et données de démonstration doivent être clairement signalées comme fictives.
- Ne jamais inclure de secret, adresse e-mail privée ou vraie donnée de visiteur dans les captures d'écran.
