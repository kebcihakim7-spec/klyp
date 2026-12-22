import React, { useId } from 'react';

interface KlypLogoProps {
  size?: number;
  showTriangle?: boolean;
  className?: string;
}

/**
 * Futuristic precision-welded K mark:
 * Solid emerald stem, sharp 45° cyan arm, and sharp 45° rose leg interlocking
 * with a tight ~3px laser gap, plus an optional 4-facet mini-triangle play prism.
 */
export const KlypLogo: React.FC<KlypLogoProps> = ({
  size = 54,
  showTriangle = true,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const stemId = `${uid}-stem`;
  const upperId = `${uid}-upper`;
  const lowerId = `${uid}-lower`;
  const sheenId = `${uid}-sheen`;
  const glowMint = `${uid}-gm`;
  const glowCyan = `${uid}-gc`;
  const glowPink = `${uid}-gp`;

  return (
    <svg
      width={showTriangle ? Math.round(size * 1.24) : size}
      height={size}
      viewBox={showTriangle ? '4 6 122 84' : '6 8 78 80'}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="K"
      className={`shrink-0 overflow-visible ${className}`}
    >
      <defs>
        <linearGradient id={stemId} x1="8" y1="10" x2="27" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="46%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>

        <linearGradient id={upperId} x1="30" y1="62" x2="82" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="50%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#7DD3FC" />
        </linearGradient>

        <linearGradient id={lowerId} x1="36" y1="50" x2="82" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F9A8D4" />
          <stop offset="48%" stopColor="#EC4899" />
          <stop offset="100%" stopColor="#BE185D" />
        </linearGradient>

        <linearGradient id={sheenId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(255,255,255,0.45)" />
          <stop offset="55%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>

        <filter id={glowMint} x="-60%" y="-35%" width="220%" height="170%">
          <feDropShadow dx="0" dy="1" stdDeviation="3.2" floodColor="#059669" floodOpacity="0.48" />
        </filter>
        <filter id={glowCyan} x="-45%" y="-45%" width="190%" height="190%">
          <feDropShadow dx="0" dy="1" stdDeviation="3.2" floodColor="#0284C7" floodOpacity="0.48" />
        </filter>
        <filter id={glowPink} x="-45%" y="-45%" width="190%" height="190%">
          <feDropShadow dx="0" dy="1" stdDeviation="3.2" floodColor="#DB2777" floodOpacity="0.46" />
        </filter>
      </defs>

      {/* Solid emerald stem — welded flush to x=27 with 3px razor gap */}
      <g filter={`url(#${glowMint})`}>
        <polygon points="8,10 27,10 27,86 8,86" fill={`url(#${stemId})`} />
        <polygon points="8,10 27,10 27,32 8,51" fill={`url(#${sheenId})`} />
      </g>

      {/* Upper 45° cyan arm — locks cleanly along x=30 (3px laser gap from stem) */}
      <g filter={`url(#${glowCyan})`}>
        <polygon points="30,42 62,10 82,10 30,62" fill={`url(#${upperId})`} />
        <polygon points="30,42 62,10 72,10 30,52" fill={`url(#${sheenId})`} />
      </g>

      {/* Lower 45° rose leg — locks cleanly along cyan arm (2.8px laser gap) */}
      <g filter={`url(#${glowPink})`}>
        <polygon points="46,50 82,86 62,86 36,60" fill={`url(#${lowerId})`} />
        <polygon points="46,50 64,68 54,68 36,60" fill={`url(#${sheenId})`} />
      </g>

      {/* Optional faceted 4-mini-triangle play prism (for standalone icon mark) */}
      {showTriangle && (
        <g transform="translate(80, 22) scale(1.06)">
          <FacetedTriangleDefs uid={`${uid}-inner`} />
        </g>
      )}
    </svg>
  );
};

interface FacetedTriangleDefsProps {
  uid: string;
}

const FacetedTriangleDefs: React.FC<FacetedTriangleDefsProps> = ({ uid }) => (
  <>
    <defs>
      <linearGradient id={`${uid}-t1`} x1="4" y1="2" x2="24" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#7DD3FC" />
        <stop offset="100%" stopColor="#0284C7" />
      </linearGradient>
      <linearGradient id={`${uid}-t2`} x1="24" y1="14" x2="44" y2="38" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#60A5FA" />
        <stop offset="100%" stopColor="#1D4ED8" />
      </linearGradient>
      <linearGradient id={`${uid}-t3`} x1="4" y1="26" x2="24" y2="50" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#3B82F6" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>
      <linearGradient id={`${uid}-t4`} x1="6" y1="26" x2="24" y2="16" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#E0F2FE" />
        <stop offset="100%" stopColor="#38BDF8" />
      </linearGradient>
      <filter id={`${uid}-fg`} x="-50%" y="-40%" width="200%" height="180%">
        <feDropShadow dx="0" dy="1" stdDeviation="3" floodColor="#0284C7" floodOpacity="0.52" />
      </filter>
    </defs>
    <g filter={`url(#${uid}-fg)`}>
      {/* Top mini-triangle */}
      <polygon points="5.5,4.6 22,14.5 5.5,24.4" fill={`url(#${uid}-t1)`} />
      {/* Right tip mini-triangle */}
      <polygon points="26,16.8 41.8,26 26,35.2" fill={`url(#${uid}-t2)`} />
      {/* Bottom mini-triangle */}
      <polygon points="5.5,27.6 22,37.5 5.5,47.4" fill={`url(#${uid}-t3)`} />
      {/* Center inverted prism facet */}
      <polygon points="23.2,17.1 23.2,34.9 7.8,26" fill={`url(#${uid}-t4)`} />
    </g>
  </>
);

interface KlypPlayTriangleProps {
  size?: number;
  className?: string;
}

/**
 * Futuristic play triangle composed of 4 precision-cut mini-triangles.
 */
export const KlypPlayTriangle: React.FC<KlypPlayTriangleProps> = ({
  size = 32,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={Math.round(size * 0.92)}
      height={size}
      viewBox="3 2 42 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 overflow-visible ${className}`}
    >
      <FacetedTriangleDefs uid={uid} />
    </svg>
  );
};
