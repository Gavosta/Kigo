# Version Android et publication des APK Kigo

## Ce qui est prévu
- Application Android via Capacitor, identifiant `com.kigo.app`.
- Barre d'état Android native non superposée à l'application afin de garder l'heure, le Wi-Fi et l'opérateur visibles.
- Marge supérieure de sécurité avec `safe-area-inset-top`.
- Workflow GitHub Actions qui construit un APK sur chaque tag `v*` et l'attache à une GitHub Release.

## État du dépôt
Le dépôt a été initialisé avec les instructions et le workflow. Le code source complet de l'application et ses ressources doivent encore être importés avant qu'une compilation APK puisse réussir.

## Publier une version
1. Importer le contenu complet du projet Kigo à la racine du dépôt.
2. Configurer les variables et secrets décrits ci-dessous.
3. Pousser un tag, par exemple `git tag v1.0.1 && git push origin v1.0.1`.
4. GitHub Actions construit l'APK et crée la Release.

## Configuration du serveur API
Dans GitHub > Settings > Secrets and variables > Actions > Variables, ajouter `KIGO_API_BASE_URL` avec l'URL HTTPS publique du serveur Kigo exposant les routes API utilisées par l'application. Sans cette URL, les fonctions qui dépendent du serveur ne fonctionneront pas dans l'APK.

## Mode debug (par défaut, aucun secret requis)
Sans secrets de signature, le workflow produit `Kigo-<version>-debug.apk`, signé avec la clé de debug fixe `keystore/kigo-debug.keystore` (mot de passe standard `android`, alias `androiddebugkey`). La signature reste identique à chaque build : les mises à jour s'installent par-dessus et la connexion Google fonctionne.

Empreinte SHA-1 à déclarer dans Google Cloud (client OAuth Android, package `com.kigo.app`) :
`17:FF:55:BF:DA:75:1A:CB:24:1D:BC:CD:A9:4B:3C:EE:46:B8:AA:1C`

Cette clé est publique par nature (dépôt GitHub) : suffisante pour tester, à remplacer par la signature durable avant une vraie diffusion.

## Signature durable (plus tard)
Configurer ces secrets GitHub Actions (Settings > Secrets and variables > Actions > **Secrets**) :
- `ANDROID_KEYSTORE_BASE64` : keystore Android encodé en Base64.
- `ANDROID_KEY_ALIAS` : alias de la clé.
- `ANDROID_KEYSTORE_PASSWORD` : mot de passe du keystore.
- `ANDROID_KEY_PASSWORD` : mot de passe de la clé.

Pour les créer, lancer une seule fois `./scripts/generate-android-keystore.sh` (nécessite Java) : il génère le keystore, affiche les 4 valeurs à copier et l'empreinte SHA-1. **Sauvegarder `kigo-release.keystore` en lieu sûr** (ne jamais le commiter).

Sans ces secrets, le workflow n'échoue plus : il produit un **APK debug de test** (`Kigo-<version>-debug.apk`) et affiche un avertissement. Utiliser la signature durable pour une vraie diffusion.

## Connexion Google (synchronisation du compte)
1. Google Cloud Console > APIs et services > Identifiants, dans un même projet, créer :
   - un ID client OAuth **Application Web** → c'est le `webClientId` ;
   - un ID client OAuth **Android** avec le package `com.kigo.app` et l'empreinte **SHA-1** du keystore de release (affichée par le script ci-dessus).
2. Serveur Kigo : définir `GOOGLE_CLIENT_ID` (ID client Web) et `SESSION_SECRET`.
3. GitHub > Settings > Secrets and variables > Actions > **Variables** : ajouter `KIGO_GOOGLE_WEB_CLIENT_ID` (ID client Web) en plus de `KIGO_API_BASE_URL`.
4. Si l'application est publiée sur Google Play avec « Play App Signing », ajouter aussi la SHA-1 de la clé de signature Play dans le client Android.

**Sans serveur (tout sur GitHub pour l'instant) :** si `KIGO_API_BASE_URL` n'est pas défini, la connexion Google identifie le compte sur l'appareil (nom, photo, courriel) et la progression reste locale. Seuls `KIGO_GOOGLE_WEB_CLIENT_ID` et la signature Android sont alors nécessaires. La synchronisation entre appareils s'activera quand un serveur sera ajouté.

La progression n'est synchronisée avec le serveur que lorsque l'utilisateur est connecté avec Google ; le serveur vérifie le jeton Google et n'autorise chaque compte qu'à lire/écrire sa propre progression.

## Limite des mises à jour
Android n'autorise pas une application à remplacer silencieusement son APK depuis GitHub. L'utilisateur doit installer la nouvelle version, ou l'application doit être distribuée via Google Play ou un mécanisme de mise à jour Android géré.
