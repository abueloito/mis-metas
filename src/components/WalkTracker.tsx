import {
  Check,
  Edit3,
  Footprints,
  MapPin,
  Minus,
  Navigation,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Route,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Circuit, WalkMode } from '../types/wellness';
import { formatDuration, haversineMeters } from '../utils/wellnessMath';

interface WalkTrackerProps {
  circuits: Circuit[];
  dailyWalkMeters: number;
  dailyWalkGoal: number;
  onLogWalk: (params: {
    meters: number;
    durationSeconds: number;
    walkMode: WalkMode;
    circuitName?: string;
    laps?: number;
    details?: string;
  }) => void;
  onUpsertCircuit: (circuit: Circuit) => void;
  onDeleteCircuit: (circuitId: string) => void;
}

interface GpsPoint {
  lat: number;
  lon: number;
  accuracy: number;
}

export function WalkTracker({
  circuits,
  dailyWalkMeters,
  dailyWalkGoal,
  onLogWalk,
  onUpsertCircuit,
  onDeleteCircuit,
}: WalkTrackerProps) {
  const [mode, setMode] = useState<WalkMode>('circuit');

  // Shared stopwatch state
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // GPS state
  const [gpsPoints, setGpsPoints] = useState<GpsPoint[]>([]);
  const [gpsMeters, setGpsMeters] = useState(0);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  // Circuit state
  const [selectedCircuitId, setSelectedCircuitId] = useState<string>(
    circuits[0]?.id ?? ''
  );
  const [laps, setLaps] = useState(0);
  const [extraMeters, setExtraMeters] = useState(0);

  // Circuit inline editor
  const [editingCircuit, setEditingCircuit] = useState<Circuit | null>(null);
  const [showNewCircuit, setShowNewCircuit] = useState(false);
  const [circuitNameInput, setCircuitNameInput] = useState('');
  const [circuitMetersInput, setCircuitMetersInput] = useState('400');

  // Direct manual input
  const [manualMeters, setManualMeters] = useState('');
  const [manualMinutes, setManualMinutes] = useState('20');
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  const selectedCircuit = useMemo(
    () => circuits.find((c) => c.id === selectedCircuitId) ?? circuits[0],
    [circuits, selectedCircuitId]
  );

  // Stopwatch ticker
  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning]);

  // Real Geolocation Watcher when mode === 'gps' and isRunning === true
  useEffect(() => {
    if (mode !== 'gps' || !isRunning) {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      return;
    }

    if (!('geolocation' in navigator)) {
      setGpsError('Tu navegador no admite geolocalización GPS. Podés sumar pasos manualmente o usar el modo Circuito.');
      return;
    }

    setGpsError(null);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        setGpsAccuracy(Math.round(accuracy));
        setGpsPoints((prev) => {
          const nextPoint: GpsPoint = { lat: latitude, lon: longitude, accuracy };
          if (prev.length === 0) {
            return [nextPoint];
          }
          const last = prev[prev.length - 1];
          const delta = haversineMeters(last.lat, last.lon, latitude, longitude);
          // Filter GPS jitter (< 2m) and wild jumps (> 80m per ping)
          if (delta >= 2 && delta <= 80 && accuracy <= 60) {
            setGpsMeters((m) => m + delta);
            return [...prev, nextPoint];
          }
          return prev;
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError('Permiso de ubicación denegado. Habilitalo en el navegador o usá el botón "+25 m" o el modo Circuito.');
        } else {
          setGpsError('Señal GPS débil en interiores. Podés caminar al aire libre o usar el modo Circuito por metros.');
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 2000,
        timeout: 10000,
      }
    );

    return () => {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [mode, isRunning]);

  const circuitMetersTotal = selectedCircuit
    ? Math.max(0, Math.round(laps * selectedCircuit.metersPerLap + extraMeters))
    : 0;

  const activeMeters = mode === 'gps' ? Math.round(gpsMeters) : circuitMetersTotal;

  const speedKmh =
    elapsedSeconds > 10 && activeMeters > 0
      ? ((activeMeters / 1000) / (elapsedSeconds / 3600)).toFixed(1)
      : '0.0';

  const handleSimulateGpsStep = () => {
    setGpsMeters((m) => m + 25);
    setGpsPoints((prev) => {
      const baseLat = prev.length > 0 ? prev[prev.length - 1].lat : -34.6037;
      const baseLon = prev.length > 0 ? prev[prev.length - 1].lon : -58.3816;
      const angle = prev.length * 0.45;
      return [
        ...prev,
        {
          lat: baseLat + Math.cos(angle) * 0.00018,
          lon: baseLon + Math.sin(angle) * 0.00018,
          accuracy: 8,
        },
      ];
    });
  };

  const handleResetSession = () => {
    setIsRunning(false);
    setElapsedSeconds(0);
    setGpsMeters(0);
    setGpsPoints([]);
    setGpsError(null);
    setLaps(0);
    setExtraMeters(0);
  };

  const handleSaveWalk = () => {
    if (activeMeters <= 0) return;
    onLogWalk({
      meters: activeMeters,
      durationSeconds: elapsedSeconds,
      walkMode: mode,
      circuitName: mode === 'circuit' ? selectedCircuit?.name : undefined,
      laps: mode === 'circuit' ? laps : undefined,
    });
    setSavedFeedback(`Caminata de ${activeMeters.toLocaleString('es-AR')} m guardada`);
    handleResetSession();
    window.setTimeout(() => setSavedFeedback(null), 3500);
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    const meters = Number(manualMeters);
    const mins = Number(manualMinutes) || 0;
    if (!meters || meters <= 0) return;
    onLogWalk({
      meters,
      durationSeconds: mins * 60,
      walkMode: mode,
      circuitName: mode === 'circuit' ? selectedCircuit?.name : undefined,
      details: 'Carga manual',
    });
    setManualMeters('');
    setSavedFeedback(`Caminata de ${meters.toLocaleString('es-AR')} m registrada`);
    window.setTimeout(() => setSavedFeedback(null), 3500);
  };

  const handleOpenNewCircuit = () => {
    setEditingCircuit(null);
    setCircuitNameInput('');
    setCircuitMetersInput('300');
    setShowNewCircuit(true);
  };

  const handleOpenEditCircuit = (c: Circuit) => {
    setEditingCircuit(c);
    setCircuitNameInput(c.name);
    setCircuitMetersInput(String(c.metersPerLap));
    setShowNewCircuit(true);
  };

  const handleSaveCircuit = (e: React.FormEvent) => {
    e.preventDefault();
    const meters = Number(circuitMetersInput);
    if (!circuitNameInput.trim() || !meters || meters <= 0) return;
    const saved: Circuit = {
      id: editingCircuit ? editingCircuit.id : `circuit-${Date.now()}`,
      name: circuitNameInput.trim(),
      metersPerLap: Math.round(meters),
    };
    onUpsertCircuit(saved);
    setSelectedCircuitId(saved.id);
    setShowNewCircuit(false);
    setEditingCircuit(null);
  };

  // Build SVG polyline points for GPS path
  const svgPolyline = useMemo(() => {
    if (gpsPoints.length < 2) return '';
    const lats = gpsPoints.map((p) => p.lat);
    const lons = gpsPoints.map((p) => p.lon);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const spanLat = Math.max(0.0002, maxLat - minLat);
    const spanLon = Math.max(0.0002, maxLon - minLon);

    return gpsPoints
      .map((p) => {
        const x = 16 + ((p.lon - minLon) / spanLon) * 248;
        const y = 104 - ((p.lat - minLat) / spanLat) * 88;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [gpsPoints]);

  const progressTodayPct = Math.min(
    100,
    Math.round(((dailyWalkMeters + activeMeters) / Math.max(1, dailyWalkGoal)) * 100)
  );

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">
            Registro de Caminata
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Hoy acumulado: <span className="font-semibold text-slate-800 tabular-nums">{dailyWalkMeters.toLocaleString('es-AR')} m</span> de {dailyWalkGoal.toLocaleString('es-AR')} m ({progressTodayPct}% con sesión actual)
          </p>
        </div>

        {/* Mode Switcher */}
        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto"
          role="tablist"
          aria-label="Modo de medición de caminata"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'circuit'}
            onClick={() => setMode('circuit')}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
              mode === 'circuit'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Route className="w-4 h-4" aria-hidden="true" />
            <span>Circuito por metros</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'gps'}
            onClick={() => setMode('gps')}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
              mode === 'gps'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Navigation className="w-4 h-4" aria-hidden="true" />
            <span>GPS en vivo</span>
          </button>
        </div>
      </div>

      {savedFeedback && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{savedFeedback}</span>
        </div>
      )}

      {/* Live Metrics Strip */}
      <div className="grid grid-cols-3 gap-4 py-2">
        <div>
          <p className="text-xs text-slate-500">Distancia sesión</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums mt-1">
            {activeMeters.toLocaleString('es-AR')} <span className="text-sm font-sans font-normal text-slate-500">m</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Tiempo</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums mt-1">
            {formatDuration(elapsedSeconds)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Ritmo medio</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums mt-1">
            {speedKmh} <span className="text-sm font-sans font-normal text-slate-500">km/h</span>
          </p>
        </div>
      </div>

      {/* Mode Specific Controls */}
      {mode === 'circuit' ? (
        <div className="space-y-5 pt-2 border-t border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="flex-1">
              <label htmlFor="circuit-select" className="block text-sm font-medium text-slate-700 mb-1.5">
                Circuito elegido
              </label>
              <select
                id="circuit-select"
                value={selectedCircuit?.id ?? ''}
                onChange={(e) => setSelectedCircuitId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {circuits.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {c.metersPerLap} m por vuelta
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {selectedCircuit && (
                <>
                  <button
                    type="button"
                    onClick={() => handleOpenEditCircuit(selectedCircuit)}
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Edit3 className="w-4 h-4" aria-hidden="true" />
                    <span>Editar</span>
                  </button>
                  {circuits.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteCircuit(selectedCircuit.id)}
                      aria-label={`Eliminar circuito ${selectedCircuit.name}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </>
              )}
              <button
                type="button"
                onClick={handleOpenNewCircuit}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Nuevo circuito</span>
              </button>
            </div>
          </div>

          {showNewCircuit && (
            <form
              onSubmit={handleSaveCircuit}
              className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
            >
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Nombre del circuito
                </label>
                <input
                  type="text"
                  required
                  value={circuitNameInput}
                  onChange={(e) => setCircuitNameInput(e.target.value)}
                  placeholder="Ej. Plaza del barrio"
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Metros por vuelta
                </label>
                <input
                  type="number"
                  required
                  min={5}
                  max={50000}
                  value={circuitMetersInput}
                  onChange={(e) => setCircuitMetersInput(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm tabular-nums"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 min-h-[42px] px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
                >
                  {editingCircuit ? 'Actualizar' : 'Crear'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewCircuit(false)}
                  className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm"
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}

          {/* Tactile Lap Counter */}
          {selectedCircuit && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-center sm:text-left">
                <p className="text-xs font-medium text-slate-500">
                  Vueltas completadas · {selectedCircuit.metersPerLap} m / vuelta
                </p>
                <p className="font-mono text-3xl font-semibold text-slate-900 tabular-nums mt-1">
                  {laps} {laps === 1 ? 'vuelta' : 'vueltas'}
                  {extraMeters > 0 ? ` + ${extraMeters} m` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setLaps((l) => Math.max(0, l - 1))}
                  className="min-h-[48px] min-w-[48px] px-3 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center"
                  aria-label="Restar 1 vuelta"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setExtraMeters((m) => m + Math.round(selectedCircuit.metersPerLap / 2))
                  }
                  className="min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 text-sm font-medium whitespace-nowrap"
                >
                  +½ vuelta (+{Math.round(selectedCircuit.metersPerLap / 2)} m)
                </button>
                <button
                  type="button"
                  onClick={() => setLaps((l) => l + 1)}
                  className="min-h-[48px] px-5 py-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 active:scale-[0.98] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>+1 Vuelta (+{selectedCircuit.metersPerLap} m)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* GPS Live Mode */
        <div className="space-y-4 pt-2 border-t border-slate-100">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-5">
            <div className="w-full sm:w-72 h-32 bg-white border border-slate-200 rounded-xl flex items-center justify-center overflow-hidden shrink-0">
              {gpsPoints.length >= 2 ? (
                <svg viewBox="0 0 280 120" className="w-full h-full" aria-label="Trazado de caminata GPS">
                  <polyline
                    fill="none"
                    stroke="#059669"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={svgPolyline}
                  />
                </svg>
              ) : (
                <div className="text-center px-4">
                  <MapPin className="w-6 h-6 text-slate-400 mx-auto mb-1" aria-hidden="true" />
                  <p className="text-xs text-slate-500">
                    {isRunning
                      ? 'Esperando desplazamiento GPS...'
                      : 'Iniciá el cronómetro para trazar tu recorrido'}
                  </p>
                </div>
              )}
            </div>

            <div className="flex-1 space-y-2 text-sm">
              <p className="font-medium text-slate-900">
                {isRunning
                  ? gpsAccuracy !== null
                    ? `GPS midiendo · Precisión aproximada ±${gpsAccuracy} m`
                    : 'Solicitando señal GPS al dispositivo...'
                  : 'Medición automática por distancia GPS (Haversine)'}
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                Cada vez que te desplazás, sumamos los metros reales recorridos. Si estás probando en interior o sin señal, podés simular pasos o cambiar a Circuito.
              </p>
              {gpsError && (
                <p className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  {gpsError}
                </p>
              )}
              <button
                type="button"
                onClick={handleSimulateGpsStep}
                className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Footprints className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Simular avance (+25 m)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Primary Session Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsRunning((r) => !r)}
            className={`min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
              isRunning
                ? 'bg-amber-600 text-white hover:bg-amber-700'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="w-4 h-4" aria-hidden="true" />
                <span>Pausar cronómetro</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>{elapsedSeconds > 0 ? 'Reanudar' : 'Iniciar caminata'}</span>
              </>
            )}
          </button>

          {(elapsedSeconds > 0 || activeMeters > 0) && (
            <button
              type="button"
              onClick={handleResetSession}
              className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reiniciar</span>
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={activeMeters <= 0}
          onClick={handleSaveWalk}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          <span>Guardar caminata</span>
        </button>
      </div>

      {/* Direct Manual Entry */}
      <form
        onSubmit={handleSaveManual}
        className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end gap-3"
      >
        <div className="flex-1">
          <label htmlFor="manual-walk-m" className="block text-xs font-medium text-slate-600 mb-1">
            ¿Ya caminaste? Carga directa en metros
          </label>
          <input
            id="manual-walk-m"
            type="number"
            min={10}
            max={100000}
            value={manualMeters}
            onChange={(e) => setManualMeters(e.target.value)}
            placeholder="Ej. 1600"
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
          />
        </div>
        <div className="w-full sm:w-36">
          <label htmlFor="manual-walk-min" className="block text-xs font-medium text-slate-600 mb-1">
            Minutos (opcional)
          </label>
          <input
            id="manual-walk-min"
            type="number"
            min={0}
            max={600}
            value={manualMinutes}
            onChange={(e) => setManualMinutes(e.target.value)}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
          />
        </div>
        <button
          type="submit"
          className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium whitespace-nowrap"
        >
          Anotar metros
        </button>
      </form>
    </div>
  );
}
