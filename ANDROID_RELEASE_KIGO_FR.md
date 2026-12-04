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

## Mode debug (aucun secret requis)
Le workflow produit toujours `Kigo-<version>-debug.apk`, signé avec la clé de debug fixe `keystore/kigo-debug.keystore` (mot de passe standard `android`, alias `androiddebugkey`). La signature reste identique à chaque build : les mises à jour s'installent par-dessus et la connexion Google fonctionne.

Empreinte SHA-1 à déclarer dans Google Cloud (client OAuth Android, package `com.kigo.app`) :
`17:FF:55:BF:DA:75:1A:CB:24:1D:BC:CD:A9:4B:3C:EE:46:B8:AA:1C`

Cette clé est publique par nature (dépôt GitHub) : suffisante tant que l'app reste sur GitHub. Avant une diffusion sur Google Play, il faudra une vraie clé de signature.

## Connexion Google (synchronisation du compte)
1. Google Cloud Console > APIs et services > Identifiants, dans un même projet, créer :
   - un ID client OAuth **Application Web** → c'est le `webClientId` ;
   - un ID client OAuth **Android** avec le package `com.kigo.app` et l'empreinte **SHA-1** de la clé de debug (voir plus haut).
2. Serveur Kigo (optionnel pour l'instant) : définir `GOOGLE_CLIENT_ID` (ID client Web) et `SESSION_SECRET`.
3. GitHub > Settings > Secrets and variables > Actions > **Variables** : ajouter `KIGO_GOOGLE_WEB_CLIENT_ID` (ID client Web).

**Sans serveur (tout sur GitHub pour l'instant) :** si `KIGO_API_BASE_URL` n'est pas défini, la connexion Google identifie le compte sur l'appareil (nom, photo, courriel) et la progression reste locale. Seule la variable `KIGO_GOOGLE_WEB_CLIENT_ID` est alors nécessaire. La synchronisation entre appareils s'activera quand un serveur sera ajouté.

La progression n'est synchronisée avec le serveur que lorsque l'utilisateur est connecté avec Google ; le serveur vérifie le jeton Google et n'autorise chaque compte qu'à lire/écrire sa propre progression.

## Limite des mises à jour
Android n'autorise pas une application à remplacer silencieusement son APK depuis GitHub. L'utilisateur doit installer la nouvelle version, ou l'application doit être distribuée via Google Play ou un mécanisme de mise à jour Android géré.
