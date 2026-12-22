import React, { useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  Check,
  FolderOpen,
  Heart,
  ImagePlus,
  Images,
  Loader2,
  Moon,
  Play,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  AccessMode,
  BATCH_LIMIT_OPTIONS,
  formatDateShortFr,
  MediaItem,
  ScreenId,
  SmartFilterId,
  SortScope,
  ThemeMode,
} from '../types';
import { MediaRenderer } from './MediaRenderer';
import { PWAInstallButton } from './PWAInstallButton';
import { ShortcutGuideSheet } from './ShortcutGuideSheet';

export interface AlbumSummary {
  name: string;
  count: number;
  remainingCount?: number;
  coverItem: MediaItem;
  isFavorites?: boolean;
}

interface HomeScreenProps {
  totalAvailable: number;
  totalLibraryCount: number;
  isHydrating: boolean;
  isImporting: boolean;
  processedCount: number;
  trashCount: number;
  remainingMedia: MediaItem[];
  albums: AlbumSummary[];
  sortScope: SortScope;
  selectedAlbum: string | null;
  activeFilterLabel?: string | null;
  accessMode: AccessMode;
  batchLimit: number;
  themeMode: ThemeMode;
  onThemeModeChange: (mode: ThemeMode) => void;
  onBatchLimitChange: (limit: number) => void;
  onAccessModeChange: (mode: AccessMode) => void;
  onSelectScope: (scope: SortScope, albumName: string | null) => void;
  onStartWithFilter: (filter: SmartFilterId, albumName?: string | null) => void;
  onImportFiles: (files: FileList | File[]) => void;
  onOpenGalleryAlbumHint?: () => void;
  onStartSorting: () => void;
  onNavigate: (screen: ScreenId) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  totalAvailable,
  totalLibraryCount,
  isHydrating,
  isImporting,
  processedCount,
  trashCount,
  remainingMedia,
  albums,
  sortScope,
  selectedAlbum,
  activeFilterLabel,
  accessMode,
  batchLimit,
  themeMode,
  onThemeModeChange,
  onBatchLimitChange,
  onAccessModeChange,
  onSelectScope,
  onStartWithFilter,
  onImportFiles,
  onOpenGalleryAlbumHint,
  onStartSorting,
  onNavigate,
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isShortcutGuideOpen, setIsShortcutGuideOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const openGalleryAlbumPicker = () => {
    onOpenGalleryAlbumHint?.();
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (picked.length > 0) {
      onImportFiles(picked);
    }
  };

  const handleCycleBatchLimit = () => {
    const idx = BATCH_LIMIT_OPTIONS.indexOf(batchLimit as (typeof BATCH_LIMIT_OPTIONS)[number]);
    const nextLimit = BATCH_LIMIT_OPTIONS[(idx + 1) % BATCH_LIMIT_OPTIONS.length];
    onBatchLimitChange(nextLimit);
  };

  const isStarted = processedCount > 0 && processedCount < totalAvailable;
  const isFinished = totalAvailable > 0 && processedCount >= totalAvailable;
  const nextPhoto = remainingMedia[0] ?? null;
  const limitReached = trashCount >= batchLimit;
  const hasImported = totalLibraryCount > 0;

  return (
    <div className="h-full px-4 pt-1 pb-2 flex flex-col justify-between gap-2.5 overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
      />

      {!hasImported ? (
        /* Empty State — Clean Large Import Card + Gallery Album Import + Settings */
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-4 px-1">
          <button
            type="button"
            onClick={openFilePicker}
            disabled={isHydrating || isImporting}
            className="ios-liquid-bubble flex w-full max-w-[350px] flex-col items-center justify-center gap-4 rounded-[34px] px-8 py-12 text-center transition-transform duration-150 active:scale-[0.97] hover:scale-[1.01] disabled:opacity-70"
          >
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[#007AFF]/16 text-[#007AFF] ring-1 ring-[#007AFF]/28">
              {isHydrating || isImporting ? (
                <Loader2 className="h-9 w-9 animate-spin" strokeWidth={2} />
              ) : (
                <ImagePlus className="h-9 w-9" strokeWidth={1.9} />
              )}
            </span>
            <div className="flex flex-col gap-1.5">
              <span className="text-[21px] font-bold text-slate-900 leading-tight">
                {isHydrating
                  ? 'Chargement…'
                  : isImporting
                    ? 'Importation…'
                    : 'Importer des images'}
              </span>
              <span className="text-[14.5px] font-medium text-slate-600">
                Photos et vidéos de ta galerie
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={openGalleryAlbumPicker}
            disabled={isHydrating || isImporting}
            className="ios-liquid-bubble inline-flex min-h-[50px] w-full max-w-[350px] items-center justify-center gap-2.5 rounded-full px-6 text-[15px] font-semibold text-slate-900 transition-transform duration-150 active:scale-95 disabled:opacity-60"
          >
            <Images className="h-5 w-5 text-[#007AFF]" strokeWidth={1.95} />
            <span>Importer un album de la galerie</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            aria-label="Réglages et apparence"
            className="ios-liquid-bubble inline-flex min-h-[48px] items-center gap-2.5 rounded-full px-7 text-[15.5px] font-semibold text-slate-900 transition-transform duration-150 active:scale-95"
          >
            <SlidersHorizontal className="h-5 w-5 text-[#007AFF]" strokeWidth={1.95} />
            <span>Réglages</span>
          </button>
        </div>
      ) : (
        <>
          {/* Large Uncluttered Photo Hero */}
          <div className="flex-1 min-h-0 flex items-center justify-center">
            <button
              type="button"
              onClick={isFinished ? () => onNavigate('trash') : onStartSorting}
              aria-label="Ouvrir le tri"
              className="relative mx-auto w-fit max-w-full rounded-[26px] overflow-hidden shadow-[0_20px_48px_-14px_rgba(15,23,42,0.3)] active:scale-[0.985] transition-transform leading-none"
            >
              {nextPhoto ? (
                <>
                  <MediaRenderer item={nextPhoto} adaptive thumbnail maxHeightClass="max-h-[58dvh]" />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/68 via-black/22 to-transparent px-4 pb-3.5 pt-12 flex items-end justify-between gap-3 text-left leading-normal">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-white/80 tabular-nums">
                        {formatDateShortFr(nextPhoto.capturedAt)}
                        {activeFilterLabel && activeFilterLabel !== 'Toutes les photos'
                          ? ` · ${activeFilterLabel}`
                          : ''}
                      </p>
                      <p className="text-[17px] font-semibold text-white truncate leading-tight">
                        {nextPhoto.location || nextPhoto.filename}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-white/85 tabular-nums whitespace-nowrap">
                      {remainingMedia.length} restantes
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex w-[320px] max-w-full aspect-[4/3] flex-col items-center justify-center ios-card text-center p-6 leading-normal">
                  <p className="text-lg font-semibold text-slate-900">Galerie triée</p>
                  <p className="mt-1 text-xs text-slate-600 tabular-nums">
                    {processedCount} / {totalAvailable}
                  </p>
                </div>
              )}
            </button>
          </div>

          {/* Controls cleanly BELOW the photo — larger comfortable buttons */}
          <div className="shrink-0 flex flex-col items-center gap-3 pt-1 pb-1.5">
            <div className="flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                aria-label="Réglages et apparence"
                className="ios-liquid-bubble flex h-[58px] w-[58px] items-center justify-center rounded-full text-slate-900 transition-transform duration-150 active:scale-90 hover:scale-105"
              >
                <SlidersHorizontal className="h-6 w-6" strokeWidth={1.95} />
              </button>

              <button
                type="button"
                onClick={isFinished ? () => onNavigate('summary') : onStartSorting}
                aria-label={
                  isFinished ? 'Voir le bilan' : isStarted ? 'Reprendre le tri' : 'Commencer le tri'
                }
                className="ios-liquid-bubble relative flex h-[74px] w-[74px] items-center justify-center rounded-full text-[#007AFF] transition-transform duration-150 active:scale-90 hover:scale-105"
              >
                {isFinished ? (
                  <BarChart3 className="h-8 w-8" strokeWidth={2} />
                ) : (
                  <Play
                    className="h-8 w-8 translate-x-[2px]"
                    fill="rgba(0,122,255,0.16)"
                    strokeWidth={2}
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => onNavigate('trash')}
                aria-label={`Ouvrir la corbeille (${trashCount})`}
                className={`ios-liquid-bubble flex h-[58px] w-[58px] items-center justify-center rounded-full transition-transform duration-150 active:scale-90 hover:scale-105 ${
                  limitReached ? 'text-[#FF3B30] animate-liquid-pulse' : 'text-slate-900'
                }`}
                style={
                  limitReached
                    ? {
                        background:
                          'linear-gradient(145deg, rgba(255,59,48,0.2) 0%, rgba(255,59,48,0.06) 100%)',
                        borderColor: 'rgba(255, 59, 48, 0.44)',
                      }
                    : undefined
                }
              >
                <Trash2 className="h-6 w-6" strokeWidth={1.95} />
              </button>
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleCycleBatchLimit}
                aria-label={`Rappel corbeille : ${batchLimit} photos`}
                className="ios-liquid-bubble inline-flex h-10 items-center gap-2 rounded-full px-4 text-[13.5px] font-semibold tabular-nums text-slate-900 transition-transform duration-150 active:scale-90"
              >
                <Bell className="h-4 w-4 shrink-0 text-[#007AFF]" strokeWidth={2.1} />
                <span key={batchLimit} className="inline-block animate-fade-in">
                  {batchLimit}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onAccessModeChange(accessMode === 'full' ? 'limited' : 'full')}
                aria-label={`Accès galerie : ${accessMode === 'full' ? 'Complet' : 'Limité'}`}
                className="ios-liquid-bubble inline-flex h-10 items-center gap-2 rounded-full px-4 text-[13.5px] font-semibold text-slate-900 transition-transform duration-150 active:scale-90"
              >
                <Images className="h-4 w-4 shrink-0 text-[#007AFF]" strokeWidth={2.1} />
                <span key={accessMode} className="inline-block animate-fade-in">
                  {accessMode === 'full' ? 'Complet' : 'Limité'}
                </span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Settings Bottom Sheet — Clear Frosted Liquid Glass */}
      {isSettingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Réglages"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/28 p-3 pb-safe backdrop-blur-[4px] animate-fade-in"
          onClick={() => setIsSettingsOpen(false)}
        >
          <div
            className="ios-sheet-glass w-full max-w-[398px] max-h-[82dvh] flex flex-col rounded-[28px] overflow-hidden shadow-[0_24px_56px_rgba(15,34,62,0.22)] animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-white/40">
              <h2 className="text-[17px] font-semibold text-slate-900 leading-none">
                Réglages
              </h2>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                aria-label="Fermer"
                className="ios-liquid-bubble flex h-8 w-8 items-center justify-center rounded-full text-slate-900 active:scale-95"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>

            <div className="overflow-y-auto p-4 flex flex-col gap-4">
              {/* Apparence — Clair / Sombre / Système */}
              <div className="flex flex-col gap-2">
                <p className="px-1 text-[11.5px] font-semibold text-slate-600">
                  Apparence
                </p>
                <div
                  className="ios-liquid-bubble grid grid-cols-3 rounded-2xl p-1 gap-1"
                  role="radiogroup"
                  aria-label="Thème de l'application"
                >
                  {(
                    [
                      { id: 'light', label: 'Clair', Icon: Sun },
                      { id: 'dark', label: 'Sombre', Icon: Moon },
                      { id: 'system', label: 'Système', Icon: Smartphone },
                    ] as const
                  ).map(({ id, label, Icon }) => {
                    const active = themeMode === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onThemeModeChange(id)}
                        className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-2 text-[12.5px] font-semibold transition-all active:scale-95 ${
                          active
                            ? 'bg-[#007AFF]/18 text-[#007AFF] ring-1 ring-[#007AFF]/35'
                            : 'text-slate-700 hover:text-slate-900'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsSettingsOpen(false);
                    openFilePicker();
                  }}
                  className="ios-liquid-bubble flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-2xl text-[14.5px] font-semibold text-[#007AFF] active:scale-[0.98]"
                >
                  <ImagePlus className="h-5 w-5" strokeWidth={2} />
                  <span>Ajouter d’autres images</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsSettingsOpen(false);
                    openGalleryAlbumPicker();
                  }}
                  className="ios-liquid-bubble flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-2xl text-[14px] font-semibold text-slate-900 active:scale-[0.98]"
                >
                  <Images className="h-5 w-5 text-[#007AFF]" strokeWidth={2} />
                  <span>Importer un album de la galerie</span>
                </button>
              </div>

              <div className="flex flex-col gap-2">
                <PWAInstallButton />
                <button
                  type="button"
                  onClick={() => setIsShortcutGuideOpen(true)}
                  className="ios-liquid-bubble flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl text-[13.5px] font-semibold text-slate-900 active:scale-[0.98]"
                >
                  <Zap className="h-4 w-4 text-[#007AFF]" strokeWidth={2} />
                  <span>Configurer le raccourci iPhone</span>
                </button>
              </div>

              {albums.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p className="px-1 text-[11.5px] font-semibold text-slate-600">
                    Albums
                  </p>
                  <div className="rounded-2xl bg-white/20 border border-white/48 overflow-hidden divide-y divide-white/30">
                    {albums.map((album) => {
                      const isActive = sortScope === 'album' && selectedAlbum === album.name;
                      return (
                        <button
                          key={album.name}
                          type="button"
                          onClick={() => {
                            setIsSettingsOpen(false);
                            onStartWithFilter('album', album.name);
                          }}
                          className="w-full px-3 py-2.5 flex items-center justify-between gap-3 text-left active:bg-white/22 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative h-11 w-11 shrink-0 rounded-xl overflow-hidden bg-slate-200/60">
                              <MediaRenderer
                                item={album.coverItem}
                                className="h-full w-full"
                                thumbnail
                              />
                              {album.isFavorites && (
                                <span
                                  aria-hidden="true"
                                  className="absolute bottom-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-white/85 text-[#FF2D55] shadow-sm"
                                >
                                  <Heart className="h-2.5 w-2.5 fill-[#FF2D55]" strokeWidth={2} />
                                </span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-[14px] font-semibold text-slate-900 truncate">
                                {album.name}
                              </p>
                              <p className="text-[12px] text-slate-600 tabular-nums">
                                {album.count} média{album.count > 1 ? 's' : ''}
                              </p>
                            </div>
                          </div>

                          {isActive && (
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#007AFF] text-white">
                              <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  onSelectScope('all', null);
                  setIsSettingsOpen(false);
                }}
                className="ios-liquid-bubble flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl text-[13.5px] font-semibold text-slate-900 active:scale-[0.98]"
              >
                <FolderOpen className="h-4 w-4 text-[#007AFF]" strokeWidth={1.9} />
                <span>Toutes les photos</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {isShortcutGuideOpen && (
        <ShortcutGuideSheet onClose={() => setIsShortcutGuideOpen(false)} />
      )}
    </div>
  );
};
