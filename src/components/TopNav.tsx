import React from 'react';
import { ScreenId } from '../types';
import { KlypLogo, KlypPlayTriangle } from './KlypLogo';

interface TopNavProps {
  activeScreen: ScreenId;
}

const SECTION_LABELS: Partial<Record<ScreenId, string>> = {
  trash: 'Corbeille',
  summary: 'Bilan',
};

export const TopNav: React.FC<TopNavProps> = ({ activeScreen }) => {
  const sectionLabel = SECTION_LABELS[activeScreen];

  return (
    <header className="relative z-20 shrink-0 pt-safe">
      <div className="flex h-[64px] items-center justify-between px-5">
        {/* Exact fixed Klyp lockup on every screen — never changes size or position */}
        <h1
          aria-label="Klyp"
          className="flex items-center select-none leading-none shrink-0"
        >
          <KlypLogo size={52} showTriangle={false} />
          <span className="klyp-wordmark -ml-0.5 text-[42px] font-extrabold tracking-[-0.045em] leading-none">
            lyp
          </span>
          <KlypPlayTriangle size={34} className="ml-2 translate-y-[1px]" />
        </h1>

        {sectionLabel && (
          <span className="text-[20px] font-bold tracking-[-0.02em] leading-none text-slate-900">
            {sectionLabel}
          </span>
        )}
      </div>
    </header>
  );
};
