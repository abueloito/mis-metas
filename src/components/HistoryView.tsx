import { Activity, Bike, Droplets, Footprints, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ActivityCategory, ActivityLog, ComputedStats, NavTab } from '../types/wellness';
import {
  formatShortDay,
  getCategoryLabel,
  getLogSummaryText,
  getRecentDateKeys,
} from '../utils/wellnessMath';

interface HistoryViewProps {
  logs: ActivityLog[];
  stats: ComputedStats;
  onDeleteLog: (logId: string) => void;
  onNavigate: (tab: NavTab) => void;
  onResetAll: () => void;
}

type FilterOption = 'all' | ActivityCategory;

export function HistoryView({
  logs,
  stats,
  onDeleteLog,
  onNavigate,
  onResetAll,
}: HistoryViewProps) {
  const [filter, setFilter] = useState<FilterOption>('all');
  const [confirmReset, setConfirmReset] = useState(false);

  const filteredLogs = useMemo(() => {
    if (filter === 'all') return logs;
    return logs.filter((l) => l.category === filter);
  }, [logs, filter]);

  const weekKeys = getRecentDateKeys(7);
  const weeklyBars = useMemo(() => {
    return weekKeys.map((key) => {
      const dayLogs = logs.filter((l) => l.date === key);
      const walkM = dayLogs
        .filter((l) => l.category === 'walk')
        .reduce((acc, l) => acc + l.value, 0);
      const activeMin = dayLogs
        .filter((l) => l.category === 'physio' || l.category === 'bike')
        .reduce((acc, l) => acc + l.value, 0);
      const { weekday, dayNum } = formatShortDay(key);
      return { key, label: `${weekday} ${dayNum}`, walkM, activeMin };
    });
  }, [logs, weekKeys]);

  const maxWalkBar = Math.max(1000, ...weeklyBars.map((b) => b.walkM));

  const getIcon = (category: ActivityCategory) => {
    switch (category) {
      case 'walk':
        return Footprints;
      case 'physio':
        return Activity;
      case 'bike':
        return Bike;
      case 'water':
        return Droplets;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Historial de Actividades
          </h1>
          <p className="text-sm text-slate-500 mt-1 tabular-nums">
            Total acumulado: {Math.round(stats.allTimeTotals.walkMeters).toLocaleString('es-AR')} m caminados · {stats.allTimeTotals.physioMinutes} min fisio · {stats.allTimeTotals.bikeMinutes} min bici
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto"
          role="tablist"
          aria-label="Filtrar historial por actividad"
        >
          {(
            [
              { id: 'all', label: 'Todas' },
              { id: 'walk', label: 'Caminata' },
              { id: 'physio', label: 'Fisio' },
              { id: 'bike', label: 'Bici' },
              { id: 'water', label: 'Agua' },
            ] as { id: FilterOption; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              onClick={() => setFilter(item.id)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                filter === item.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 7-Day Walk & Movement Chart */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Caminatas de los últimos 7 días (metros)
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            Semana actual: {Math.round(stats.weeklyTotals.walkMeters).toLocaleString('es-AR')} m
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-36 pt-4">
          {weeklyBars.map((bar) => {
            const heightPct = Math.max(4, Math.round((bar.walkM / maxWalkBar) * 100));
            return (
              <div key={bar.key} className="flex flex-col items-center justify-end h-full gap-1.5">
                <span className="text-[11px] font-mono text-slate-600 tabular-nums">
                  {bar.walkM > 0 ? `${bar.walkM}` : '0'}
                </span>
                <div className="w-full max-w-[40px] flex-1 bg-slate-100 rounded-lg flex items-end overflow-hidden">
                  <div
                    className="w-full bg-emerald-600 rounded-t-lg transition-all duration-300"
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="text-[11px] text-slate-500 whitespace-nowrap">{bar.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Activity Log List */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-600">
              Aún no hay registros en esta categoría.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('actividades')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-sm font-medium"
            >
              Registrar primera actividad
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredLogs.map((log) => {
              const Icon = getIcon(log.category);
              const timeStr = new Date(log.timestamp).toLocaleTimeString('es-AR', {
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <div
                  key={log.id}
                  className="px-4 sm:px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 text-slate-700">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {log.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {log.date} · {timeStr} · {getCategoryLabel(log.category)} · {getLogSummaryText(log)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteLog(log.id)}
                    aria-label={`Eliminar registro ${log.title}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quiet Data Reset Option */}
      <div className="flex justify-end pt-2">
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="text-xs text-slate-400 hover:text-slate-600 underline"
          >
            Restablecer datos locales
          </button>
        ) : (
          <div className="flex items-center gap-3 text-xs">
            <span className="text-slate-600">¿Borrar historial y reiniciar metas iniciales?</span>
            <button
              type="button"
              onClick={() => {
                onResetAll();
                setConfirmReset(false);
              }}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-medium"
            >
              Confirmar
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700"
            >
              Cancelar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
