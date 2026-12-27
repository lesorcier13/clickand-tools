# Rotation des clés de chiffrement des e-mails — Click&Team

## État actuel au 27 décembre 2026

- La version de chiffrement active est définie par la variable Worker EMAIL_ENCRYPTION_KEY_VERSION.
- Version 1 : secret EMAIL_ENCRYPTION_KEY.
- Version 2 : secret EMAIL_ENCRYPTION_KEY_V2.
- Les nouveaux enregistrements stockent le numéro de clé dans private_contacts.encryption_key_version.
- Le déchiffrement sélectionne la clé correspondant au numéro enregistré.
- Le Cron Worker ré-encrypte au plus 10 contacts par exécution avec la clé active.
- Les données sont associées cryptographiquement au public_id du sujet avec AES-GCM additional authenticated data.
- **Preview : rotation v1 vers v2 exécutée et vérifiée.** Le secret v2 est présent, EMAIL_ENCRYPTION_KEY_VERSION vaut "2", le Worker Preview a été déployé, et le dernier comptage D1 communiqué le 27 décembre 2026 a confirmé 2 contacts en version 2 et 0 en version 1.
- Les notifications réelles de nouvelle question et de réponse ont été reçues après la migration.
- **La clé v1 reste conservée dans Preview** pendant la période de validation/retour arrière. Ne pas la supprimer sans une décision explicite et une vérification finale.

La rotation Production n'a pas été effectuée. Les secrets Preview ne doivent jamais être réutilisés en Production.

## Procédure de rotation d'un environnement

Ne jamais remplacer ou supprimer la clé actuellement utilisée par des données avant d'avoir migré et vérifié tous les enregistrements concernés.

1. Générer localement une nouvelle clé aléatoire de 32 octets (64 caractères hexadécimaux). Ne pas réutiliser RATE_LIMIT_SECRET, ADMIN_PASSWORD_HASH, BREVO_API_KEY ou une autre clé.
2. Ajouter la nouvelle valeur dans les secrets du Worker de l'environnement ciblé, sous un nom versionné distinct (par exemple EMAIL_ENCRYPTION_KEY_V2).
3. Modifier EMAIL_ENCRYPTION_KEY_VERSION pour désigner la nouvelle version et déployer uniquement le Worker de l'environnement ciblé.
4. Les nouvelles adresses seront chiffrées avec la nouvelle clé. Les anciennes restent déchiffrables grâce à l'ancienne clé conservée.
5. Le Cron toutes les cinq minutes ré-encrypte au maximum dix anciens contacts à chaque exécution. Les mises à jour utilisent une condition sur la version précédente pour éviter d'écraser une modification concurrente.
6. Dans la console D1 de l'environnement ciblé, vérifier la progression :

       SELECT encryption_key_version, COUNT(*) AS contacts
       FROM private_contacts
       GROUP BY encryption_key_version
       ORDER BY encryption_key_version;

7. Attendre que le résultat ne contienne plus aucune ligne associée à l'ancienne version. Vérifier également qu'une notification de réponse fonctionne encore.
8. Conserver l'ancienne clé dans le coffre de secrets autorisé selon la politique de sauvegarde et de retour arrière. Ne la retirer du Worker qu'après validation complète, vérification des sauvegardes et autorisation opérationnelle explicite.

## Retour arrière

Si une anomalie est détectée après activation d'une nouvelle version :
- remettre EMAIL_ENCRYPTION_KEY_VERSION sur l'ancienne version pour chiffrer les nouvelles données avec l'ancienne clé ;
- conserver les deux secrets ;
- ne pas supprimer ou modifier les enregistrements déjà chiffrés avec la nouvelle version : le Worker continue à choisir leur clé à partir de encryption_key_version ;
- diagnostiquer et corriger le problème avant de reprendre la migration.

## Garde-fous

- Les clés ne doivent jamais être écrites dans GitHub, les pages web, les journaux ou les captures.
- Les clés de versions différentes doivent être distinctes et générées indépendamment.
- Une rotation n'est considérée comme migrée que lorsque le comptage D1 ne montre plus d'enregistrement utilisant l'ancienne version.
- Le code ne journalise ni les adresses, ni les chiffrés, ni les valeurs de clé.
