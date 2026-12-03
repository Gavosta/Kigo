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

## Signature durable
Configurer ces secrets GitHub Actions :
- `ANDROID_KEYSTORE_BASE64` : keystore Android encodé en Base64.
- `ANDROID_KEY_ALIAS` : alias de la clé.
- `ANDROID_KEYSTORE_PASSWORD` : mot de passe du keystore.
- `ANDROID_KEY_PASSWORD` : mot de passe de la clé.

Sans ces secrets, le workflow produit un APK debug de test. Pour distribuer des mises à jour installables par-dessus la version existante, conserver et réutiliser la même clé de signature.

## Connexion Google
Le flux Google Identity de la version Web doit être configuré pour Android natif avec le package `com.kigo.app` et l'empreinte SHA-1 de la clé de signature. Le flux Web n'est pas automatiquement équivalent à une authentification Android native.

## Limite des mises à jour
Android n'autorise pas une application à remplacer silencieusement son APK depuis GitHub. L'utilisateur doit installer la nouvelle version, ou l'application doit être distribuée via Google Play ou un mécanisme de mise à jour Android géré.
