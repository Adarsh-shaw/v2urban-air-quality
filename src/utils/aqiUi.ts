import type { AqiSeverity } from '../types/airaware';

export interface AqiVisualTheme {
  textClass: string;
  surfaceClass: string;
  borderClass: string;
  ringColor: string;
  gaugeStroke: string;
  markerPercent: number;
}

export function getAqiVisualTheme(aqi: number, level: AqiSeverity['level']): AqiVisualTheme {
  // Position marker cleanly across 6 EPA bands (0-350+ mapped to 4%-96%)
  const markerPercent = Math.min(96, Math.max(4, Math.round((aqi / 320) * 100)));

  switch (level) {
    case 1: // Good (0-50)
      return {
        textClass: 'text-emerald-700 dark:text-emerald-400',
        surfaceClass: 'bg-emerald-50/80 dark:bg-emerald-950/40',
        borderClass: 'border-emerald-200 dark:border-emerald-800/60',
        ringColor: '#10B981',
        gaugeStroke: '#10B981',
        markerPercent,
      };
    case 2: // Moderate (51-100)
      return {
        textClass: 'text-amber-700 dark:text-amber-400',
        surfaceClass: 'bg-amber-50/80 dark:bg-amber-950/40',
        borderClass: 'border-amber-200 dark:border-amber-800/60',
        ringColor: '#D97706',
        gaugeStroke: '#D97706',
        markerPercent,
      };
    case 3: // Sensitive Groups / Poor (101-150)
      return {
        textClass: 'text-orange-700 dark:text-orange-400',
        surfaceClass: 'bg-orange-50/80 dark:bg-orange-950/40',
        borderClass: 'border-orange-200 dark:border-orange-800/60',
        ringColor: '#EA580C',
        gaugeStroke: '#EA580C',
        markerPercent,
      };
    case 4: // Unhealthy (151-200)
      return {
        textClass: 'text-rose-700 dark:text-rose-400',
        surfaceClass: 'bg-rose-50/80 dark:bg-rose-950/40',
        borderClass: 'border-rose-200 dark:border-rose-800/60',
        ringColor: '#E11D48',
        gaugeStroke: '#E11D48',
        markerPercent,
      };
    case 5: // Very Unhealthy (201-300)
      return {
        textClass: 'text-purple-700 dark:text-purple-400',
        surfaceClass: 'bg-purple-50/80 dark:bg-purple-950/40',
        borderClass: 'border-purple-200 dark:border-purple-800/60',
        ringColor: '#9333EA',
        gaugeStroke: '#9333EA',
        markerPercent,
      };
    default: // Hazardous (301+)
      return {
        textClass: 'text-red-800 dark:text-red-400',
        surfaceClass: 'bg-red-50/90 dark:bg-red-950/50',
        borderClass: 'border-red-300 dark:border-red-800/60',
        ringColor: '#B91C1C',
        gaugeStroke: '#B91C1C',
        markerPercent,
      };
  }
}

export function formatRelativeTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  } catch {
    return 'Just now';
  }
}
