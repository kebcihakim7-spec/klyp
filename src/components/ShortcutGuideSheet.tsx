import React, { useState } from 'react';
import { Check, Copy, X, Zap } from 'lucide-react';

const SHORTCUT_NAME = 'KlypSupprimer';

interface ShortcutGuideSheetProps {
  onClose: () => void;
}

export const ShortcutGuideSheet: React.FC<ShortcutGuideSheetProps> = ({ onClose }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyName = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(SHORTCUT_NAME);
      }
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = SHORTCUT_NAME;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        // Ignore clipboard errors
      }
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Configurer le raccourci iPhone KlypSupprimer"
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/35 p-3 pb-safe backdrop-blur-[4px] animate-fade-in"
      onClick={onClose}
    >
      <div
        className="ios-sheet-glass w-full max-w-[398px] max-h-[82dvh] flex flex-col rounded-[28px] overflow-hidden shadow-[0_24px_56px_rgba(15,34,62,0.28)] animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-white/40">
          <div className="flex items-center gap-2 min-w-0">
            <Zap className="h-4 w-4 shrink-0 text-[#007AFF]" strokeWidth={2.2} />
            <h3 className="text-[17px] font-semibold text-slate-900 truncate leading-none">
              Raccourci iPhone
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="ios-liquid-bubble flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-900 active:scale-95"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex flex-col gap-3 text-[13.5px] leading-snug text-slate-800">
          <div className="rounded-2xl ios-liquid-bubble p-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-600">Nom exact du raccourci</p>
              <p className="text-[15px] font-bold text-slate-900 truncate">{SHORTCUT_NAME}</p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyName()}
              className="ios-liquid-bubble inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold text-[#007AFF] active:scale-95"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#34C759]" strokeWidth={2.4} />
                  <span className="text-[#34C759]">Copié</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Copier</span>
                </>
              )}
            </button>
          </div>

          <ol className="flex flex-col gap-2.5 px-1">
            <li>
              <strong>1.</strong> Ouvre l’app <strong>Raccourcis</strong> sur ton iPhone et appuie
              sur <strong>+</strong>.
            </li>
            <li>
              <strong>2.</strong> Renomme le raccourci exactement <strong>{SHORTCUT_NAME}</strong>.
            </li>
            <li>
              <strong>3.</strong> Ajoute ces actions dans l’ordre :
              <div className="mt-1.5 rounded-xl bg-white/18 border border-white/40 px-3 py-2 flex flex-col gap-1 text-[12.5px]">
                <span>• Obtenir le presse-papiers</span>
                <span>• Scinder le texte par <em>Nouvelles lignes</em></span>
                <span>• Répéter avec chaque élément :</span>
                <span className="pl-3">– Scinder le texte par <em>Personnalisé :</em> <strong>|</strong></span>
                <span className="pl-3">– Rechercher des photos (Nom = 1er élément)</span>
                <span className="pl-3">– Supprimer les photos</span>
              </div>
            </li>
            <li>
              <strong>4.</strong> Quand tu valides <strong>Supprimer</strong> dans la corbeille de
              Klyp, iOS ouvre ce raccourci et place les fichiers dans <em>Supprimées récemment</em>{' '}
              (synchronisés avec iCloud).
            </li>
          </ol>

          <button
            type="button"
            onClick={onClose}
            className="ios-liquid-bubble mt-1 min-h-[44px] w-full rounded-2xl text-[15px] font-semibold text-[#007AFF] active:scale-[0.98]"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
