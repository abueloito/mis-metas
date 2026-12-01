import { Award, Check, Gift, Lock, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { AWARDS_CATALOG } from '../data/defaults';
import { AwardTier, ComputedStats, CustomReward } from '../types/wellness';
import { getUserLevel } from '../utils/wellnessMath';

interface RewardsViewProps {
  stats: ComputedStats;
  customRewards: CustomReward[];
  onAddCustomReward: (reward: Omit<CustomReward, 'id' | 'claimed'>) => void;
  onToggleClaimReward: (rewardId: string) => void;
  onDeleteCustomReward: (rewardId: string) => void;
}

const TIER_LABEL: Record<AwardTier, string> = {
  bronce: 'Bronce',
  plata: 'Plata',
  oro: 'Oro',
  platino: 'Platino',
};

export function RewardsView({
  stats,
  customRewards,
  onAddCustomReward,
  onToggleClaimReward,
  onDeleteCustomReward,
}: RewardsViewProps) {
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const [rewardTitle, setRewardTitle] = useState('');
  const [rewardPoints, setRewardPoints] = useState('300');

  const levelInfo = getUserLevel(stats.totalPoints);
  const evaluatedAwards = AWARDS_CATALOG.map((award) => ({
    award,
    result: award.evaluate(stats),
  }));
  const unlockedCount = evaluatedAwards.filter((x) => x.result.unlocked).length;

  const handleAddReward = (e: React.FormEvent) => {
    e.preventDefault();
    const pts = Number(rewardPoints);
    if (!rewardTitle.trim() || !pts || pts <= 0) return;
    onAddCustomReward({
      title: rewardTitle.trim(),
      requiredPoints: Math.round(pts),
    });
    setRewardTitle('');
    setRewardPoints('300');
  };

  return (
    <div className="space-y-8">
      {/* Header & Level Progress */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-emerald-700">{levelInfo.title}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Vitrina de Premios
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Cada caminata, sesión de fisioterapia, pedaleo y vaso de agua suma puntos y desbloquea medallas automáticamente.
          </p>
        </div>

        <div className="md:w-72 shrink-0 space-y-2">
          <div className="flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {stats.totalPoints.toLocaleString('es-AR')} pts
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              {unlockedCount}/{AWARDS_CATALOG.length} medallas
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all duration-300"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            Próximo nivel a los {levelInfo.nextLevelPoints.toLocaleString('es-AR')} pts
          </p>
        </div>
      </div>

      {/* Medals Grid */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-slate-900">
          Medallas por progreso
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {evaluatedAwards.map(({ award, result }) => (
            <div
              key={award.id}
              className={`bg-white border rounded-2xl p-4 sm:p-5 flex gap-4 transition-colors ${
                result.unlocked ? 'border-amber-300' : 'border-slate-200'
              }`}
            >
              <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center">
                {!imgErrors[award.id] ? (
                  <img
                    src={award.image}
                    alt={award.title}
                    referrerPolicy="no-referrer"
                    onError={() => setImgErrors((prev) => ({ ...prev, [award.id]: true }))}
                    className={`w-full h-full object-cover transition-all ${
                      result.unlocked ? 'opacity-100' : 'grayscale opacity-35'
                    }`}
                  />
                ) : (
                  <Award
                    className={`w-8 h-8 ${result.unlocked ? 'text-amber-600' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                )}
                {!result.unlocked && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-900/10">
                    <Lock className="w-5 h-5 text-slate-700" aria-hidden="true" />
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {TIER_LABEL[award.tier]} · +{award.points} pts · {result.unlocked ? 'Desbloqueado' : 'En progreso'}
                  </p>
                  <h3 className="font-display text-base font-semibold text-slate-900 mt-0.5">
                    {award.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {award.description}
                  </p>
                </div>

                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-slate-600">{result.currentLabel}</span>
                    <span className="font-semibold text-slate-900">{result.progress}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        result.unlocked ? 'bg-amber-500' : 'bg-slate-400'
                      }`}
                      style={{ width: `${result.progress}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Personal Real-Life Rewards */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5 text-amber-600" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Mis recompensas personales
            </h2>
            <p className="text-xs text-slate-500">
              Creá premios reales para darte un gusto cuando alcances cierta cantidad de puntos.
            </p>
          </div>
        </div>

        <form onSubmit={handleAddReward} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div className="sm:col-span-2">
            <label htmlFor="reward-title" className="block text-xs font-medium text-slate-600 mb-1">
              Premio personal
            </label>
            <input
              id="reward-title"
              type="text"
              required
              value={rewardTitle}
              onChange={(e) => setRewardTitle(e.target.value)}
              placeholder="Ej. Almuerzo favorito o salida al cine"
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label htmlFor="reward-pts" className="block text-xs font-medium text-slate-600 mb-1">
              Puntos requeridos
            </label>
            <input
              id="reward-pts"
              type="number"
              required
              min={50}
              max={100000}
              value={rewardPoints}
              onChange={(e) => setRewardPoints(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
            />
          </div>
          <button
            type="submit"
            className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-sm font-medium inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Agregar</span>
          </button>
        </form>

        <div className="divide-y divide-slate-100">
          {customRewards.map((reward) => {
            const canClaim = stats.totalPoints >= reward.requiredPoints;
            return (
              <div
                key={reward.id}
                className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className={`text-sm font-semibold ${reward.claimed ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                    {reward.title}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                    Requiere {reward.requiredPoints.toLocaleString('es-AR')} pts ·{' '}
                    {reward.claimed
                      ? 'Canjeado'
                      : canClaim
                      ? 'Disponible para disfrutar'
                      : `Faltan ${(reward.requiredPoints - stats.totalPoints).toLocaleString('es-AR')} pts`}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={!canClaim && !reward.claimed}
                    onClick={() => onToggleClaimReward(reward.id)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
                      reward.claimed
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : canClaim
                        ? 'bg-amber-600 text-white hover:bg-amber-700'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{reward.claimed ? 'Disfrutado' : 'Canjear'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCustomReward(reward.id)}
                    aria-label={`Eliminar recompensa ${reward.title}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
