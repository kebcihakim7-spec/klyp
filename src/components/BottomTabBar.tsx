import React, { useEffect, useId, useRef, useState } from 'react';
import { BarChart3, Home, Layers, Trash2 } from 'lucide-react';
import { ScreenId } from '../types';

interface BottomTabBarProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
}

const TABS: {
  id: ScreenId;
  label: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'home', label: 'Accueil', Icon: Home },
  { id: 'swipe', label: 'Trier', Icon: Layers },
  { id: 'trash', label: 'Corbeille', Icon: Trash2 },
  { id: 'summary', label: 'Bilan', Icon: BarChart3 },
];

// Comfortable slightly enlarged Liquid Glass dock geometry for iPhone
const W = 400;
const H = 74;
const TOP_Y = 10;
const PEAK_Y = 1.5;
const CORNER_TL = 24;
const CORNER_B = 28;
const BUMP_HALF = 46;
const TAB_CENTERS = [62, 154, 246, 338];

function buildUnifiedPath(cx: number, unitScale: boolean): string {
  const sx = (x: number) => (unitScale ? (x / W).toFixed(5) : x.toFixed(2));
  const sy = (y: number) => (unitScale ? (y / H).toFixed(5) : y.toFixed(2));

  const leftEdge = cx - BUMP_HALF;
  const rightEdge = cx + BUMP_HALF;
  const span = rightEdge - leftEdge;

  return [
    `M ${sx(CORNER_TL)} ${sy(TOP_Y)}`,
    `L ${sx(leftEdge)} ${sy(TOP_Y)}`,
    `C ${sx(leftEdge + span * 0.25)} ${sy(TOP_Y)}, ${sx(cx - span * 0.2)} ${sy(PEAK_Y)}, ${sx(cx)} ${sy(PEAK_Y)}`,
    `C ${sx(cx + span * 0.2)} ${sy(PEAK_Y)}, ${sx(rightEdge - span * 0.25)} ${sy(TOP_Y)}, ${sx(rightEdge)} ${sy(TOP_Y)}`,
    `L ${sx(W - CORNER_TL)} ${sy(TOP_Y)}`,
    `Q ${sx(W)} ${sy(TOP_Y)} ${sx(W)} ${sy(TOP_Y + CORNER_TL)}`,
    `L ${sx(W)} ${sy(H - CORNER_B)}`,
    `Q ${sx(W)} ${sy(H)} ${sx(W - CORNER_B)} ${sy(H)}`,
    `L ${sx(CORNER_B)} ${sy(H)}`,
    `Q ${sx(0)} ${sy(H)} ${sx(0)} ${sy(H - CORNER_B)}`,
    `L ${sx(0)} ${sy(TOP_Y + CORNER_TL)}`,
    `Q ${sx(0)} ${sy(TOP_Y)} ${sx(CORNER_TL)} ${sy(TOP_Y)}`,
    'Z',
  ].join(' ');
}

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  activeScreen,
  onNavigate,
}) => {
  const rawId = useId();
  const clipId = `dock-clip-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const gradId = `dock-grad-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const activeIndex = Math.max(
    0,
    TABS.findIndex((t) => t.id === activeScreen)
  );
  const targetCx = TAB_CENTERS[activeIndex];

  const [animatedCx, setAnimatedCx] = useState(targetCx);
  const cxRef = useRef(targetCx);

  useEffect(() => {
    const startCx = cxRef.current;
    const endCx = targetCx;
    if (Math.abs(endCx - startCx) < 0.25) {
      cxRef.current = endCx;
      setAnimatedCx(endCx);
      return;
    }

    const duration = 260;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startCx + (endCx - startCx) * eased;
      cxRef.current = next;
      setAnimatedCx(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [targetCx]);

  const clipPathD = buildUnifiedPath(animatedCx, true);
  const strokePathD = buildUnifiedPath(animatedCx, false);

  return (
    <div className="relative z-20 shrink-0 px-3.5 pt-1 pb-2 pb-safe flex justify-center">
      <nav
        aria-label="Navigation principale"
        className="relative w-full h-[74px] ios-dock-shadow"
      >
        <svg className="absolute h-0 w-0 pointer-events-none" aria-hidden="true">
          <defs>
            <clipPath id={clipId} clipPathUnits="objectBoundingBox">
              <path d={clipPathD} />
            </clipPath>
          </defs>
        </svg>

        {/* True transparent Liquid Glass surface */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none ios-dock-glass"
          style={{
            clipPath: `url(#${clipId})`,
            WebkitClipPath: `url(#${clipId})`,
          }}
        />

        {/* Delicate liquid specular rim */}
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.62)" />
              <stop offset="55%" stopColor="rgba(255,255,255,0.24)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.14)" />
            </linearGradient>
          </defs>
          <path d={strokePathD} fill="none" stroke={`url(#${gradId})`} strokeWidth="1.25" />
        </svg>

        {/* 4 evenly aligned tabs — slightly larger with clean vertical padding */}
        <div className="relative z-10 grid h-full grid-cols-4 px-[3.5%] items-center pt-[11px] pb-[6px]">
          {TABS.map(({ id, label, Icon }) => {
            const isActive = activeScreen === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex h-full flex-col items-center justify-center gap-[3px] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] rounded-full ${
                  isActive
                    ? '-translate-y-[5px] text-[#007AFF]'
                    : 'translate-y-0 text-slate-700/85 hover:text-slate-900'
                }`}
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full transition-all duration-300 ${
                    isActive
                      ? 'bg-[#007AFF]/14 ring-1 ring-[#007AFF]/28'
                      : 'bg-transparent'
                  }`}
                >
                  <Icon className="h-[22px] w-[22px]" strokeWidth={isActive ? 2.25 : 1.85} />
                </span>
                <span className="text-[11.5px] font-semibold tracking-[0.01em] whitespace-nowrap leading-none">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
