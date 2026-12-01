import { Activity, Bike, Droplets, Footprints, X } from 'lucide-react';
import { ActivityCategory } from '../types/wellness';

interface QuickLogModalProps {
  open: boolean;
  onClose: () => void;
  onQuickWater: (ml: number) => void;
  onLaunchActivity: (category: ActivityCategory) => void;
}

export function QuickLogModal({
  open,
  onClose,
  onQuickWater,
  onLaunchActivity,
}: QuickLogModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-log-title"
    >
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 p-6 space-y-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 id="quick-log-title" className="font-display text-lg font-semibold text-slate-900">
            Registrar actividad
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          <button
            type="button"
            onClick={() => {
              onLaunchActivity('walk');
              onClose();
            }}
            className="min-h-[56px] px-4 py-3 rounded-xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40 flex items-center gap-3.5 text-left"
          >
            <Footprints className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-slate-900">Iniciar Caminata</p>
              <p className="text-xs text-slate-500">Por GPS en vivo o circuito por metros</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onLaunchActivity('physio');
              onClose();
            }}
            className="min-h-[56px] px-4 py-3 rounded-xl border border-slate-200 hover:border-teal-300 hover:bg-teal-50/40 flex items-center gap-3.5 text-left"
          >
            <Activity className="w-5 h-5 text-teal-600 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-slate-900">Sesión de Fisioterapia</p>
              <p className="text-xs text-slate-500">Rutina guiada, series y temporizador</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onLaunchActivity('bike');
              onClose();
            }}
            className="min-h-[56px] px-4 py-3 rounded-xl border border-slate-200 hover:border-sky-300 hover:bg-sky-50/40 flex items-center gap-3.5 text-left"
          >
            <Bike className="w-5 h-5 text-sky-600 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-slate-900">Bicicleta Fija</p>
              <p className="text-xs text-slate-500">Cronómetro, resistencia y bloques rápidos</p>
            </div>
          </button>
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Droplets className="w-4 h-4 text-sky-600" aria-hidden="true" />
            <span>Sumar agua al instante</span>
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[250, 500, 750].map((ml) => (
              <button
                key={ml}
                type="button"
                onClick={() => {
                  onQuickWater(ml);
                  onClose();
                }}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 text-sm font-semibold tabular-nums"
              >
                +{ml} ml
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
