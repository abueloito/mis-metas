import { Bike, Check, Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatDuration } from '../utils/wellnessMath';

interface BikeTrackerProps {
  dailyBikeMinutes: number;
  dailyBikeGoal: number;
  onLogBike: (params: {
    minutes: number;
    durationSeconds: number;
    resistance: number;
    bikeKm?: number;
    details?: string;
  }) => void;
}

export function BikeTracker({
  dailyBikeMinutes,
  dailyBikeGoal,
  onLogBike,
}: BikeTrackerProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [resistance, setResistance] = useState(4);
  const [kmInput, setKmInput] = useState('');
  const [manualMinutes, setManualMinutes] = useState('25');
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning]);

  const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

  const handleSaveLive = () => {
    if (elapsedSeconds < 10) return;
    const km = Number(kmInput) || undefined;
    onLogBike({
      minutes: elapsedMinutes,
      durationSeconds: elapsedSeconds,
      resistance,
      bikeKm: km,
    });
    setIsRunning(false);
    setElapsedSeconds(0);
    setKmInput('');
    setSavedFeedback(`Bicicleta fija (${elapsedMinutes} min) registrada`);
    window.setTimeout(() => setSavedFeedback(null), 3500);
  };

  const handlePresetLog = (mins: number, res: number, label: string) => {
    onLogBike({
      minutes: mins,
      durationSeconds: mins * 60,
      resistance: res,
      details: label,
    });
    setSavedFeedback(`Sesión ${label} (${mins} min) guardada`);
    window.setTimeout(() => setSavedFeedback(null), 3500);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Number(manualMinutes);
    if (!mins || mins <= 0) return;
    const km = Number(kmInput) || undefined;
    onLogBike({
      minutes: mins,
      durationSeconds: mins * 60,
      resistance,
      bikeKm: km,
      details: 'Carga manual',
    });
    setKmInput('');
    setSavedFeedback(`Bicicleta fija (${mins} min) registrada`);
    window.setTimeout(() => setSavedFeedback(null), 3500);
  };

  const pct = Math.min(100, Math.round((dailyBikeMinutes / Math.max(1, dailyBikeGoal)) * 100));

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">
            Bicicleta Fija
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Hoy acumulado: <span className="font-semibold text-slate-800 tabular-nums">{dailyBikeMinutes} min</span> de {dailyBikeGoal} min ({pct}%)
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Bike className="w-4 h-4 text-sky-600" aria-hidden="true" />
          <span>Resistencia actual: <strong className="text-slate-900 tabular-nums">{resistance}/10</strong></span>
        </div>
      </div>

      {savedFeedback && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{savedFeedback}</span>
        </div>
      )}

      {/* Live Stopwatch & Resistance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center bg-slate-50 border border-slate-200 rounded-2xl p-5">
        <div>
          <p className="text-xs font-medium text-slate-500">Cronómetro de pedaleo</p>
          <p className="font-mono text-4xl font-semibold text-slate-900 tabular-nums mt-1">
            {formatDuration(elapsedSeconds)}
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-4">
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2 ${
                isRunning
                  ? 'bg-amber-600 text-white hover:bg-amber-700'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isRunning ? 'Pausar' : elapsedSeconds > 0 ? 'Reanudar' : 'Iniciar pedaleo'}</span>
            </button>
            {elapsedSeconds > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setIsRunning(false);
                    setElapsedSeconds(0);
                  }}
                  aria-label="Reiniciar reloj de bicicleta"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-600 hover:bg-slate-100"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleSaveLive}
                  disabled={elapsedSeconds < 10}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-sm font-semibold inline-flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Guardar ({elapsedMinutes} min)</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-2">
              <label htmlFor="bike-resistance">Nivel de resistencia (1 suave · 10 exigente)</label>
              <span className="font-mono text-slate-900 tabular-nums">{resistance} / 10</span>
            </div>
            <input
              id="bike-resistance"
              type="range"
              min={1}
              max={10}
              value={resistance}
              onChange={(e) => setResistance(Number(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
          </div>

          <div>
            <label htmlFor="bike-km" className="block text-xs font-medium text-slate-600 mb-1">
              Distancia aproximada en pantalla (km, opcional)
            </label>
            <input
              id="bike-km"
              type="number"
              step="0.1"
              min={0}
              max={200}
              value={kmInput}
              onChange={(e) => setKmInput(e.target.value)}
              placeholder="Ej. 6.5"
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* Quick Presets */}
      <div className="space-y-2.5">
        <p className="text-xs font-medium text-slate-500">Registro rápido por bloques frecuentes</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handlePresetLog(15, 3, 'Suave')}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-800"
          >
            +15 min · Suave
          </button>
          <button
            type="button"
            onClick={() => handlePresetLog(25, 5, 'Moderada')}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-800"
          >
            +25 min · Moderada
          </button>
          <button
            type="button"
            onClick={() => handlePresetLog(40, 7, 'Resistencia')}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-800"
          >
            +40 min · Resistencia
          </button>
        </div>
      </div>

      {/* Custom Minutes Log */}
      <form
        onSubmit={handleManualSubmit}
        className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end gap-3"
      >
        <div className="flex-1">
          <label htmlFor="manual-bike-min" className="block text-xs font-medium text-slate-600 mb-1">
            Anotar minutos manualmente
          </label>
          <input
            id="manual-bike-min"
            type="number"
            min={1}
            max={300}
            value={manualMinutes}
            onChange={(e) => setManualMinutes(e.target.value)}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
          />
        </div>
        <button
          type="submit"
          className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium whitespace-nowrap"
        >
          Registrar minutos
        </button>
      </form>
    </div>
  );
}
