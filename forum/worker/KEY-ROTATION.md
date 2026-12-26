# Rotation des clés de chiffrement des e-mails — Click&Team

## État actuel

- La version de chiffrement active est définie par la variable Worker EMAIL_ENCRYPTION_KEY_VERSION.
- Version 1 : secret EMAIL_ENCRYPTION_KEY.
- Version 2 : secret EMAIL_ENCRYPTION_KEY_V2.
- Les nouveaux enregistrements stockent le numéro de clé dans private_contacts.encryption_key_version.
- Le déchiffrement sélectionne la clé correspondant au numéro enregistré.
- Le Cron Worker ré-encrypte au plus 10 contacts par exécution avec la clé active.
- Les données sont associées cryptographiquement au public_id du sujet avec AES-GCM additional authenticated data.

La prévisualisation reste actuellement en version 1. Aucune nouvelle clé v2 n'a été créée ou activée par ce changement de code.

## Procédure de rotation Preview

Ne jamais remplacer ou supprimer EMAIL_ENCRYPTION_KEY avant d'avoir migré et vérifié tous les enregistrements version 1.

1. Générer localement une nouvelle clé aléatoire de 32 octets (64 caractères hexadécimaux). Ne pas réutiliser RATE_LIMIT_SECRET, ADMIN_PASSWORD_HASH, BREVO_API_KEY ou une autre clé.
2. Ajouter la nouvelle valeur dans Cloudflare → Worker clickteam-forum-api-preview → Settings → Variables and Secrets comme **Secret** nommé EMAIL_ENCRYPTION_KEY_V2.
3. Modifier uniquement EMAIL_ENCRYPTION_KEY_VERSION de "1" à "2" dans wrangler.preview.toml et déployer le Worker Preview.
4. Les nouvelles adresses seront chiffrées avec la clé v2. Les anciennes restent déchiffrables grâce à EMAIL_ENCRYPTION_KEY.
5. Le Cron toutes les cinq minutes ré-encrypte au maximum dix anciens contacts à chaque exécution. Les mises à jour utilisent une condition sur la version précédente pour éviter d'écraser une modification concurrente.
6. Dans Cloudflare D1 Console pour clickteam-forum-preview, vérifier la progression :

       SELECT encryption_key_version, COUNT(*) AS contacts
       FROM private_contacts
       GROUP BY encryption_key_version
       ORDER BY encryption_key_version;

7. Attendre que le résultat ne contienne plus de ligne version 1. Vérifier également qu'une notification de réponse fonctionne encore.
8. Seulement après confirmation, archiver la clé v1 dans le coffre de secrets autorisé selon la politique de sauvegarde, puis la retirer du Worker. Ne jamais la supprimer avant d'avoir vérifié qu'aucune donnée ne dépend encore d'elle.

## Retour arrière

Si une anomalie est détectée après activation de la v2 :
- remettre EMAIL_ENCRYPTION_KEY_VERSION à "1" pour chiffrer les nouvelles données avec la clé v1 ;
- conserver les deux secrets v1 et v2 ;
- ne pas supprimer ou modifier les enregistrements déjà en version 2 : le Worker continue à choisir leur clé à partir de encryption_key_version ;
- diagnostiquer et corriger le problème avant de reprendre la migration.

## Garde-fous

- Les clés ne doivent jamais être écrites dans GitHub, les pages web, les journaux ou les captures.
- Les secrets v1 et v2 doivent être différents et générés indépendamment.
- La rotation n'est pas considérée terminée tant que le nombre de contacts version 1 n'est pas nul.
- Le code ne journalise ni les adresses, ni les chiffrés, ni les valeurs de clé.
