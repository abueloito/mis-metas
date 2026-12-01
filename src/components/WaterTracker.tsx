import { Droplets, Minus, Plus } from 'lucide-react';

interface WaterTrackerProps {
  dailyWaterMl: number;
  dailyWaterGoal: number;
  onAddWater: (ml: number) => void;
  compact?: boolean;
}

const WATER_PRESETS = [
  { ml: 150, label: 'Pocillo' },
  { ml: 250, label: 'Vaso' },
  { ml: 500, label: 'Botella' },
  { ml: 750, label: 'Caramañola' },
];

export function WaterTracker({
  dailyWaterMl,
  dailyWaterGoal,
  onAddWater,
  compact = false,
}: WaterTrackerProps) {
  const pct = Math.min(100, Math.round((dailyWaterMl / Math.max(1, dailyWaterGoal)) * 100));
  const remaining = Math.max(0, dailyWaterGoal - dailyWaterMl);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center shrink-0">
            <Droplets className="w-5 h-5 text-sky-600" aria-hidden="true" />
          </div>
          <div>
            <h2 className={`font-display font-semibold text-slate-900 ${compact ? 'text-lg' : 'text-xl'}`}>
              Hidratación diaria
            </h2>
            <p className="text-sm text-slate-500">
              {remaining > 0
                ? `Faltan ${remaining.toLocaleString('es-AR')} ml para tu meta de hoy`
                : 'Meta de hidratación del día cumplida'}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <p className="font-mono text-xl sm:text-2xl font-semibold text-slate-900 tabular-nums">
            {dailyWaterMl.toLocaleString('es-AR')} <span className="text-sm font-sans font-normal text-slate-500">ml</span>
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            Meta: {dailyWaterGoal.toLocaleString('es-AR')} ml ({pct}%)
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div
          className="h-full bg-sky-500 rounded-full transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Quick Tap Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        {WATER_PRESETS.map((preset) => (
          <button
            key={preset.ml}
            type="button"
            onClick={() => onAddWater(preset.ml)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-sky-900 text-sm font-medium inline-flex items-center gap-1.5 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-sky-600" aria-hidden="true" />
            <span className="tabular-nums">{preset.ml} ml</span>
            <span className="text-xs text-sky-700 font-normal">· {preset.label}</span>
          </button>
        ))}

        {dailyWaterMl > 0 && (
          <button
            type="button"
            onClick={() => onAddWater(-250)}
            className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap ml-auto"
          >
            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Corregir 250 ml</span>
          </button>
        )}
      </div>
    </div>
  );
}
