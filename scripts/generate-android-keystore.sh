#!/usr/bin/env bash
# Génère UNE FOIS la clé de signature Android de Kigo et affiche les valeurs à copier dans GitHub.
# Prérequis : Java (keytool). À conserver précieusement : perdre ce fichier = impossible de publier des mises à jour.
set -euo pipefail

KEYSTORE="kigo-release.keystore"
ALIAS="kigo"

if [ -f "$KEYSTORE" ]; then
  echo "Le fichier $KEYSTORE existe déjà : il ne sera pas écrasé." >&2
  exit 1
fi

read -rsp "Choisis un mot de passe pour la clé (6 caractères min.) : " PASS; echo
keytool -genkeypair -v -keystore "$KEYSTORE" -alias "$ALIAS" \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -storepass "$PASS" -keypass "$PASS" \
  -dname "CN=Kigo, OU=Kigo, O=Kigo, L=Quebec, ST=QC, C=CA"

echo
echo "=== Secrets GitHub à créer (Settings > Secrets and variables > Actions > Secrets) ==="
echo "ANDROID_KEY_ALIAS          = $ALIAS"
echo "ANDROID_KEYSTORE_PASSWORD  = (le mot de passe choisi)"
echo "ANDROID_KEY_PASSWORD       = (le même mot de passe)"
echo "ANDROID_KEYSTORE_BASE64    = (contenu ci-dessous)"
echo
base64 -w0 "$KEYSTORE" 2>/dev/null || base64 "$KEYSTORE" | tr -d '\n'
echo
echo
echo "=== Empreinte SHA-1 à déclarer dans Google Cloud (client OAuth Android, package com.kigo.app) ==="
keytool -list -v -keystore "$KEYSTORE" -alias "$ALIAS" -storepass "$PASS" | grep "SHA1:"
