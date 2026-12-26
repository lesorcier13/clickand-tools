# Revue juridique et confidentialité — Click&Team

> Document de préparation interne. Ce fichier n'est pas un avis juridique et ne doit pas être publié comme une notice achevée. La page privacy.html reste explicitement marquée « document non prêt à publier » tant que les informations et choix ci-dessous ne sont pas confirmés.

## 1. Statut de l'éditeur et mentions légales (bloquant)

Click&Team est un nom de marque, pas une personne morale identifiée dans le dépôt. Le site présente des logiciels, des offres et des liens de téléchargement/achat. Il faut donc déterminer si l'éditeur agit à titre professionnel ou non professionnel pour ce service.

La LCEN distingue :
- l'éditeur personne physique agissant dans le cadre d'une activité professionnelle : informations personnelles et de contact requises, directeur de publication et coordonnées de l'hébergeur ;
- la personne physique éditant à titre non professionnel : possibilité de ne pas rendre publiques certaines données personnelles, sous réserve d'avoir communiqué les éléments d'identification requis à l'hébergeur et de publier les coordonnées de l'hébergeur.

Références : LCEN, article 1-1 et article 6, versions en vigueur ; https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000801164

Informations qui ne peuvent pas être inventées par le développeur :
- qualification réelle de l'activité (professionnelle ou non professionnelle) ;
- nom légal à publier, ou données transmises à l'hébergeur si le régime non professionnel est applicable ;
- adresse ou domicile légal à communiquer selon le régime retenu ;
- numéro de téléphone de contact/publication requis ;
- directeur de publication ;
- coordonnées d'hébergement à afficher pour le service concerné.

Le site doit identifier distinctement l'hébergeur technique (GitHub Pages pour le site principal ; Cloudflare Pages pour Preview) et ne pas présenter Click&Team comme une société.

## 2. Responsable du traitement et coordonnées

La personne qui détermine les finalités et les moyens du forum est normalement le responsable du traitement. Le nom commercial Click&Team ne suffit pas à l'identifier.

À confirmer avant publication :
- identité de la personne responsable ;
- adresse de contact dédiée ou adresse publique acceptée ;
- coordonnées permettant d'exercer les droits ;
- existence ou non d'un DPO (ne pas en inventer un).

## 3. Traitements du forum à décrire

| Traitement | Données | Finalité | Point à confirmer |
|---|---|---|---|
| Question publique | outil, catégorie, titre, texte, date, identifiant opaque | publier et gérer la question | base légale exacte et durée du contenu public |
| Accord de publication | booléen contrôlé côté Worker, date/heure à enregistrer, version du texte | preuve de l'accord de publication | version du texte et conservation de la preuve |
| Notification visiteur | adresse e-mail chiffrée, consentement, version de clé | avertir le visiteur d'une réponse | consentement, retrait et durée de conservation |
| Notification administrateur | titre, question, lien public, boîte d'administration | recevoir et traiter les questions | boîte d'administration et durée des e-mails dans Brevo/Gmail |
| Sécurité / anti-abus | jeton Turnstile, adresse IP utilisée pour une empreinte HMAC temporaire, compteurs de fréquence | limiter le spam et les tentatives | paramètres et durées effectives chez les fournisseurs |
| Administration | hash du mot de passe comme secret Cloudflare, hash SHA-256 du jeton de session en D1, dates de session | protéger l'accès au tableau de bord | durée de session et procédure de rotation |
| Mesure d'audience | données de navigation/événements selon GoatCounter | mesurer la fréquentation et certains clics | compte, configuration réelle, contrat et exemption éventuelle |

Le consentement à la notification e-mail et l'accord de publication publique sont deux choix séparés. Le formulaire explique les conséquences de chaque choix et le Worker exige maintenant les deux valeurs côté serveur. Le consentement e-mail est conservé sous forme de booléen dans private_contacts, avec un horodatage de création. En revanche, la preuve de l'accord de publication publique (date/heure et version du texte accepté) n'est pas encore conservée séparément dans D1. Si la base légale et le dispositif retenus nécessitent une preuve durable de cet accord, prévoir une migration D1 dédiée avant l'ouverture publique.

## 4. Fournisseurs et destinataires

Fournisseurs actuellement identifiés dans le code ou le déploiement :
- GitHub Pages : hébergement du site principal et dépôt source ;
- Cloudflare Pages : site de prévisualisation ;
- Cloudflare Workers : API et traitement ;
- Cloudflare D1 : données du forum ;
- Cloudflare Turnstile : protection anti-robot ;
- Brevo : e-mails transactionnels administrateur et visiteur ;
- GoatCounter : mesure d'audience du site ;
- Google Fonts : téléchargement de polices depuis le navigateur.

Les contrats, DPA, sous-traitants, lieux de traitement et éventuels transferts hors EEE doivent être vérifiés dans les comptes/fournisseurs et non déduits de la seule localisation D1. La juridiction EU de la D1 Preview ne prouve pas celle de la D1 Production ni l'emplacement de tous les traitements Cloudflare.

## 5. Bases légales à arbitrer

Ne pas publier une base légale générique unique pour toutes les opérations. Le responsable doit décider et documenter une base par finalité.

Pistes de travail à valider :
- notification e-mail facultative : consentement, avec moyen simple de retirer ce consentement ;
- prévention des abus et sécurité : intérêt légitime, après appréciation de nécessité et mise en balance ;
- traitement de la question et publication : déterminer si la base retenue est l'exécution d'une demande de l'utilisateur, l'intérêt légitime, ou un accord explicite de publication distinct ; l'accord de publication affiché ne remplace pas automatiquement l'analyse de base légale RGPD ;
- statistiques : consentement si l'outil/configuration ne remplit pas toutes les conditions d'exemption CNIL ; exemption uniquement après vérification complète.

La CNIL rappelle notamment que les informations de collecte doivent couvrir l'identité et les coordonnées du responsable, les finalités, la base légale, les destinataires, les durées, les droits et un contact. Références :
- https://www.cnil.fr/fr/exemples-de-formulaire-de-collecte-de-donnees-caractere-personnel
- https://www.cnil.fr/fr/le-cadre-national/la-loi-informatique-et-libertes

## 6. GoatCounter et exemption de consentement

L'exemption de consentement pour mesure d'audience n'est pas automatique du seul fait que GoatCounter est présenté comme respectueux de la vie privée. La CNIL exige notamment une finalité limitée à la mesure d'audience pour le compte exclusif de l'éditeur, des statistiques anonymes, l'absence de suivi inter-sites et l'absence de réutilisation incompatible.

Actions :
- vérifier le paramétrage effectif du compte GoatCounter ;
- vérifier l'absence de fonctions marketing, de parcours utilisateur ou de données non anonymisées non nécessaires ;
- obtenir et archiver les engagements contractuels pertinents du fournisseur ;
- vérifier la durée de conservation des statistiques et les options d'exclusion ;
- si les critères ne sont pas remplis, recueillir le consentement avant tout traceur concerné ou désactiver l'outil.

Références CNIL :
- https://www.cnil.fr/fr/mesurer-la-frequentation-de-vos-sites-web-et-de-vos-applications
- https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/FAQ

## 7. Durées de conservation — propositions, pas encore validées

État actuel du code :
- sujets et réponses publics : restent présents jusqu'à leur suppression par l'administration ;
- adresses e-mail privées : conservées dans private_contacts tant que le sujet existe (aucune échéance automatique actuelle) ;
- sessions administrateur : expiration après 8 heures ; les sessions expirées sont nettoyées par Cron ;
- rate limits : expiration technique de 20 à 30 minutes selon la catégorie ;
- travaux de notification envoyés/échoués : suppression après 90 jours ;
- travaux en attente/traitement : conservés jusqu'à leur envoi ou épuisement des tentatives.

Proposition à discuter avant lancement :
- conserver les questions/réponses publiques tant qu'elles sont utiles et licites, avec réexamen ou suppression après une durée d'inactivité décidée par l'éditeur ;
- supprimer automatiquement les adresses e-mail privées après 12 mois d'inactivité du sujet, ou plus tôt sur demande ; le code doit être modifié pour appliquer réellement cette durée avant que la notice puisse l'annoncer ;
- définir une procédure de retrait du consentement e-mail et de suppression ;
- conserver les éléments de preuve de consentement selon une durée documentée, distincte du contenu du message.

Ne pas publier une durée qui n'est pas effectivement appliquée par le code ou une procédure opérationnelle.

## 8. Droits des personnes et procédure opérationnelle

Prévoir un processus pratique pour :
- retrouver un sujet avec l'URL opaque fournie par la personne ;
- exporter ou rectifier les données lorsqu'applicable ;
- supprimer la discussion et les données privées liées ;
- retirer le consentement e-mail et supprimer l'adresse privée sans nécessairement supprimer tout le contenu public si la base légale et la situation le permettent ;
- traiter les demandes dans les délais légaux ;
- conserver une trace minimale de la demande sans multiplier les copies de données.

L'API actuelle permet à l'administrateur de supprimer un sujet et ses données liées par suppression en cascade. Elle n'a pas encore de commande distincte de suppression de l'adresse privée ou de retrait du consentement.

## 9. Données de test et environnement

- Utiliser uniquement des données fictives ou des adresses de test sur Preview.
- Supprimer le sujet « Test notifications e-mail » à la fin de l'audit ; sa suppression en cascade doit également retirer private_contacts, replies et notification_jobs associés.
- Ne pas réutiliser les données de Preview en Production.
- Confirmer la juridiction de la D1 Production avant tout transfert.

## 10. Sources légales et réglementaires

- LCEN, loi n° 2004-575, notamment articles 1-1 et 6 : https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000801164
- CNIL — mentions à fournir au moment de la collecte : https://www.cnil.fr/fr/exemples-de-formulaire-de-collecte-de-donnees-caractere-personnel
- CNIL — mesure d'audience et conditions d'exemption : https://www.cnil.fr/fr/mesurer-la-frequentation-de-vos-sites-web-et-de-vos-applications
- CNIL — FAQ cookies et traceurs : https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/FAQ

Cette revue prépare le dossier. Elle ne remplace pas une validation juridique adaptée au statut et à l'activité réels de l'éditeur.
