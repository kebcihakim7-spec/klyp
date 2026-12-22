import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Dices,
  Folder,
  FolderOpen,
  Heart,
  Image as ImageIcon,
  ImagePlus,
  Images,
  MonitorPlay,
  MoreHorizontal,
  RotateCcw,
  Scan,
  ThumbsUp,
  Trash2,
  Undo2,
  Video,
  X,
} from 'lucide-react';
import {
  Decision,
  FAVORITES_ALBUM_NAME,
  formatDateShortFr,
  formatTimeFr,
  MediaItem,
  ScreenId,
  SmartFilterId,
  SortOrder,
  SortScope,
} from '../types';
import { buildRecentAndUtilityTiles, SmartTileData } from '../lib/smartFilters';
import { AlbumSummary } from './HomeScreen';
import { MediaRenderer } from './MediaRenderer';

interface SwipeScreenProps {
  currentMedia: MediaItem | null;
  upcomingMedia: MediaItem[];
  accessVisibleMedia: MediaItem[];
  totalAvailable: number;
  totalLibraryCount: number;
  totalLibraryRemaining: number;
  processedCount: number;
  trashCount: number;
  batchLimit: number;
  sortOrder: SortOrder;
  sortScope: SortScope;
  selectedAlbum: string | null;
  activeFilterLabel?: string | null;
  albums: AlbumSummary[];
  canUndo: boolean;
  playToggleSignal: number;
  onChangeSortOrder: (order: SortOrder) => void;
  onSelectScope: (scope: SortScope, albumName: string | null) => void;
  onStartWithFilter: (filter: SmartFilterId, albumName?: string | null) => void;
  onImportFiles: (files: FileList | File[]) => void;
  onOpenGalleryAlbumHint?: () => void;
  onDecide: (mediaId: string, decision: Decision) => void;
  onUndo: () => void;
  onNavigate: (screen: ScreenId) => void;
  onResetSession: () => void;
}

interface FlyingCard {
  flightId: number;
  item: MediaItem;
  decision: Decision;
  startX: number;
  startY: number;
  startRot: number;
  fromButton: boolean;
}

const SWIPE_THRESHOLD = 85;

function getUtilityIcon(id: SmartFilterId) {
  switch (id) {
    case 'shuffle':
      return Dices;
    case 'favorites':
      return Heart;
    case 'screenshots':
      return Scan;
    case 'videos':
      return Video;
    case 'photos':
      return ImageIcon;
    case 'recordings':
      return MonitorPlay;
    case 'last7days':
      return MoreHorizontal;
    default:
      return Folder;
  }
}

export const SwipeScreen: React.FC<SwipeScreenProps> = ({
  currentMedia,
  upcomingMedia,
  accessVisibleMedia,
  totalAvailable,
  totalLibraryCount,
  totalLibraryRemaining,
  processedCount,
  trashCount,
  batchLimit,
  sortOrder,
  sortScope,
  selectedAlbum,
  activeFilterLabel,
  albums,
  canUndo,
  playToggleSignal,
  onChangeSortOrder,
  onSelectScope,
  onStartWithFilter,
  onImportFiles,
  onOpenGalleryAlbumHint,
  onDecide,
  onUndo,
  onNavigate,
  onResetSession,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sheetFileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isAlbumSheetOpen, setIsAlbumSheetOpen] = useState(false);
  const [flyingCards, setFlyingCards] = useState<FlyingCard[]>([]);
  const [litState, setLitState] = useState<{ btn: 'trash' | 'undo' | 'keep'; seq: number } | null>(
    null
  );
  const [burstSignal, setBurstSignal] = useState<{ id: number; type: Decision } | null>(null);

  const startPointRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const flightCounterRef = useRef(0);
  const litCounterRef = useRef(0);
  const litTimerRef = useRef<number | null>(null);
  const cleanupTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      if (litTimerRef.current) window.clearTimeout(litTimerRef.current);
      cleanupTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const flashButton = useCallback((btn: 'trash' | 'undo' | 'keep') => {
    if (litTimerRef.current) window.clearTimeout(litTimerRef.current);
    litCounterRef.current += 1;
    setLitState({ btn, seq: litCounterRef.current });
    litTimerRef.current = window.setTimeout(() => {
      setLitState(null);
    }, 560);
  }, []);

  const triggerDecision = useCallback(
    (decision: Decision, fromDrag?: { x: number; y: number }) => {
      if (!currentMedia) return;
      const fromButton = !fromDrag;
      const startX = fromDrag ? fromDrag.x : 0;
      const startY = fromDrag ? fromDrag.y : 0;
      const startRot = startX * 0.04;

      flightCounterRef.current += 1;
      const flightId = flightCounterRef.current;

      setFlyingCards((prev) => [
        ...prev.slice(-3),
        { flightId, item: currentMedia, decision, startX, startY, startRot, fromButton },
      ]);

      dragOffsetRef.current = { x: 0, y: 0 };
      setDragOffset({ x: 0, y: 0 });
      setIsDragging(false);

      flashButton(decision);
      setBurstSignal({ id: flightId, type: decision });

      onDecide(currentMedia.id, decision);

      const timer = window.setTimeout(() => {
        setFlyingCards((prev) => prev.filter((c) => c.flightId !== flightId));
        cleanupTimersRef.current = cleanupTimersRef.current.filter((t) => t !== timer);
      }, 600);
      cleanupTimersRef.current.push(timer);
    },
    [currentMedia, onDecide, flashButton]
  );

  const handleUndoClick = useCallback(() => {
    if (!canUndo) return;
    flashButton('undo');
    onUndo();
  }, [canUndo, onUndo, flashButton]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<Decision>).detail;
      if (detail === 'keep' || detail === 'trash') {
        triggerDecision(detail);
      }
    };
    window.addEventListener('photoswipe:trigger-decision', handler);
    return () => window.removeEventListener('photoswipe:trigger-decision', handler);
  }, [triggerDecision]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!currentMedia) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    startPointRef.current = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!startPointRef.current || e.pointerId !== startPointRef.current.pointerId) return;
    const dx = e.clientX - startPointRef.current.x;
    const dy = (e.clientY - startPointRef.current.y) * 0.16;
    dragOffsetRef.current = { x: dx, y: dy };
    setDragOffset({ x: dx, y: dy });
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!startPointRef.current || e.pointerId !== startPointRef.current.pointerId) return;
    const dx = e.clientX - startPointRef.current.x;
    const dy = (e.clientY - startPointRef.current.y) * 0.16;
    startPointRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    if (dx <= -SWIPE_THRESHOLD) {
      triggerDecision('trash', { x: dx, y: dy });
    } else if (dx >= SWIPE_THRESHOLD) {
      triggerDecision('keep', { x: dx, y: dy });
    } else {
      dragOffsetRef.current = { x: 0, y: 0 };
      setIsDragging(false);
      setDragOffset({ x: 0, y: 0 });
    }
  };

  const keepRatio = Math.max(0, Math.min(1, dragOffset.x / SWIPE_THRESHOLD));
  const trashRatio = Math.max(0, Math.min(1, -dragOffset.x / SWIPE_THRESHOLD));

  const cardTransform = `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0) rotate(${dragOffset.x * 0.04}deg)`;

  const fillRatio = batchLimit > 0 ? Math.min(1, trashCount / batchLimit) : 0;
  const fillPct = Math.round(fillRatio * 100);
  const limitReached = trashCount >= batchLimit;

  // Progressive liquid fill: iOS Green -> Amber -> Red
  const liquidColor =
    fillRatio >= 0.85
      ? 'rgba(255, 59, 48, 0.86)'
      : fillRatio >= 0.5
        ? 'rgba(255, 149, 0, 0.84)'
        : 'rgba(52, 199, 89, 0.8)';
  const liquidWaveColor =
    fillRatio >= 0.85
      ? 'rgba(255, 59, 48, 0.56)'
      : fillRatio >= 0.5
        ? 'rgba(255, 149, 0, 0.52)'
        : 'rgba(52, 199, 89, 0.48)';
  const useLightGaugeIcon = fillPct >= 50;

  const isAlbumActive = sortScope === 'album' && Boolean(selectedAlbum);
  const isFavoritesActive = isAlbumActive && selectedAlbum === FAVORITES_ALBUM_NAME;

  const { recent: recentTiles, utilities: utilityTiles } = useMemo(
    () => buildRecentAndUtilityTiles(accessVisibleMedia),
    [accessVisibleMedia]
  );

  const customAlbums = useMemo(
    () => albums.filter((a) => !a.isFavorites && a.name !== FAVORITES_ALBUM_NAME),
    [albums]
  );

  const handleUtilityTap = (tile: SmartTileData) => {
    setIsAlbumSheetOpen(false);
    if (tile.count === 0) {
      sheetFileInputRef.current?.click();
      return;
    }
    onStartWithFilter(tile.id, tile.albumName ?? null);
  };

  return (
    <div className="relative h-full flex flex-col justify-between px-2 pb-1.5 overflow-hidden">
      {/* Shared hidden gallery picker for the Albums/Utilitaires bottom sheet */}
      <input
        ref={sheetFileInputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        onChange={(e) => {
          const picked = e.target.files ? Array.from(e.target.files) : [];
          e.target.value = '';
          if (picked.length > 0) onImportFiles(picked);
        }}
        className="hidden"
        aria-hidden="true"
      />
      {/* Subtle directional glow tint (live drag) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-150"
        style={{
          background:
            'radial-gradient(circle at 80% 45%, rgba(52, 199, 89, 0.3), transparent 65%)',
          opacity: keepRatio,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-150"
        style={{
          background:
            'radial-gradient(circle at 20% 45%, rgba(255, 59, 48, 0.3), transparent 65%)',
          opacity: trashRatio,
        }}
      />
      {/* Fluid swipe glow pulse (button tap & release) */}
      {burstSignal && (
        <div
          key={`glow-${burstSignal.id}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 animate-swipe-glow"
          style={{
            background:
              burstSignal.type === 'keep'
                ? 'radial-gradient(circle at 80% 45%, rgba(52, 199, 89, 0.34), transparent 66%)'
                : 'radial-gradient(circle at 20% 45%, rgba(255, 59, 48, 0.34), transparent 66%)',
          }}
        />
      )}

      {/* Top Liquid Glass Bar (Compact Date · Dices · Album · Liquid Trash · Close) */}
      <div className="relative z-20 shrink-0 flex items-center gap-2 px-1.5 pt-1 pb-1.5">
        {/* Date & time pill (or active smart filter / album label) */}
        <div className="ios-liquid-bubble flex h-[44px] w-fit max-w-[172px] min-w-0 shrink items-center justify-center rounded-full px-3.5 text-center">
          {currentMedia ? (
            <span className="text-[12.5px] font-semibold leading-none text-slate-900 whitespace-nowrap truncate max-w-full tabular-nums">
              {activeFilterLabel && activeFilterLabel !== 'Toutes les photos'
                ? activeFilterLabel
                : `${formatDateShortFr(currentMedia.capturedAt)} · ${formatTimeFr(currentMedia.capturedAt)}`}
            </span>
          ) : (
            <span className="text-[12.5px] font-semibold text-slate-900 whitespace-nowrap truncate tabular-nums">
              {activeFilterLabel || (isAlbumActive && selectedAlbum ? selectedAlbum : 'Terminé')}
            </span>
          )}
        </div>

        {/* Direct Dice toggle (Par ordre ↔ Aléatoire) */}
        <button
          type="button"
          onClick={() =>
            onChangeSortOrder(sortOrder === 'random' ? 'chronological' : 'random')
          }
          aria-label={
            sortOrder === 'random'
              ? 'Ordre aléatoire actif — passer par ordre'
              : 'Tri par ordre actif — passer en aléatoire'
          }
          aria-pressed={sortOrder === 'random'}
          className={`ios-liquid-bubble flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-90 ${
            sortOrder === 'random' ? 'text-[#007AFF]' : 'text-slate-900'
          }`}
          style={
            sortOrder === 'random'
              ? {
                  background:
                    'linear-gradient(145deg, rgba(0,122,255,0.2) 0%, rgba(255,255,255,0.08) 100%)',
                  borderColor: 'rgba(0, 122, 255, 0.42)',
                }
              : undefined
          }
        >
          <Dices className="h-[20px] w-[20px]" strokeWidth={1.95} />
        </button>

        {/* Album picker round button */}
        <button
          type="button"
          onClick={() => setIsAlbumSheetOpen(true)}
          aria-label={
            isAlbumActive && selectedAlbum
              ? `Album actif : ${selectedAlbum} — changer d'album`
              : 'Choisir un album à trier'
          }
          aria-pressed={isAlbumActive}
          className={`ios-liquid-bubble flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-90 ${
            isFavoritesActive
              ? 'text-[#FF2D55]'
              : isAlbumActive
                ? 'text-[#007AFF]'
                : 'text-slate-900'
          }`}
          style={
            isFavoritesActive
              ? {
                  background:
                    'linear-gradient(145deg, rgba(255,45,85,0.2) 0%, rgba(255,255,255,0.08) 100%)',
                  borderColor: 'rgba(255, 45, 85, 0.4)',
                }
              : isAlbumActive
                ? {
                    background:
                      'linear-gradient(145deg, rgba(0,122,255,0.2) 0%, rgba(255,255,255,0.08) 100%)',
                    borderColor: 'rgba(0, 122, 255, 0.42)',
                  }
                : undefined
          }
        >
          {isFavoritesActive ? (
            <Heart className="h-[19px] w-[19px] fill-[#FF2D55]/25" strokeWidth={2} />
          ) : (
            <FolderOpen className="h-[20px] w-[20px]" strokeWidth={1.95} />
          )}
        </button>

        {/* Pure ROUND liquid-fill trash gauge */}
        <button
          type="button"
          onClick={() => onNavigate('trash')}
          aria-label={`Ouvrir la corbeille (${trashCount} sur ${batchLimit})`}
          className={`ios-liquid-bubble relative flex h-[44px] w-[44px] shrink-0 items-center justify-center overflow-hidden rounded-full transition-transform active:scale-90 ${
            limitReached ? 'animate-liquid-pulse' : ''
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 transition-[height,background-color] duration-500 ease-out"
            style={{
              height: `${trashCount === 0 ? 0 : Math.max(20, fillPct)}%`,
              backgroundColor: liquidColor,
            }}
          >
            {trashCount > 0 && fillPct < 100 && (
              <svg
                viewBox="0 0 200 18"
                preserveAspectRatio="none"
                className="absolute -top-[7px] left-0 h-[9px] w-[200%] animate-liquid-wave"
                aria-hidden="true"
              >
                <path
                  d="M0,9 C25,0 50,18 75,9 C100,0 125,18 150,9 C175,0 200,18 200,9 L200,18 L0,18 Z"
                  fill={liquidWaveColor}
                />
                <path
                  d="M0,11 C25,3 50,18 75,11 C100,3 125,18 150,11 C175,3 200,18 200,11 L200,18 L0,18 Z"
                  fill={liquidColor}
                />
              </svg>
            )}
          </div>

          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-1.5 top-[2px] h-[38%] rounded-full bg-gradient-to-b from-white/55 to-transparent"
          />

          <Trash2
            className={`relative z-10 h-[19px] w-[19px] transition-colors duration-300 ${
              useLightGaugeIcon
                ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]'
                : 'text-slate-900'
            }`}
            strokeWidth={1.95}
          />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('home')}
          aria-label="Retour à l'accueil"
          className="ml-auto ios-liquid-bubble flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full text-slate-900 active:scale-90 transition-transform"
        >
          <X className="h-[20px] w-[20px]" strokeWidth={2} />
        </button>
      </div>

      {/* Swipe Stage */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center">
        {currentMedia || flyingCards.length > 0 ? (
          <>
            <div className="relative flex w-full flex-1 min-h-0 items-center justify-center py-0.5 select-none touch-pan-y">

              {/* Underlying next card */}
              {upcomingMedia[0] && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-1/2 max-w-[94%] rounded-[26px] overflow-hidden opacity-45"
                  style={{
                    transform: 'translate(-50%, -50%) scale(0.93)',
                  }}
                >
                  <div className="rounded-[26px] overflow-hidden leading-none shadow-sm">
                    <MediaRenderer
                      item={upcomingMedia[0]}
                      adaptive
                      thumbnail
                      maxHeightClass="max-h-[calc(100dvh-294px)]"
                    />
                  </div>
                </div>
              )}

              {/* Current Interactive Card */}
              {currentMedia && (
                <div
                  key={currentMedia.id}
                  role="region"
                  aria-label={`Photo actuelle : ${currentMedia.filename}`}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerEnd}
                  onPointerCancel={handlePointerEnd}
                  className={`relative z-10 w-fit max-w-full rounded-[26px] overflow-hidden cursor-grab active:cursor-grabbing will-change-transform bg-slate-900 shadow-[0_22px_52px_-14px_rgba(15,23,42,0.32)] ${
                    !isDragging && dragOffset.x === 0 ? 'animate-card-enter' : ''
                  }`}
                  style={{
                    transform: isDragging || dragOffset.x !== 0 ? cardTransform : undefined,
                    transition: isDragging
                      ? 'none'
                      : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                    touchAction: 'none',
                  }}
                >
                  <div className="relative leading-none">
                    <MediaRenderer
                      item={currentMedia}
                      interactiveVideo
                      playToggleSignal={playToggleSignal}
                      adaptive
                      maxHeightClass="max-h-[calc(100dvh-294px)]"
                    />
                  </div>
                </div>
              )}

              {/* Decoupled GPU-only flying cards — silky gesture trajectory */}
              {flyingCards.map((fc) => (
                <div
                  key={fc.flightId}
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 w-fit max-w-full rounded-[26px] overflow-hidden will-change-transform bg-slate-900 ${
                    fc.fromButton
                      ? fc.decision === 'keep'
                        ? 'animate-card-btn-swipe-keep'
                        : 'animate-card-btn-swipe-trash'
                      : fc.decision === 'keep'
                        ? 'animate-card-fly-keep'
                        : 'animate-card-fly-trash'
                  }`}
                  style={
                    {
                      '--fly-x': `${fc.startX}px`,
                      '--fly-y': `${fc.startY}px`,
                      '--fly-rot': `${fc.startRot}deg`,
                      boxShadow:
                        fc.decision === 'keep'
                          ? '0 22px 48px -12px rgba(52, 199, 89, 0.46)'
                          : '0 22px 48px -12px rgba(255, 59, 48, 0.46)',
                    } as React.CSSProperties
                  }
                >
                  <div className="relative leading-none">
                    <MediaRenderer
                      item={fc.item}
                      adaptive
                      thumbnail
                      maxHeightClass="max-h-[calc(100dvh-294px)]"
                    />
                  </div>
                </div>
              ))}

              {/* LEFT Revealed Overlay — "Conserver" (live drag) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 z-30 -translate-y-1/2 flex flex-col items-center gap-1"
                style={{
                  opacity: keepRatio > 0.06 ? Math.min(1, keepRatio * 1.15) : 0,
                  transform: `translate3d(0, -50%, 0) scale(${0.75 + keepRatio * 0.25})`,
                  transition: isDragging
                    ? 'none'
                    : 'opacity 140ms ease, transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <ThumbsUp
                  className="h-13 w-13 text-[#34C759] drop-shadow-[0_6px_22px_rgba(52,199,89,0.55)]"
                  fill="#34C759"
                  strokeWidth={1.5}
                />
                <span className="text-[26px] font-bold tracking-[-0.02em] text-[#34C759] drop-shadow-[0_2px_12px_rgba(255,255,255,0.95)]">
                  Conserver
                </span>
              </div>

              {/* LEFT Overlay Pulse — "Conserver" (button tap) */}
              {burstSignal?.type === 'keep' && (
                <div
                  key={`stamp-keep-${burstSignal.id}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-4 top-1/2 z-30 flex flex-col items-center gap-1 animate-swipe-stamp"
                >
                  <ThumbsUp
                    className="h-13 w-13 text-[#34C759] drop-shadow-[0_6px_22px_rgba(52,199,89,0.55)]"
                    fill="#34C759"
                    strokeWidth={1.5}
                  />
                  <span className="text-[26px] font-bold tracking-[-0.02em] text-[#34C759] drop-shadow-[0_2px_12px_rgba(255,255,255,0.95)]">
                    Conserver
                  </span>
                </div>
              )}

              {/* RIGHT Revealed Overlay — "Supprimer" (live drag) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-4 top-1/2 z-30 -translate-y-1/2 flex flex-col items-center gap-1"
                style={{
                  opacity: trashRatio > 0.06 ? Math.min(1, trashRatio * 1.15) : 0,
                  transform: `translate3d(0, -50%, 0) scale(${0.75 + trashRatio * 0.25})`,
                  transition: isDragging
                    ? 'none'
                    : 'opacity 140ms ease, transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <Trash2
                  className="h-13 w-13 text-[#FF3B30] drop-shadow-[0_6px_22px_rgba(255,59,48,0.55)]"
                  fill="#FF3B30"
                  strokeWidth={1.5}
                />
                <span className="text-[26px] font-bold tracking-[-0.02em] text-[#FF3B30] drop-shadow-[0_2px_12px_rgba(255,255,255,0.95)]">
                  Supprimer
                </span>
              </div>

              {/* RIGHT Overlay Pulse — "Supprimer" (button tap) */}
              {burstSignal?.type === 'trash' && (
                <div
                  key={`stamp-trash-${burstSignal.id}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-4 top-1/2 z-30 flex flex-col items-center gap-1 animate-swipe-stamp"
                >
                  <Trash2
                    className="h-13 w-13 text-[#FF3B30] drop-shadow-[0_6px_22px_rgba(255,59,48,0.55)]"
                    fill="#FF3B30"
                    strokeWidth={1.5}
                  />
                  <span className="text-[26px] font-bold tracking-[-0.02em] text-[#FF3B30] drop-shadow-[0_2px_12px_rgba(255,255,255,0.95)]">
                    Supprimer
                  </span>
                </div>
              )}
            </div>

            {/* Larger Round True Transparent Liquid Glass Action Buttons */}
            <div className="relative z-10 shrink-0 pt-2 pb-1 flex items-start justify-center gap-7">
              <div className="flex flex-col items-center gap-1.5">
                <button
                  key={litState?.btn === 'trash' ? `trash-${litState.seq}` : 'trash-idle'}
                  type="button"
                  onClick={() => triggerDecision('trash')}
                  disabled={!currentMedia}
                  aria-label="Supprimer cette photo"
                  className={`ios-liquid-bubble flex h-[68px] w-[68px] items-center justify-center rounded-full disabled:opacity-40 ${
                    litState?.btn === 'trash'
                      ? 'animate-ignite-red text-white'
                      : 'text-[#FF3B30]'
                  }`}
                >
                  <Trash2 className="h-[26px] w-[26px]" strokeWidth={2} />
                </button>
                <span className="text-[12px] font-semibold text-slate-600">Corbeille</span>
              </div>

              <div className="flex flex-col items-center gap-1.5 pt-1.5">
                <button
                  key={litState?.btn === 'undo' ? `undo-${litState.seq}` : 'undo-idle'}
                  type="button"
                  onClick={handleUndoClick}
                  disabled={!canUndo}
                  aria-label="Annuler la dernière décision"
                  className={`ios-liquid-bubble flex h-[56px] w-[56px] items-center justify-center rounded-full disabled:opacity-35 disabled:cursor-not-allowed ${
                    litState?.btn === 'undo'
                      ? 'animate-ignite-blue text-white'
                      : 'text-[#007AFF]'
                  }`}
                >
                  <Undo2 className="h-[22px] w-[22px]" strokeWidth={2} />
                </button>
                <span className="text-[12px] font-semibold text-slate-600">Annuler</span>
              </div>

              <div className="flex flex-col items-center gap-1.5">
                <button
                  key={litState?.btn === 'keep' ? `keep-${litState.seq}` : 'keep-idle'}
                  type="button"
                  onClick={() => triggerDecision('keep')}
                  disabled={!currentMedia}
                  aria-label="Conserver cette photo"
                  className={`ios-liquid-bubble flex h-[68px] w-[68px] items-center justify-center rounded-full disabled:opacity-40 ${
                    litState?.btn === 'keep'
                      ? 'animate-ignite-green text-white'
                      : 'text-[#34C759]'
                  }`}
                >
                  <Check className="h-[28px] w-[28px]" strokeWidth={2.4} />
                </button>
                <span className="text-[12px] font-semibold text-slate-600">Garder</span>
              </div>
            </div>
          </>
        ) : totalLibraryCount === 0 ? (
          <div className="mx-2 flex w-full max-w-[344px] flex-col items-center justify-center rounded-[34px] ios-liquid-bubble px-7 py-11 text-center gap-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              onChange={(e) => {
                const picked = e.target.files ? Array.from(e.target.files) : [];
                e.target.value = '';
                if (picked.length > 0) onImportFiles(picked);
              }}
              className="hidden"
              aria-hidden="true"
            />
            <span className="flex h-18 w-18 items-center justify-center rounded-full bg-[#007AFF]/16 text-[#007AFF] ring-1 ring-[#007AFF]/28">
              <ImagePlus className="h-8 w-8" strokeWidth={1.9} />
            </span>
            <p className="text-[19px] font-bold text-slate-900">Aucune image importée</p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="ios-liquid-bubble min-h-[52px] w-full rounded-2xl px-6 text-[16px] font-semibold text-[#007AFF] active:scale-[0.98]"
            >
              Importer des images
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenGalleryAlbumHint?.();
                fileInputRef.current?.click();
              }}
              className="ios-liquid-bubble inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-[14.5px] font-semibold text-slate-900 active:scale-[0.98]"
            >
              <Images className="h-4.5 w-4.5 text-[#007AFF]" strokeWidth={2} />
              <span>Importer un album (Galerie)</span>
            </button>
          </div>
        ) : (
          <div className="mx-2 flex w-full max-w-[388px] flex-col items-center justify-center rounded-3xl ios-card px-6 py-10 text-center">
            <CheckCircle2 className="h-11 w-11 text-[#34C759] mb-3" strokeWidth={1.6} />
            <h2 className="text-[22px] font-bold tracking-tight text-slate-900">
              {activeFilterLabel && activeFilterLabel !== 'Toutes les photos'
                ? `${activeFilterLabel} trié`
                : isAlbumActive && selectedAlbum
                  ? `${selectedAlbum} trié`
                  : 'Galerie triée'}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 tabular-nums">
              {processedCount} / {totalAvailable} médias traités
            </p>

            <div className="mt-6 flex flex-col gap-2.5 w-full">
              {isAlbumActive && (
                <button
                  type="button"
                  onClick={() => setIsAlbumSheetOpen(true)}
                  className="ios-liquid-bubble min-h-[48px] w-full rounded-2xl px-5 text-[14.5px] font-semibold text-[#007AFF] active:scale-[0.98]"
                >
                  Choisir un autre album
                </button>
              )}

              {trashCount > 0 ? (
                <button
                  type="button"
                  onClick={() => onNavigate('trash')}
                  className="ios-liquid-bubble min-h-[48px] w-full rounded-2xl px-5 text-[14.5px] font-semibold text-[#007AFF] active:scale-[0.98]"
                >
                  Vérifier la corbeille ({trashCount})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('summary')}
                  className="ios-liquid-bubble min-h-[48px] w-full rounded-2xl px-5 text-[14.5px] font-semibold text-[#007AFF] active:scale-[0.98]"
                >
                  Voir le bilan
                </button>
              )}

              {isAlbumActive ? (
                <button
                  type="button"
                  onClick={() => onSelectScope('all', null)}
                  className="ios-liquid-bubble inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl text-sm font-semibold text-slate-700 active:scale-[0.98]"
                >
                  <Images className="h-4 w-4" />
                  <span>Toutes les photos</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onResetSession}
                  className="ios-liquid-bubble inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl text-sm font-semibold text-slate-700 active:scale-[0.98]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Recommencer</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Utilitaires & Albums Picker Bottom Sheet — Opened by the Folder button next to Trash */}
      {isAlbumSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Utilitaires et albums"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/32 p-3 pb-safe backdrop-blur-[5px] animate-fade-in"
          onClick={() => setIsAlbumSheetOpen(false)}
        >
          <div
            className="ios-sheet-glass w-full max-w-[404px] max-h-[84dvh] flex flex-col rounded-[28px] overflow-hidden shadow-[0_24px_56px_rgba(15,34,62,0.28)] animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 px-5 pt-4 pb-3 border-b border-white/40">
              <h2 className="text-[20px] font-extrabold tracking-[-0.02em] text-slate-900 leading-none">
                Utilitaires
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onOpenGalleryAlbumHint?.();
                    sheetFileInputRef.current?.click();
                  }}
                  aria-label="Importer depuis la galerie Photos"
                  className="ios-liquid-bubble inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold text-[#007AFF] active:scale-95"
                >
                  <ImagePlus className="h-4 w-4" strokeWidth={2} />
                  <span>Importer</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAlbumSheetOpen(false)}
                  aria-label="Fermer"
                  className="ios-liquid-bubble flex h-9 w-9 items-center justify-center rounded-full text-slate-900 active:scale-95"
                >
                  <X className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto overscroll-y-contain p-4 flex flex-col gap-4">
              {/* All photos quick pill */}
              <button
                type="button"
                onClick={() => {
                  onSelectScope('all', null);
                  setIsAlbumSheetOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-3 text-left transition-colors ${
                  !isAlbumActive && (!activeFilterLabel || activeFilterLabel === 'Toutes les photos')
                    ? 'bg-[#007AFF]/14 border-[#007AFF]/42'
                    : 'bg-white/20 border-white/48 active:bg-white/30'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#007AFF]/14 text-[#007AFF]">
                    <Images className="h-5 w-5" strokeWidth={1.9} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-slate-900 truncate">
                      Toutes les photos
                    </p>
                    <p className="text-[12px] text-slate-600 tabular-nums">
                      {totalLibraryRemaining > 0
                        ? `${totalLibraryRemaining} à trier · ${totalLibraryCount} au total`
                        : `${totalLibraryCount} média${totalLibraryCount > 1 ? 's' : ''}`}
                    </p>
                  </div>
                </div>
                {!isAlbumActive &&
                  (!activeFilterLabel || activeFilterLabel === 'Toutes les photos') && (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#007AFF] text-white">
                      <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                    </span>
                  )}
              </button>

              {/* Section: Récent (3-column grid) */}
              <section className="flex flex-col gap-2.5">
                <h3 className="text-[15.5px] font-bold tracking-[-0.015em] text-slate-900 leading-none px-0.5">
                  Récent
                </h3>
                <div className="grid grid-cols-3 gap-2.5">
                  {recentTiles.map((tile) => {
                    const isEmpty = tile.count === 0;
                    return (
                      <button
                        key={tile.id}
                        type="button"
                        onClick={() => handleUtilityTap(tile)}
                        className={`flex flex-col gap-1.5 text-left transition-transform active:scale-[0.95] ${
                          isEmpty ? 'opacity-55' : ''
                        }`}
                      >
                        <div className="relative w-full aspect-[3/4] rounded-[16px] overflow-hidden ios-card border border-white/25">
                          {tile.coverItem ? (
                            <MediaRenderer item={tile.coverItem} className="h-full w-full" thumbnail />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-slate-500/12">
                              <MoreHorizontal className="h-6 w-6 text-slate-600/80" strokeWidth={1.8} />
                            </div>
                          )}
                          {tile.coverItem && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-black/58 via-black/18 to-transparent"
                            />
                          )}
                          {tile.dateBadge ? (
                            <div className="pointer-events-none absolute top-2 left-2 flex flex-col leading-none text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]">
                              <span className="text-[9.5px] font-bold uppercase opacity-95">
                                {tile.dateBadge.month}
                              </span>
                              <span className="text-[16px] font-extrabold tabular-nums mt-[1px]">
                                {tile.dateBadge.day}
                              </span>
                            </div>
                          ) : (
                            <div className="pointer-events-none absolute top-2 left-2 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
                              <MoreHorizontal className="h-5 w-5" strokeWidth={2.2} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 px-0.5 leading-tight">
                          <p className="text-[12px] font-bold text-slate-900 truncate">{tile.label}</p>
                          <p className="text-[11px] font-medium text-slate-600 tabular-nums">
                            {tile.count}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Section: Utilitaires (3-column grid) */}
              <section className="flex flex-col gap-2.5">
                <h3 className="text-[15.5px] font-bold tracking-[-0.015em] text-slate-900 leading-none px-0.5">
                  Utilitaires
                </h3>
                <div className="grid grid-cols-3 gap-2.5">
                  {utilityTiles.map((tile) => {
                    const Icon = getUtilityIcon(tile.id);
                    const isEmpty = tile.count === 0;
                    const fillIcon = tile.id === 'favorites' || tile.id === 'videos';
                    const blurCover = tile.id === 'shuffle';
                    return (
                      <button
                        key={tile.id}
                        type="button"
                        onClick={() => handleUtilityTap(tile)}
                        className={`flex flex-col gap-1.5 text-left transition-transform active:scale-[0.95] ${
                          isEmpty ? 'opacity-55' : ''
                        }`}
                      >
                        <div className="relative w-full aspect-[3/4] rounded-[16px] overflow-hidden ios-card border border-white/25">
                          {tile.coverItem ? (
                            <div
                              className={`h-full w-full ${
                                blurCover ? 'scale-110 blur-[5px] saturate-110' : ''
                              }`}
                            >
                              <MediaRenderer
                                item={tile.coverItem}
                                className="h-full w-full"
                                thumbnail
                              />
                            </div>
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-slate-500/12">
                              <Icon className="h-6 w-6 text-slate-600/80" strokeWidth={1.7} />
                            </div>
                          )}
                          {tile.coverItem && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-black/58 via-black/18 to-transparent"
                            />
                          )}
                          <div className="pointer-events-none absolute top-2 left-2 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
                            <Icon
                              className={`h-[19px] w-[19px] ${
                                fillIcon ? 'fill-white text-white' : ''
                              }`}
                              strokeWidth={2.1}
                            />
                          </div>
                        </div>
                        <div className="min-w-0 px-0.5 leading-tight">
                          <p className="text-[12px] font-bold text-slate-900 truncate">{tile.label}</p>
                          <p className="text-[11px] font-medium text-slate-600 tabular-nums">
                            {tile.count}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Section: Albums (3-column grid) */}
              {customAlbums.length > 0 && (
                <section className="flex flex-col gap-2.5">
                  <h3 className="text-[15.5px] font-bold tracking-[-0.015em] text-slate-900 leading-none px-0.5">
                    Albums
                  </h3>
                  <div className="grid grid-cols-3 gap-2.5">
                    {customAlbums.map((album) => {
                      const rem = album.remainingCount ?? album.count;
                      const isActive = isAlbumActive && selectedAlbum === album.name;
                      return (
                        <button
                          key={album.name}
                          type="button"
                          onClick={() => {
                            onStartWithFilter('album', album.name);
                            setIsAlbumSheetOpen(false);
                          }}
                          className="flex flex-col gap-1.5 text-left transition-transform active:scale-[0.95]"
                        >
                          <div
                            className={`relative w-full aspect-[3/4] rounded-[16px] overflow-hidden ios-card border ${
                              isActive ? 'border-[#007AFF] ring-2 ring-[#007AFF]/50' : 'border-white/25'
                            }`}
                          >
                            <MediaRenderer
                              item={album.coverItem}
                              className="h-full w-full"
                              thumbnail
                            />
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-black/58 via-black/18 to-transparent"
                            />
                            <div className="pointer-events-none absolute top-2 left-2 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
                              <Folder className="h-[19px] w-[19px]" strokeWidth={2.1} />
                            </div>
                          </div>
                          <div className="min-w-0 px-0.5 leading-tight">
                            <p className="text-[12px] font-bold text-slate-900 truncate">
                              {album.name}
                            </p>
                            <p className="text-[11px] font-medium text-slate-600 tabular-nums">
                              {rem}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
