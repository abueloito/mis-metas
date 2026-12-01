import {
  Activity,
  ArrowRight,
  Award,
  Bike,
  CheckCircle2,
  Droplets,
  Flame,
  Footprints,
  TrendingUp,
} from 'lucide-react';
import { AWARDS_CATALOG } from '../data/defaults';
import { ActivityCategory, ComputedStats, Goal, NavTab } from '../types/wellness';
import { getCategoryLabel, getGoalProgressValue, getUserLevel } from '../utils/wellnessMath';
import { DateStrip } from './DateStrip';
import { WaterTracker } from './WaterTracker';

interface DashboardViewProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  stats: ComputedStats;
  goals: Goal[];
  onAddWater: (ml: number) => void;
  onOpenActivity: (category: ActivityCategory) => void;
  onNavigate: (tab: NavTab) => void;
  onBumpGoal: (goalId: string) => void;
}

export function DashboardView({
  selectedDate,
  onSelectDate,
  stats,
  goals,
  onAddWater,
  onOpenActivity,
  onNavigate,
  onBumpGoal,
}: DashboardViewProps) {
  const levelInfo = getUserLevel(stats.totalPoints);

  const walkGoal =
    goals.find((g) => g.category === 'walk' && g.cadence === 'daily' && g.active)?.target ?? 2500;
  const physioGoal =
    goals.find((g) => g.category === 'physio' && g.cadence === 'daily' && g.active)?.target ?? 20;
  const bikeGoal =
    goals.find((g) => g.category === 'bike' && g.cadence === 'daily' && g.active)?.target ?? 25;
  const waterGoal =
    goals.find((g) => g.category === 'water' && g.cadence === 'daily' && g.active)?.target ?? 2000;

  // Find closest locked award
  const nextAward = AWARDS_CATALOG.map((a) => ({
    award: a,
    evalResult: a.evaluate(stats),
  }))
    .filter((item) => !item.evalResult.unlocked)
    .sort((a, b) => b.evalResult.progress - a.evalResult.progress)[0];

  const unlockedCount = AWARDS_CATALOG.filter((a) => a.evaluate(stats).unlocked).length;

  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (stats.dailyGoalCompletionPct / 100) * ringCircumference;

  const activityCards: {
    category: ActivityCategory;
    title: string;
    subtitle: string;
    currentLabel: string;
    targetLabel: string;
    pct: number;
    icon: typeof Footprints;
    accentClass: string;
    barClass: string;
  }[] = [
    {
      category: 'walk',
      title: 'Caminata',
      subtitle: 'GPS o circuito por metros',
      currentLabel: `${stats.dailyTotals.walkMeters.toLocaleString('es-AR')} m`,
      targetLabel: `Meta ${walkGoal.toLocaleString('es-AR')} m`,
      pct: Math.min(100, Math.round((stats.dailyTotals.walkMeters / Math.max(1, walkGoal)) * 100)),
      icon: Footprints,
      accentClass: 'text-emerald-600 bg-emerald-50 border-emerald-100',
      barClass: 'bg-emerald-600',
    },
    {
      category: 'physio',
      title: 'Fisioterapia',
      subtitle: 'Ejercicios y temporizador',
      currentLabel: `${stats.dailyTotals.physioMinutes} min`,
      targetLabel: `Meta ${physioGoal} min`,
      pct: Math.min(100, Math.round((stats.dailyTotals.physioMinutes / Math.max(1, physioGoal)) * 100)),
      icon: Activity,
      accentClass: 'text-teal-600 bg-teal-50 border-teal-100',
      barClass: 'bg-teal-600',
    },
    {
      category: 'bike',
      title: 'Bicicleta fija',
      subtitle: 'Tiempo y resistencia',
      currentLabel: `${stats.dailyTotals.bikeMinutes} min`,
      targetLabel: `Meta ${bikeGoal} min`,
      pct: Math.min(100, Math.round((stats.dailyTotals.bikeMinutes / Math.max(1, bikeGoal)) * 100)),
      icon: Bike,
      accentClass: 'text-sky-600 bg-sky-50 border-sky-100',
      barClass: 'bg-sky-600',
    },
    {
      category: 'water',
      title: 'Tomar agua',
      subtitle: 'Hidratación diaria',
      currentLabel: `${stats.dailyTotals.waterMl.toLocaleString('es-AR')} ml`,
      targetLabel: `Meta ${waterGoal.toLocaleString('es-AR')} ml`,
      pct: Math.min(100, Math.round((stats.dailyTotals.waterMl / Math.max(1, waterGoal)) * 100)),
      icon: Droplets,
      accentClass: 'text-cyan-600 bg-cyan-50 border-cyan-100',
      barClass: 'bg-cyan-600',
    },
  ];

  const activeGoals = goals.filter((g) => g.active);

  return (
    <div className="space-y-6">
      {/* Header + Date Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
            Tu rutina de hoy
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {levelInfo.title} · {stats.totalPoints.toLocaleString('es-AR')} puntos · {unlockedCount}/{AWARDS_CATALOG.length} premios
          </p>
        </div>
        <DateStrip selectedDate={selectedDate} onSelectDate={onSelectDate} />
      </div>

      {/* Focal Summary Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {/* Daily Completion Ring + Streak */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative w-24 h-24 shrink-0">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="#f1f5f9"
                  strokeWidth="10"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {stats.dailyGoalCompletionPct}%
                </span>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500">Cumplimiento del día</p>
              <h2 className="font-display text-xl font-semibold text-slate-900 mt-0.5">
                {stats.dailyGoalCompletionPct >= 100
                  ? 'Todas tus metas diarias cumplidas'
                  : stats.dailyGoalCompletionPct > 0
                  ? 'Buen avance en tu jornada'
                  : 'Listo para empezar cuando quieras'}
              </h2>
              <div className="flex flex-wrap items-center gap-4 mt-2.5 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Flame className="w-4 h-4 text-amber-500" aria-hidden="true" />
                  <strong>{stats.activeStreakDays}</strong> {stats.activeStreakDays === 1 ? 'día de racha' : 'días de racha'}
                </span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="tabular-nums">
                  <strong>{stats.totalPoints}</strong> pts acumulados
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('metas')}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <span>Ajustar metas</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Next Award Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          {nextAward ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-amber-700">Próximo premio</p>
                  <h3 className="font-display text-lg font-semibold text-slate-900 mt-0.5">
                    {nextAward.award.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {nextAward.award.conditionLabel}
                  </p>
                </div>
                <Award className="w-6 h-6 text-amber-500 shrink-0" aria-hidden="true" />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                  <span>{nextAward.evalResult.currentLabel}</span>
                  <span className="font-semibold text-slate-900">{nextAward.evalResult.progress}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all duration-300"
                    style={{ width: `${nextAward.evalResult.progress}%` }}
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Award className="w-7 h-7 text-emerald-600 shrink-0" aria-hidden="true" />
              <div>
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  Vitrina completa
                </h3>
                <p className="text-sm text-slate-500">
                  Desbloqueaste todos los premios disponibles.
                </p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => onNavigate('premios')}
            className="text-xs font-semibold text-emerald-700 hover:underline self-start"
          >
            Ver todos los premios ({unlockedCount}/{AWARDS_CATALOG.length})
          </button>
        </div>
      </div>

      {/* Quick Water Bar */}
      <WaterTracker
        dailyWaterMl={stats.dailyTotals.waterMl}
        dailyWaterGoal={waterGoal}
        onAddWater={onAddWater}
        compact
      />

      {/* 4 Activity Launch Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {activityCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.category}
              type="button"
              onClick={() => onOpenActivity(card.category)}
              className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 group"
            >
              <div className="flex items-start justify-between gap-3 w-full">
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${card.accentClass}`}>
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <span className="text-xs font-medium text-slate-400 group-hover:text-emerald-700 inline-flex items-center gap-1">
                  <span>Abrir</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>

              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  {card.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{card.subtitle}</p>
              </div>

              <div className="space-y-2 w-full">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                    {card.currentLabel}
                  </span>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {card.targetLabel}
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${card.barClass}`}
                    style={{ width: `${card.pct}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Goals Progress List */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Progreso de metas activas
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Podés modificar cada meta en cualquier momento desde la pestaña Metas
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('metas')}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-medium whitespace-nowrap"
          >
            Editar metas
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {activeGoals.map((goal) => {
            const current = getGoalProgressValue(goal, stats);
            const pct = Math.min(100, Math.round((current / Math.max(1, goal.target)) * 100));
            const isCompleted = current >= goal.target;

            return (
              <div key={goal.id} className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <CheckCircle2
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      isCompleted ? 'text-emerald-600' : 'text-slate-300'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{goal.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {getCategoryLabel(goal.category)} · {goal.cadence === 'daily' ? 'Meta diaria' : 'Meta semanal'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 sm:w-80 shrink-0">
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-xs tabular-nums mb-1">
                      <span className="font-medium text-slate-800">
                        {Math.round(current).toLocaleString('es-AR')} / {goal.target.toLocaleString('es-AR')} {goal.unit}
                      </span>
                      <span className="text-slate-500">{pct}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${isCompleted ? 'bg-emerald-600' : 'bg-slate-700'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {isCompleted && (
                    <button
                      type="button"
                      onClick={() => onBumpGoal(goal.id)}
                      title="Subir meta un 10%"
                      className="min-h-[36px] px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>+10%</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
