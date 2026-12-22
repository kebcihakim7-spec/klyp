import React, { useEffect, useMemo, useState } from 'react';
import { Check, FolderPlus, Heart, X } from 'lucide-react';
import { FAVORITES_ALBUM_NAME } from '../types';

const PRESET_ALBUMS = [
  FAVORITES_ALBUM_NAME,
  'Importées',
  'Captures',
  'Téléchargements',
  'Vacances',
];

interface ImportAlbumSheetProps {
  fileCount: number;
  existingAlbums: string[];
  defaultAlbum: string;
  isImporting: boolean;
  onConfirm: (albumName: string) => void;
  onCancel: () => void;
}

export const ImportAlbumSheet: React.FC<ImportAlbumSheetProps> = ({
  fileCount,
  existingAlbums,
  defaultAlbum,
  isImporting,
  onConfirm,
  onCancel,
}) => {
  const [selectedName, setSelectedName] = useState(defaultAlbum || 'Importées');
  const [customName, setCustomName] = useState('');

  useEffect(() => {
    setSelectedName(defaultAlbum || 'Importées');
    setCustomName('');
  }, [fileCount, defaultAlbum]);

  const suggestions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const name of [...PRESET_ALBUMS, ...existingAlbums]) {
      const clean = name.trim();
      if (!clean || seen.has(clean.toLowerCase())) continue;
      seen.add(clean.toLowerCase());
      list.push(clean);
    }
    return list;
  }, [existingAlbums]);

  const effectiveAlbum = customName.trim() || selectedName || 'Importées';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isImporting) return;
    onConfirm(effectiveAlbum);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choisir l'album d'importation"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/28 p-3 pb-safe backdrop-blur-[4px] animate-fade-in"
      onClick={() => {
        if (!isImporting) onCancel();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="ios-sheet-glass w-full max-w-[398px] max-h-[80dvh] flex flex-col rounded-[28px] overflow-hidden shadow-[0_24px_56px_rgba(15,34,62,0.24)] animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-white/40">
          <div className="min-w-0">
            <h2 className="text-[17px] font-semibold text-slate-900 leading-tight">
              Range ce lot dans un album
            </h2>
            <p className="mt-0.5 text-[12px] font-medium text-slate-600 tabular-nums">
              {fileCount} média{fileCount > 1 ? 's' : ''} sélectionné{fileCount > 1 ? 's' : ''}
            </p>
          </div>
          <button
            type="button"
            disabled={isImporting}
            onClick={onCancel}
            aria-label="Annuler"
            className="ios-liquid-bubble flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-900 active:scale-95 disabled:opacity-40"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <div className="p-4 flex flex-col gap-3.5 overflow-y-auto">
          {/* Quick Album Chips */}
          <div className="flex flex-wrap gap-2">
            {suggestions.map((name) => {
              const isFav = name === FAVORITES_ALBUM_NAME;
              const isActive = !customName.trim() && selectedName === name;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    setCustomName('');
                    setSelectedName(name);
                  }}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold border transition-all active:scale-95 ${
                    isActive
                      ? isFav
                        ? 'bg-[#FF2D55]/16 border-[#FF2D55]/45 text-[#FF2D55]'
                        : 'bg-[#007AFF]/16 border-[#007AFF]/45 text-[#007AFF]'
                      : 'ios-liquid-bubble text-slate-900 border-white/50'
                  }`}
                >
                  {isFav && (
                    <Heart
                      className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'fill-[#FF2D55]' : ''}`}
                      strokeWidth={2}
                    />
                  )}
                  <span>{name}</span>
                  {isActive && <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />}
                </button>
              );
            })}
          </div>

          {/* Custom Album Name Input */}
          <label className="flex items-center gap-2.5 rounded-2xl ios-liquid-bubble px-3.5 py-2.5">
            <FolderPlus className="h-4 w-4 shrink-0 text-[#007AFF]" strokeWidth={2} />
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Ou créer un album (ex. Soirée)…"
              maxLength={40}
              className="w-full bg-transparent text-[14px] font-medium text-slate-900 placeholder:text-slate-500 focus:outline-none"
            />
          </label>

          {/* Confirm Action */}
          <button
            type="submit"
            disabled={isImporting}
            className="min-h-[48px] w-full rounded-2xl bg-[#007AFF] text-[15.5px] font-semibold text-white shadow-[0_10px_24px_-8px_rgba(0,122,255,0.55)] active:scale-[0.98] disabled:opacity-60 transition-transform"
          >
            {isImporting ? 'Importation…' : `Importer dans « ${effectiveAlbum} »`}
          </button>
        </div>
      </form>
    </div>
  );
};
