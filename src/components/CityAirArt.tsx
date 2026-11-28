export function HeroSkylineIllustration() {
  return (
    <svg
      viewBox="0 0 560 220"
      className="h-full w-full object-cover select-none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="skyWash" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#DCEEF8" stopOpacity="0.4" />
          <stop offset="55%" stopColor="#B8E0F6" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#A7E3C9" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="globeGrad" x1="20%" y1="10%" x2="80%" y2="90%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0F766E" />
        </linearGradient>
        <linearGradient id="leafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#15803D" />
        </linearGradient>
      </defs>

      <rect width="560" height="220" fill="url(#skyWash)" />

      {/* Subtle distant urban skyline silhouettes */}
      <g fill="#64748B" fillOpacity="0.18">
        <rect x="20" y="132" width="28" height="88" rx="2" />
        <rect x="54" y="108" width="24" height="112" rx="2" />
        <rect x="86" y="140" width="32" height="80" rx="2" />
        <rect x="130" y="118" width="22" height="102" rx="2" />
        <rect x="295" y="124" width="30" height="96" rx="2" />
        <rect x="332" y="102" width="26" height="118" rx="2" />
        <rect x="366" y="138" width="36" height="82" rx="2" />
      </g>

      {/* Cantilever bridge truss silhouette */}
      <g stroke="#475569" strokeOpacity="0.34" fill="none" strokeWidth="2.2">
        <path d="M 10 176 L 410 176" />
        <path d="M 110 176 L 145 92 L 175 92 L 210 176" />
        <path d="M 210 176 L 265 112 L 320 176" />
        <path d="M 145 92 L 265 112" />
        <path d="M 175 92 L 265 112" />
        <path d="M 155 176 L 160 92" />
        <path d="M 45 176 L 145 92" />
        <path d="M 320 176 L 380 144 L 410 176" />
      </g>

      {/* Atmospheric air stream arcs */}
      <path
        d="M 290 120 C 350 40, 480 45, 535 95"
        fill="none"
        stroke="#22C55E"
        strokeOpacity="0.45"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M 320 155 C 385 188, 495 168, 540 125"
        fill="none"
        stroke="#0EA5E9"
        strokeOpacity="0.4"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Clean Earth emblem */}
      <g transform="translate(442, 92)">
        <circle cx="0" cy="0" r="46" fill="url(#globeGrad)" />
        <path
          d="M -22 -18 C -8 -26, 12 -22, 20 -8 C 12 -2, 6 10, 14 22 C 0 28, -22 22, -28 6 C -30 -4, -28 -12, -22 -18 Z"
          fill="#4ADE80"
          fillOpacity="0.85"
        />
        <path
          d="M 18 -26 C 28 -18, 34 -4, 30 10 C 22 6, 18 -6, 18 -26 Z"
          fill="#86EFAC"
          fillOpacity="0.75"
        />
        <ellipse
          cx="0"
          cy="0"
          rx="66"
          ry="20"
          transform="rotate(-18)"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.65"
          strokeWidth="2"
        />
      </g>

      {/* Botanical leaves */}
      <g transform="translate(382, 34) rotate(-25)">
        <path d="M 0 0 C 12 -14, 28 -12, 32 0 C 24 12, 8 12, 0 0 Z" fill="url(#leafGrad)" />
      </g>
      <g transform="translate(502, 134) rotate(22)">
        <path d="M 0 0 C 12 -12, 26 -10, 30 0 C 22 10, 8 10, 0 0 Z" fill="url(#leafGrad)" />
      </g>
    </svg>
  );
}

export function SidebarParkIllustration() {
  return (
    <svg viewBox="0 0 240 120" className="h-24 w-full" aria-hidden="true">
      <defs>
        <linearGradient id="parkSky" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#DBEAFE" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#DCFCE7" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <rect width="240" height="120" rx="12" fill="url(#parkSky)" />
      {/* Distant city buildings */}
      <g fill="#94A3B8" fillOpacity="0.32">
        <rect x="26" y="34" width="18" height="52" rx="2" />
        <rect x="50" y="24" width="22" height="62" rx="2" />
        <rect x="78" y="42" width="16" height="44" rx="2" />
        <rect x="136" y="28" width="22" height="58" rx="2" />
        <rect x="164" y="38" width="20" height="48" rx="2" />
        <rect x="190" y="20" width="18" height="66" rx="2" />
      </g>
      {/* Rolling green hills */}
      <path d="M 0 92 Q 70 68, 145 86 T 240 78 L 240 120 L 0 120 Z" fill="#86EFAC" />
      <path d="M 0 100 Q 95 82, 185 98 T 240 94 L 240 120 L 0 120 Z" fill="#4ADE80" fillOpacity="0.7" />
      {/* Clean trees */}
      <g fill="#16A34A">
        <circle cx="38" cy="74" r="13" />
        <circle cx="52" cy="78" r="10" />
        <circle cx="192" cy="70" r="14" />
        <circle cx="206" cy="76" r="10" />
      </g>
    </svg>
  );
}
