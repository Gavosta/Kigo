# Application Windows Kigo

Kigo dispose désormais de deux modes d'utilisation sur Windows, tous deux synchronisés avec **Google Drive** (progression multi-langues, paramètres audio/voix, sélections d'unités et d'onglets, historique et conversations du tuteur IA).

## Option 1 — Installation immédiate (recommandée)

1. Ouvrez Kigo dans **Microsoft Edge** ou **Google Chrome** sur Windows.
2. Cliquez sur **Installer sur Windows** dans le menu latéral (ou dans **Profil → Application Windows**), ou sur l'icône d'installation dans la barre d'adresse.
3. Kigo s'installe comme une application autonome plein écran, épinglable dans le menu Démarrer et la barre des tâches, avec cache hors ligne.

## Option 2 — Installateur natif Windows (`.exe`) et version portable

Un packaging Electron complet est inclus dans le dépôt :

- `electron/main.cjs` — fenêtre Windows maximisée par défaut, prise en charge des pop-ups Google Sign-In, icône officielle Kigo.
- `electron/preload.cjs` — pont sécurisé minimal (`contextIsolation: true`).
- `electron-builder.yml` — génère l'installateur NSIS (`.exe`) et la version portable (`Kigo-*-Portable.exe`).
- `build/icon.ico` — icône Windows multi-résolution (16 px à 256 px).
- `.github/workflows/windows-release.yml` — génère et publie automatiquement les binaires Windows sur GitHub Releases (onglet **Actions → Build and publish Windows App (.exe) → Run workflow** ou via un tag `v*`).

### Build local sur Windows

```bash
npm install
npm run build
npm install --no-save electron electron-builder
npx electron-builder --win --x64 --config electron-builder.yml
```

Les fichiers générés se trouvent dans le dossier `release-windows/`.

## Raccourcis clavier Bureau

- `Ctrl + 1` à `Ctrl + 5` : changer rapidement d'onglet (Apprendre, Tuteur, Ligue, Défis, Profil)
- `Ctrl + B` : replier / déplier la barre latérale pour maximiser l'espace
- `Ctrl + S` : lancer la synchronisation Google Drive (avec confirmation)
