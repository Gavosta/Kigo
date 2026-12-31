import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Monitor, Download, X, CheckCircle2, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { sounds } from '../utils/audio';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'compact' | 'card';
  collapsed?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  collapsed = false,
}) => {
  const { isInstallable, isInstalled, isElectron, isIOS, isWindows, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled && variant !== 'card') {
    return null;
  }

  if (isInstalled && variant === 'card') {
    return (
      <div className="px-3.5 py-2.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 flex items-center gap-2 text-xs text-emerald-300 font-semibold">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>
          {isElectron
            ? 'Application Windows Kigo active'
            : 'Kigo est installé en mode application autonome'}
        </span>
      </div>
    );
  }

  const handleClick = async () => {
    sounds.playTap();
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const label = isInstallable
    ? isWindows
      ? 'Installer sur Windows'
      : "Installer l'app"
    : isIOS
    ? 'Installer sur iOS'
    : 'App Windows';

  const Icon = isIOS ? Smartphone : isInstallable ? Download : Monitor;

  const buttonNode =
    variant === 'sidebar' ? (
      <button
        type="button"
        id="sidebar-install-windows-btn"
        onClick={() => void handleClick()}
        title={label}
        className={`w-full min-h-[40px] rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 text-xs font-semibold transition flex items-center cursor-pointer active:scale-95 ${
          collapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
        }`}
      >
        <Icon className="w-4 h-4 text-cyan-400 shrink-0" />
        {!collapsed && <span className="truncate whitespace-nowrap">{label}</span>}
      </button>
    ) : variant === 'card' ? (
      <button
        type="button"
        id="profile-install-windows-btn"
        onClick={() => void handleClick()}
        className="w-full min-h-[42px] px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition active:scale-98 cursor-pointer"
      >
        <Icon className="w-4 h-4 shrink-0" />
        <span className="whitespace-nowrap">
          {isInstallable ? 'Installer Kigo sur cet ordinateur' : 'Installer Kigo sur Windows'}
        </span>
      </button>
    ) : (
      <button
        type="button"
        id="header-install-windows-btn"
        onClick={() => void handleClick()}
        className="min-h-[36px] px-3 py-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
      >
        <Icon className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
        <span className="hidden xl:inline">{label}</span>
      </button>
    );

  return (
    <>
      {buttonNode}
      {showGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-700 p-5 space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
                    {isIOS ? <Smartphone className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
                  </div>
                  <h3 className="text-sm font-bold text-white">
                    {isIOS ? 'Installer sur iPhone / iPad' : 'Installer Kigo sur Windows'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="w-8 h-8 rounded-lg hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isIOS ? (
                <ol className="space-y-2 text-xs text-slate-300 leading-relaxed list-decimal list-inside">
                  <li>
                    Touchez le bouton <strong className="text-white">Partager</strong> dans Safari.
                  </li>
                  <li>
                    Faites défiler puis choisissez{' '}
                    <strong className="text-white">Sur l&apos;écran d&apos;accueil</strong>.
                  </li>
                </ol>
              ) : (
                <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
                  <p>
                    Vous pouvez utiliser Kigo comme une vraie application Windows plein écran, épinglée à la barre des tâches :
                  </p>
                  <ol className="space-y-1.5 list-decimal list-inside bg-slate-950 border border-slate-800 rounded-2xl p-3.5">
                    <li>
                      Ouvrez Kigo dans <strong className="text-white">Microsoft Edge</strong> ou{' '}
                      <strong className="text-white">Google Chrome</strong>.
                    </li>
                    <li>
                      Cliquez sur l&apos;icône <strong className="text-white">Installer</strong> dans la barre d&apos;adresse (ou Menu → Applications → Installer ce site en tant qu&apos;application).
                    </li>
                    <li>
                      Activez Google Drive dans <strong className="text-white">Profil</strong> pour synchroniser automatiquement vos progrès, voix et sélections entre Windows et Android.
                    </li>
                  </ol>
                  <p className="text-[11px] text-slate-400">
                    Un installateur natif Windows (.exe) est également configuré via le workflow GitHub Actions du projet (<span className="font-mono text-slate-300">windows-release.yml</span>).
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[42px] py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer transition"
              >
                Compris
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
