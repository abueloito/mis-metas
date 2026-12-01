import { Award, CalendarClock, Footprints, Home, Plus, Target } from 'lucide-react';
import { NavTab } from '../types/wellness';

interface TopBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenQuickLog: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: 'resumen', label: 'Resumen', icon: Home },
  { id: 'actividades', label: 'Actividades', icon: Footprints },
  { id: 'metas', label: 'Metas', icon: Target },
  { id: 'premios', label: 'Premios', icon: Award },
  { id: 'historial', label: 'Historial', icon: CalendarClock },
];

export function TopBar({ activeTab, onSelectTab, onOpenQuickLog }: TopBarProps) {
  return (
    <>
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 md:sticky md:top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand logo + single-line wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('resumen')}
            className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600 rounded-lg"
          >
            <svg
              width="32"
              height="32"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="w-8 h-8 shrink-0"
            >
              <rect width="32" height="32" rx="9" fill="#059669" />
              <path
                d="M23.5 16A7.5 7.5 0 1 1 16 8.5"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d="M12.5 16.5L15 19L22.5 11.5"
                stroke="#A7F3D0"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Mis Metas</span>
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-6"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`py-2 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600 ${
                    isActive
                      ? 'text-emerald-700 border-emerald-600'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={onOpenQuickLog}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Registrar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar (under 15% viewport height cap) */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 items-center"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                isActive ? 'text-emerald-700 font-semibold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="text-[11px] leading-none whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
