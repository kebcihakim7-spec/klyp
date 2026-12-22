import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, PlusSquare, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="ios-liquid-bubble flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl text-[13.5px] font-semibold text-slate-900 active:scale-[0.98]"
      >
        <Download className="h-4 w-4 text-[#007AFF]" strokeWidth={2} />
        <span>Installer Klyp sur l’écran d’accueil</span>
      </button>
    );
  }

  // Always offer the iOS Safari install guide button on iOS (and fallback hint if needed)
  if (!isIOS) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setShowIOSGuide(true)}
        className="ios-liquid-bubble flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl text-[13.5px] font-semibold text-slate-900 active:scale-[0.98]"
      >
        <Share className="h-4 w-4 text-[#007AFF]" strokeWidth={2} />
        <span>Installer sur l’écran d’accueil</span>
      </button>

      {showIOSGuide &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Installer Klyp sur iPhone"
            className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/35 p-3 pb-safe backdrop-blur-[4px] animate-fade-in"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="ios-sheet-glass w-full max-w-[398px] rounded-[28px] overflow-hidden shadow-[0_24px_56px_rgba(15,34,62,0.28)] animate-sheet-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-white/40">
                <h3 className="text-[17px] font-semibold text-slate-900 leading-none">
                  Installer Klyp sur iPhone
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fermer"
                  className="ios-liquid-bubble flex h-8 w-8 items-center justify-center rounded-full text-slate-900 active:scale-95"
                >
                  <X className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
              <div className="p-4 flex flex-col gap-3 text-[13.5px] text-slate-800">
                <div className="flex items-start gap-3">
                  <Share className="h-4 w-4 mt-0.5 shrink-0 text-[#007AFF]" strokeWidth={2} />
                  <p>
                    1. Ouvre Klyp dans <strong>Safari</strong> et appuie sur{' '}
                    <strong>Partager</strong>.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <PlusSquare className="h-4 w-4 mt-0.5 shrink-0 text-[#007AFF]" strokeWidth={2} />
                  <p>
                    2. Choisis <strong>Sur l’écran d’accueil</strong> puis valide{' '}
                    <strong>Ajouter</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="ios-liquid-bubble mt-1 min-h-[44px] w-full rounded-2xl text-[15px] font-semibold text-[#007AFF] active:scale-[0.98]"
                >
                  Compris
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
