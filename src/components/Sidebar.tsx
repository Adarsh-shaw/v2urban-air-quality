import {
  Bot,
  CalendarClock,
  CarFront,
  Compass,
  Home,
  Leaf,
  Settings,
  Users,
  Wind,
  X,
} from 'lucide-react';
import type { NavSection } from '../types/airaware';
import { SidebarParkIllustration } from './CityAirArt';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'overview', label: 'Overview', icon: Compass },
  { id: 'assistant', label: 'AI Assistant', icon: Bot },
  { id: 'planner', label: 'Daily Planner', icon: CalendarClock },
  { id: 'indoor', label: 'Indoor Air Optimizer', icon: Wind },
  { id: 'mobility', label: 'Sustainable Mobility', icon: CarFront },
  { id: 'calculator', label: 'Impact Calculator', icon: Leaf },
  { id: 'community', label: 'Community', icon: Users },
  { id: 'profile', label: 'Profile & Settings', icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handlePick = (id: NavSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5 dark:bg-slate-900">
      <div>
        {/* Brand Header */}
        <div className="mb-6 flex items-center justify-between px-2">
          <button
            type="button"
            onClick={() => handlePick('home')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-lg"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-emerald-500 text-white shadow-sm">
              <Leaf className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="font-display block text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                AirAware <span className="text-emerald-600 dark:text-emerald-400">AI</span>
              </span>
              <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                Breathe Better. Live Healthier.
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Primary Navigation */}
        <nav aria-label="Main navigation" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  isActive
                    ? 'bg-gradient-to-r from-sky-500 to-cyan-500 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Clean Air Initiative Card */}
      <button
        type="button"
        onClick={() => handlePick('community')}
        className="mt-6 overflow-hidden rounded-2xl border border-emerald-200/80 bg-gradient-to-b from-sky-50 to-emerald-50/90 text-left transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-emerald-900/50 dark:from-slate-800 dark:to-emerald-950/40"
      >
        <SidebarParkIllustration />
        <div className="px-3.5 pb-3.5 pt-2 text-center">
          <p className="font-display text-xs font-semibold text-slate-800 dark:text-slate-100">
            Together for a Cleaner Tomorrow
          </p>
          <p className="mt-0.5 text-[11px] text-emerald-700 dark:text-emerald-400">
            Join local clean-air challenges
          </p>
        </div>
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden w-[252px] shrink-0 border-r border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto clean-scroll">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-[272px] max-w-[85vw] border-r border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
