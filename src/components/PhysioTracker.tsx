import {
  Check,
  Edit3,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { PhysioExercise } from '../types/wellness';
import { formatDuration, playGentleChime } from '../utils/wellnessMath';

interface PhysioTrackerProps {
  exercises: PhysioExercise[];
  dailyPhysioMinutes: number;
  dailyPhysioGoal: number;
  onLogPhysio: (params: {
    minutes: number;
    durationSeconds: number;
    exercisesCompleted: number;
    details?: string;
  }) => void;
  onUpsertExercise: (exercise: PhysioExercise) => void;
  onDeleteExercise: (exerciseId: string) => void;
}

export function PhysioTracker({
  exercises,
  dailyPhysioMinutes,
  dailyPhysioGoal,
  onLogPhysio,
  onUpsertExercise,
  onDeleteExercise,
}: PhysioTrackerProps) {
  // Completed sets map: { [exerciseId]: number[] of completed set indices }
  const [completedSets, setCompletedSets] = useState<Record<string, boolean[]>>({});

  // Total session timer
  const [sessionRunning, setSessionRunning] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);

  // Countdown hold/rest timer
  const [timerTarget, setTimerTarget] = useState(30);
  const [timerRemaining, setTimerRemaining] = useState(30);
  const [timerRunning, setTimerRunning] = useState(false);
  const [activeExerciseLabel, setActiveExerciseLabel] = useState<string>('Temporizador de ejercicio');

  // Exercise editor
  const [showEditor, setShowEditor] = useState(false);
  const [editingEx, setEditingEx] = useState<PhysioExercise | null>(null);
  const [exName, setExName] = useState('');
  const [exSets, setExSets] = useState('3');
  const [exReps, setExReps] = useState('10 repeticiones');
  const [exHold, setExHold] = useState('30');

  // Quick manual log
  const [quickMinutes, setQuickMinutes] = useState('20');
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionRunning) return;
    const id = window.setInterval(() => {
      setSessionSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [sessionRunning]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerRemaining((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playGentleChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const toggleSet = (ex: PhysioExercise, setIdx: number) => {
    if (!sessionRunning && sessionSeconds === 0) {
      setSessionRunning(true);
    }
    setCompletedSets((prev) => {
      const current = prev[ex.id] ?? Array(ex.sets).fill(false);
      const next = [...current];
      while (next.length < ex.sets) next.push(false);
      next[setIdx] = !next[setIdx];
      return { ...prev, [ex.id]: next };
    });
  };

  const loadHoldTimer = (ex: PhysioExercise) => {
    setActiveExerciseLabel(ex.name);
    setTimerTarget(ex.holdSeconds);
    setTimerRemaining(ex.holdSeconds);
    setTimerRunning(true);
    if (!sessionRunning) setSessionRunning(true);
  };

  const completedExercisesCount = exercises.filter((ex) => {
    const arr = completedSets[ex.id] ?? [];
    return arr.slice(0, ex.sets).some(Boolean);
  }).length;

  const totalSetsCompleted = exercises.reduce((acc, ex) => {
    const arr = completedSets[ex.id] ?? [];
    return acc + arr.slice(0, ex.sets).filter(Boolean).length;
  }, 0);

  const handleFinishSession = () => {
    const computedMins = Math.max(1, Math.round(sessionSeconds / 60) || totalSetsCompleted * 3 || 10);
    onLogPhysio({
      minutes: computedMins,
      durationSeconds: sessionSeconds,
      exercisesCompleted: Math.max(1, completedExercisesCount),
      details: `${totalSetsCompleted} series completadas`,
    });
    setSessionRunning(false);
    setSessionSeconds(0);
    setCompletedSets({});
    setSavedFeedback(`Sesión de fisioterapia (${computedMins} min) guardada`);
    window.setTimeout(() => setSavedFeedback(null), 3500);
  };

  const handleQuickLog = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Number(quickMinutes);
    if (!mins || mins <= 0) return;
    onLogPhysio({
      minutes: mins,
      durationSeconds: mins * 60,
      exercisesCompleted: exercises.length,
      details: 'Carga directa',
    });
    setSavedFeedback(`Sesión de ${mins} min registrada`);
    window.setTimeout(() => setSavedFeedback(null), 3500);
  };

  const openNewExercise = () => {
    setEditingEx(null);
    setExName('');
    setExSets('3');
    setExReps('12 repeticiones');
    setExHold('30');
    setShowEditor(true);
  };

  const openEditExercise = (ex: PhysioExercise) => {
    setEditingEx(ex);
    setExName(ex.name);
    setExSets(String(ex.sets));
    setExReps(ex.repsLabel);
    setExHold(String(ex.holdSeconds));
    setShowEditor(true);
  };

  const handleSaveExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exName.trim()) return;
    onUpsertExercise({
      id: editingEx ? editingEx.id : `ex-${Date.now()}`,
      name: exName.trim(),
      sets: Math.max(1, Math.min(10, Number(exSets) || 3)),
      repsLabel: exReps.trim() || '10 repeticiones',
      holdSeconds: Math.max(5, Math.min(300, Number(exHold) || 30)),
    });
    setShowEditor(false);
    setEditingEx(null);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">
            Rutina de Fisioterapia
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Hoy acumulado: <span className="font-semibold text-slate-800 tabular-nums">{dailyPhysioMinutes} min</span> de {dailyPhysioGoal} min
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="px-3.5 py-2 rounded-xl bg-slate-100 font-mono text-sm font-semibold text-slate-900 tabular-nums">
            {formatDuration(sessionSeconds)}
          </div>
          <button
            type="button"
            onClick={() => setSessionRunning((r) => !r)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            {sessionRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{sessionRunning ? 'Pausar' : 'Iniciar reloj'}</span>
          </button>
          <button
            type="button"
            onClick={openNewExercise}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar ejercicio</span>
          </button>
        </div>
      </div>

      {savedFeedback && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{savedFeedback}</span>
        </div>
      )}

      {/* Exercise Editor Form */}
      {showEditor && (
        <form
          onSubmit={handleSaveExercise}
          className="bg-slate-50 border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Nombre del ejercicio</label>
            <input
              type="text"
              required
              value={exName}
              onChange={(e) => setExName(e.target.value)}
              placeholder="Ej. Extensión de cuádriceps sentado"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Series</label>
            <input
              type="number"
              min={1}
              max={10}
              value={exSets}
              onChange={(e) => setExSets(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Segundos reloj</label>
            <input
              type="number"
              min={5}
              max={300}
              value={exHold}
              onChange={(e) => setExHold(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm tabular-nums"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Indicaciones / repeticiones</label>
            <input
              type="text"
              value={exReps}
              onChange={(e) => setExReps(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
            />
          </div>
          <div className="sm:col-span-2 flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 min-h-[42px] px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
            >
              {editingEx ? 'Guardar cambios' : 'Añadir a rutina'}
            </button>
            <button
              type="button"
              onClick={() => setShowEditor(false)}
              className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Hold / Rest Countdown Timer */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
            <Timer className="w-6 h-6 text-teal-600" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 truncate max-w-[260px]">
              {activeExerciseLabel}
            </p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {formatDuration(timerRemaining)}
              {timerRemaining === 0 && (
                <span className="ml-2 text-xs font-sans font-medium text-emerald-700">
                  Tiempo cumplido
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[20, 30, 45, 60].map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => {
                setTimerTarget(sec);
                setTimerRemaining(sec);
                setTimerRunning(false);
              }}
              className={`min-h-[38px] px-2.5 rounded-lg text-xs font-medium tabular-nums border ${
                timerTarget === sec
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {sec}s
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              if (timerRemaining === 0) setTimerRemaining(timerTarget);
              setTimerRunning((r) => !r);
            }}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-teal-600 text-white hover:bg-teal-700 text-sm font-medium inline-flex items-center gap-1.5"
          >
            {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{timerRunning ? 'Pausar' : 'Cuenta atrás'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTimerRunning(false);
              setTimerRemaining(timerTarget);
            }}
            aria-label="Reiniciar temporizador"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Exercise Checklist */}
      <div className="divide-y divide-slate-100">
        {exercises.map((ex) => {
          const setsState = completedSets[ex.id] ?? Array(ex.sets).fill(false);
          const doneCount = setsState.slice(0, ex.sets).filter(Boolean).length;
          return (
            <div key={ex.id} className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-slate-900">{ex.name}</h3>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {doneCount}/{ex.sets} series
                  </span>
                </div>
                <p className="text-sm text-slate-500">
                  {ex.sets} series · {ex.repsLabel} · {ex.holdSeconds}s por serie
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {Array.from({ length: ex.sets }).map((_, idx) => {
                  const checked = Boolean(setsState[idx]);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleSet(ex, idx)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 tabular-nums ${
                        checked
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      <span>Serie {idx + 1}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => loadHoldTimer(ex)}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Timer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{ex.holdSeconds}s</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEditExercise(ex)}
                  aria-label={`Editar ${ex.name}`}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                {exercises.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteExercise(ex.id)}
                    aria-label={`Eliminar ${ex.name}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Save Session + Direct Log */}
      <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <form onSubmit={handleQuickLog} className="flex items-center gap-2">
          <label htmlFor="quick-physio-min" className="text-xs text-slate-600 whitespace-nowrap">
            Carga rápida (min):
          </label>
          <input
            id="quick-physio-min"
            type="number"
            min={1}
            max={240}
            value={quickMinutes}
            onChange={(e) => setQuickMinutes(e.target.value)}
            className="w-20 min-h-[40px] px-2.5 py-1.5 rounded-xl border border-slate-200 text-sm tabular-nums"
          />
          <button
            type="submit"
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium whitespace-nowrap"
          >
            Anotar
          </button>
        </form>

        <button
          type="button"
          onClick={handleFinishSession}
          disabled={sessionSeconds === 0 && totalSetsCompleted === 0}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          <span>Finalizar y guardar sesión</span>
        </button>
      </div>
    </div>
  );
}
