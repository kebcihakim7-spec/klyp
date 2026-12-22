import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckSquare,
  RotateCcw,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatBytes,
  formatDateFr,
  formatDateShortFr,
  MediaItem,
  ScreenId,
} from '../types';
import { MediaRenderer } from './MediaRenderer';

const SHORTCUT_NAME = 'KlypSupprimer';

interface TrashScreenProps {
  trashMedia: MediaItem[];
  batchLimit: number;
  onRemoveFromTrash: (mediaId: string) => void;
  onRemoveManyFromTrash: (mediaIds: string[]) => void;
  onConfirmDeleteAll: (shortcutTriggered: boolean) => void;
  onConfirmDeleteMany: (mediaIds: string[], shortcutTriggered: boolean) => void;
  onConfirmDeleteSingle: (mediaId: string, shortcutTriggered: boolean) => void;
  onNavigate: (screen: ScreenId) => void;
}

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

async function dispatchShortcutDelete(items: MediaItem[]): Promise<boolean> {
  if (items.length === 0) return false;
  const payload = items
    .map((item) => `${item.filename}|${item.capturedAt}`)
    .join('\n');

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(payload);
    }
  } catch {
    // Fallback textarea copy for restricted iOS contexts
    try {
      const ta = document.createElement('textarea');
      ta.value = payload;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch {
      // Ignore copy failure
    }
  }

  if (isIosDevice()) {
    const shortcutUrl = `shortcuts://run-shortcut?name=${encodeURIComponent(
      SHORTCUT_NAME
    )}&input=clipboard`;
    const link = document.createElement('a');
    link.href = shortcutUrl;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  }

  return false;
}

export const TrashScreen: React.FC<TrashScreenProps> = ({
  trashMedia,
  batchLimit,
  onRemoveFromTrash,
  onRemoveManyFromTrash,
  onConfirmDeleteAll,
  onConfirmDeleteMany,
  onConfirmDeleteSingle,
  onNavigate,
}) => {
  const [previewItem, setPreviewItem] = useState<MediaItem | null>(null);
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmMode, setConfirmMode] = useState<'all' | 'selected' | null>(null);

  useEffect(() => {
    const validIds = new Set(trashMedia.map((i) => i.id));
    setSelectedIds((prev) => prev.filter((id) => validIds.has(id)));
    if (trashMedia.length === 0) setIsSelectMode(false);
  }, [trashMedia]);

  const totalBytes = useMemo(
    () => trashMedia.reduce((sum, item) => sum + item.sizeBytes, 0),
    [trashMedia]
  );

  const selectedItems = useMemo(() => {
    const set = new Set(selectedIds);
    return trashMedia.filter((item) => set.has(item.id));
  }, [trashMedia, selectedIds]);

  const selectedBytes = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.sizeBytes, 0),
    [selectedItems]
  );

  const limitReached = trashMedia.length >= batchLimit;
  const allSelected = trashMedia.length > 0 && selectedIds.length === trashMedia.length;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    setSelectedIds(allSelected ? [] : trashMedia.map((i) => i.id));
  };

  const handleExitSelectMode = () => {
    setIsSelectMode(false);
    setSelectedIds([]);
  };

  const handleRestoreSelected = () => {
    if (selectedIds.length === 0) return;
    onRemoveManyFromTrash(selectedIds);
    setSelectedIds([]);
    setIsSelectMode(false);
  };

  const handleConfirmModal = async () => {
    if (confirmMode === 'selected' && selectedItems.length > 0) {
      const triggered = await dispatchShortcutDelete(selectedItems);
      onConfirmDeleteMany(
        selectedItems.map((i) => i.id),
        triggered
      );
    } else if (confirmMode === 'all' && trashMedia.length > 0) {
      const triggered = await dispatchShortcutDelete(trashMedia);
      onConfirmDeleteAll(triggered);
    }
    setSelectedIds([]);
    setIsSelectMode(false);
    setConfirmMode(null);
  };

  const handleDeleteSingle = async (item: MediaItem) => {
    const triggered = await dispatchShortcutDelete([item]);
    onConfirmDeleteSingle(item.id, triggered);
    setPreviewItem(null);
  };

  const confirmCount = confirmMode === 'selected' ? selectedItems.length : trashMedia.length;
  const confirmBytes = confirmMode === 'selected' ? selectedBytes : totalBytes;

  return (
    <div
      className={`h-full overflow-y-auto overscroll-y-contain px-4 pt-2 flex flex-col gap-3 ${
        isSelectMode ? 'pb-20' : 'pb-4'
      }`}
    >
      {/* Subtitle count */}
      <p className="shrink-0 text-[12.5px] font-medium text-slate-600 tabular-nums px-0.5">
        {trashMedia.length} média{trashMedia.length > 1 ? 's' : ''} à vérifier ·{' '}
        {formatBytes(totalBytes)}
      </p>

      {trashMedia.length > 0 ? (
        <>
          {limitReached && (
            <div className="shrink-0 rounded-2xl bg-[#FF3B30]/[0.12] border border-[#FF3B30]/30 backdrop-blur-md px-4 py-3 flex items-center gap-2.5 text-[13px] font-medium text-[#D70015]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Seuil atteint ({batchLimit} photos)</span>
            </div>
          )}

          {/* Toolbar — True Transparent Liquid Glass */}
          <div className="shrink-0 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  isSelectMode ? handleExitSelectMode() : setIsSelectMode(true)
                }
                className={`ios-liquid-bubble inline-flex min-h-[44px] items-center gap-2 rounded-full px-4.5 text-[14.5px] font-semibold transition-all active:scale-95 ${
                  isSelectMode ? 'text-[#007AFF]' : 'text-slate-900'
                }`}
                style={
                  isSelectMode
                    ? {
                        background:
                          'linear-gradient(145deg, rgba(0,122,255,0.2) 0%, rgba(255,255,255,0.08) 100%)',
                        borderColor: 'rgba(0, 122, 255, 0.42)',
                      }
                    : undefined
                }
              >
                {isSelectMode ? (
                  <>
                    <X className="h-4 w-4" />
                    <span>OK</span>
                  </>
                ) : (
                  <>
                    <CheckSquare className="h-4 w-4" />
                    <span>Sélectionner</span>
                  </>
                )}
              </button>

              {isSelectMode && (
                <button
                  type="button"
                  onClick={handleToggleSelectAll}
                  className="ios-liquid-bubble inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[14px] font-medium text-slate-900 active:scale-95"
                >
                  {allSelected ? (
                    <Square className="h-4 w-4 text-slate-500" />
                  ) : (
                    <CheckSquare className="h-4 w-4 text-[#007AFF]" />
                  )}
                  <span>{allSelected ? 'Aucun' : 'Tout'}</span>
                </button>
              )}
            </div>

            {!isSelectMode && (
              <button
                type="button"
                onClick={() => setConfirmMode('all')}
                className="ios-liquid-bubble inline-flex min-h-[44px] items-center gap-2 rounded-full px-4.5 text-[14.5px] font-semibold text-[#FF3B30] active:scale-95"
                style={{
                  background:
                    'linear-gradient(145deg, rgba(255,59,48,0.18) 0%, rgba(255,59,48,0.05) 100%)',
                  borderColor: 'rgba(255, 59, 48, 0.4)',
                }}
              >
                <Trash2 className="h-4 w-4" />
                <span>Supprimer</span>
              </button>
            )}
          </div>

          {/* Clean 2-column Grid — whole page scrolls smoothly */}
          <div className="grid grid-cols-2 gap-3 content-start">
            {trashMedia.map((item) => {
              const isSelected = selectedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl overflow-hidden ios-card transition-all ${
                    isSelected ? 'ring-2 ring-[#007AFF]' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      isSelectMode ? toggleSelect(item.id) : setPreviewItem(item)
                    }
                    aria-label={
                      isSelectMode
                        ? `${isSelected ? 'Désélectionner' : 'Sélectionner'} ${item.filename}`
                        : `Prévisualiser ${item.filename}`
                    }
                    className="relative block w-full aspect-[4/3] overflow-hidden bg-slate-200/50"
                  >
                    <MediaRenderer item={item} className="h-full w-full" thumbnail />

                    {isSelectMode && (
                      <div
                        className={`absolute top-2 left-2 flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors ${
                          isSelected
                            ? 'border-[#007AFF] bg-[#007AFF] text-white'
                            : 'border-white/90 bg-black/25 text-transparent'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      </div>
                    )}
                  </button>

                  <div className="flex items-center justify-between gap-2 px-2.5 py-2">
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-slate-900 truncate">
                        {item.location || item.filename}
                      </p>
                      <p className="text-[11px] text-slate-600 tabular-nums">
                        {formatDateShortFr(item.capturedAt)}
                      </p>
                    </div>

                    {!isSelectMode && (
                      <button
                        type="button"
                        onClick={() => onRemoveFromTrash(item.id)}
                        aria-label={`Garder et retirer ${item.filename}`}
                        className="ios-liquid-bubble flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#34C759] active:scale-90"
                      >
                        <RotateCcw className="h-4 w-4" strokeWidth={2.2} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Floating Multi-Select Bar */}
          {isSelectMode && (
            <div className="fixed bottom-[98px] left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-[398px] rounded-full ios-glass p-2 pl-4 flex items-center justify-between gap-2 animate-sheet-up">
              <span className="text-[13.5px] font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                {selectedIds.length} sélectionnée{selectedIds.length > 1 ? 's' : ''}
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={handleRestoreSelected}
                  className="ios-liquid-bubble inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold text-[#34C759] disabled:opacity-40"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Garder</span>
                </button>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={() => setConfirmMode('selected')}
                  className="ios-liquid-bubble inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold text-[#FF3B30] disabled:opacity-40"
                  style={{
                    background:
                      'linear-gradient(145deg, rgba(255,59,48,0.18) 0%, rgba(255,59,48,0.05) 100%)',
                    borderColor: 'rgba(255, 59, 48, 0.4)',
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Supprimer</span>
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="mt-6 flex flex-col items-center justify-center rounded-[30px] ios-card px-6 py-16 text-center">
          <Check className="h-12 w-12 text-[#34C759] mb-3" strokeWidth={2} />
          <p className="text-[18px] font-semibold text-slate-900">Corbeille vide</p>
          <button
            type="button"
            onClick={() => onNavigate('swipe')}
            className="ios-liquid-bubble mt-6 min-h-[50px] rounded-full px-8 text-[16px] font-semibold text-[#007AFF] active:scale-95"
          >
            Trier
          </button>
        </div>
      )}

      {/* Preview Modal */}
      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Prévisualisation de ${previewItem.filename}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm animate-fade-in"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="ios-sheet-glass relative w-fit max-w-[min(92vw,398px)] overflow-hidden rounded-3xl p-2 shadow-[0_24px_56px_rgba(15,34,62,0.28)] animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewItem(null)}
              aria-label="Fermer"
              className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full ios-glass-dark text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="rounded-2xl overflow-hidden leading-none">
              <MediaRenderer
                item={previewItem}
                interactiveVideo
                adaptive
                autoPlay={previewItem.type === 'video'}
              />
            </div>

            <div className="px-2 pt-3 pb-1.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-slate-900 truncate">
                  {previewItem.location || previewItem.filename}
                </p>
                <p className="text-[11px] text-slate-600 tabular-nums">
                  {formatDateFr(previewItem.capturedAt)} · {formatBytes(previewItem.sizeBytes)}
                </p>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onRemoveFromTrash(previewItem.id);
                    setPreviewItem(null);
                  }}
                  className="ios-liquid-bubble inline-flex min-h-[38px] items-center justify-center rounded-xl px-3 text-[12px] font-semibold text-[#34C759] active:scale-95"
                >
                  <span>Garder</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteSingle(previewItem)}
                  className="ios-liquid-bubble inline-flex min-h-[38px] items-center justify-center rounded-xl px-3 text-[12px] font-semibold text-[#FF3B30] active:scale-95"
                  style={{
                    background:
                      'linear-gradient(145deg, rgba(255,59,48,0.18) 0%, rgba(255,59,48,0.05) 100%)',
                    borderColor: 'rgba(255, 59, 48, 0.4)',
                  }}
                >
                  Supprimer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Action Sheet Confirmation — Launches iPhone Shortcut */}
      {confirmMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirmer la suppression"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/28 p-3 pb-safe backdrop-blur-[4px] animate-fade-in"
          onClick={() => setConfirmMode(null)}
        >
          <div
            className="w-full max-w-[398px] flex flex-col gap-2 animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="ios-sheet-glass rounded-2xl overflow-hidden text-center shadow-[0_20px_50px_rgba(15,34,62,0.22)]"
            >
              <div className="px-4 py-4 border-b border-white/40">
                <p className="text-[14px] font-semibold text-slate-900">
                  Supprimer {confirmCount} {confirmCount > 1 ? 'médias' : 'média'} ?
                </p>
                <p className="mt-0.5 text-[12px] text-slate-600 tabular-nums">
                  {formatBytes(confirmBytes)} · Copie la liste et lance le Raccourci iPhone
                </p>
              </div>
              <button
                type="button"
                onClick={handleConfirmModal}
                className="min-h-[52px] w-full text-[17px] font-semibold text-[#FF3B30] active:bg-white/20"
              >
                Supprimer via Raccourcis
              </button>
            </div>
            <button
              type="button"
              onClick={() => setConfirmMode(null)}
              className="ios-liquid-bubble min-h-[52px] w-full rounded-2xl text-[17px] font-semibold text-[#007AFF] active:scale-[0.99]"
            >
              Annuler
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
