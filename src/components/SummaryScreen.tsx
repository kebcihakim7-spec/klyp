import React, { useMemo } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  Decision,
  formatBytes,
  formatMonthYearFr,
  MediaItem,
  ScreenId,
} from '../types';

interface SummaryScreenProps {
  visibleMedia: MediaItem[];
  keptCount: number;
  decisions: Record<string, Decision>;
  recentlyDeleted: Record<string, string>;
  onNavigate: (screen: ScreenId) => void;
  onResetSession: () => void;
}

export const SummaryScreen: React.FC<SummaryScreenProps> = ({
  visibleMedia,
  keptCount,
  decisions,
  recentlyDeleted,
  onNavigate,
  onResetSession,
}) => {
  const stats = useMemo(() => {
    const kept = keptCount;
    let trashed = 0;
    let deleted = 0;
    let deletedBytes = 0;

    const byMonth = new Map<string, { label: string; total: number; done: number; sortKey: string }>();

    for (const item of visibleMedia) {
      const isDeleted = Boolean(recentlyDeleted[item.id]);
      const decision = decisions[item.id];
      const isProcessed = isDeleted || Boolean(decision);

      if (isDeleted) {
        deleted += 1;
        deletedBytes += item.sizeBytes;
      } else if (decision === 'trash') {
        trashed += 1;
      }

      const d = new Date(item.capturedAt);
      const sortKey = Number.isNaN(d.getTime())
        ? '0000-00'
        : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = formatMonthYearFr(item.capturedAt);
      const existing = byMonth.get(sortKey) ?? { label, total: 0, done: 0, sortKey };
      existing.total += 1;
      if (isProcessed) existing.done += 1;
      byMonth.set(sortKey, existing);
    }

    const total = visibleMedia.length + kept;
    const processed = kept + trashed + deleted;
    const progressPct = total > 0 ? Math.min(100, Math.round((processed / total) * 100)) : 0;
    const months = Array.from(byMonth.values()).sort((a, b) => b.sortKey.localeCompare(a.sortKey));

    return {
      total,
      kept,
      trashed,
      deleted,
      processed,
      progressPct,
      deletedBytes,
      months,
    };
  }, [visibleMedia, keptCount, decisions, recentlyDeleted]);

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (stats.progressPct / 100) * circumference;

  return (
    <div className="h-full overflow-y-auto overscroll-y-contain px-4 pt-2 pb-4 flex flex-col gap-3">
      <div className="flex flex-col gap-3">
        {/* Progress Ring Card */}
        <div className="ios-card px-4 py-3.5 flex items-center gap-4 shrink-0">
          <div className="relative h-20 w-20 shrink-0">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 88 88" aria-hidden="true">
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                stroke="rgba(15,23,42,0.08)"
                strokeWidth="7"
                className="progress-track"
              />
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                stroke="#007AFF"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[17px] font-bold text-slate-900 tabular-nums">
                {stats.progressPct}%
              </span>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[16px] font-semibold leading-tight text-slate-900">
              Progression
            </p>
            <p className="text-[12.5px] text-slate-600 tabular-nums">
              {stats.processed} / {stats.total} médias triés
            </p>
            {stats.deleted > 0 && (
              <p className="mt-0.5 text-[11.5px] text-[#34C759] font-semibold tabular-nums">
                {formatBytes(stats.deletedBytes)} libérés
              </p>
            )}
          </div>
        </div>

        {/* 3 Stat Cells */}
        <div className="grid grid-cols-3 gap-2 shrink-0">
          <div className="ios-card py-3 px-2 text-center">
            <p className="text-[22px] font-bold text-[#34C759] tabular-nums leading-none">
              {stats.kept}
            </p>
            <p className="mt-1.5 text-[10.5px] font-medium text-slate-600">Conservées</p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('trash')}
            className="ios-liquid-bubble rounded-[20px] py-3 px-2 text-center active:scale-[0.97] transition-transform"
          >
            <p className="text-[22px] font-bold text-[#FF3B30] tabular-nums leading-none">
              {stats.trashed}
            </p>
            <p className="mt-1.5 text-[10.5px] font-medium text-slate-600">Corbeille</p>
          </button>

          <div className="ios-card py-3 px-2 text-center">
            <p className="text-[22px] font-bold text-slate-900 tabular-nums leading-none">
              {stats.deleted}
            </p>
            <p className="mt-1.5 text-[10.5px] font-medium text-slate-600">Supprimées</p>
          </div>
        </div>

        {/* Monthly Progress */}
        <div className="ios-card p-3.5">
          <h2 className="text-[14px] font-semibold text-slate-900 mb-2.5 leading-none">
            Par mois
          </h2>
          {stats.months.length > 0 ? (
            <div className="space-y-2.5">
              {stats.months.map((m) => {
                const pct = m.total > 0 ? Math.round((m.done / m.total) * 100) : 0;
                return (
                  <div key={m.sortKey}>
                    <div className="flex items-baseline justify-between text-[12.5px] mb-1">
                      <span className="font-medium text-slate-900">{m.label}</span>
                      <span className="text-slate-600 tabular-nums">
                        {m.done} / {m.total}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-900/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#007AFF] transition-[width] duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-[12.5px] text-slate-600">Aucune donnée pour le moment.</p>
          )}
        </div>
      </div>

      {/* Reset button — true transparent Liquid Glass */}
      <button
        type="button"
        onClick={onResetSession}
        className="ios-liquid-bubble mt-auto shrink-0 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[20px] text-[13.5px] font-semibold text-[#FF3B30] active:scale-[0.985] transition-transform"
      >
        <RotateCcw className="h-4 w-4" strokeWidth={1.9} />
        <span>Réinitialiser le tri</span>
      </button>
    </div>
  );
};
