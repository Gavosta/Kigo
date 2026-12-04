# Kigo

Application d'apprentissage des langues.

## Android
Le projet a été préparé pour Capacitor avec l'identifiant Android `com.kigo.app`.
La configuration Android réserve la barre d'état native et l'espace supérieur afin que l'heure, le Wi-Fi et l'opérateur restent visibles.

## Publication APK
Le workflow `.github/workflows/android-release.yml` construit un APK et l'attache à une GitHub Release lorsqu'un tag `v*` est poussé.

**Important :** déposer d'abord le contenu complet de l'archive `Kigo-Android-GitHub-Release.zip` à la racine de ce dépôt (le contenu du dossier `Kigo-main`, pas le dossier parent). Le workflow ne peut pas compiler tant que les fichiers de l'application ne sont pas présents.

Consulter `ANDROID_RELEASE_KIGO_FR.md` pour configurer l'URL API et la signature Android.

## Identité visuelle
Le nouveau logo Kigo est disponible dans `public/kigo-logo.png`. Il est utilisé dans l'en-tête de l'application et comme favicon du site.
