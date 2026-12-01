/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Activity, Bike, Droplets, Footprints } from 'lucide-react';
import { useState } from 'react';
import { AwardToast } from './components/AwardToast';
import { BikeTracker } from './components/BikeTracker';
import { DashboardView } from './components/DashboardView';
import { DateStrip } from './components/DateStrip';
import { GoalsView } from './components/GoalsView';
import { HistoryView } from './components/HistoryView';
import { PhysioTracker } from './components/PhysioTracker';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { QuickLogModal } from './components/QuickLogModal';
import { RewardsView } from './components/RewardsView';
import { TopBar } from './components/TopBar';
import { WalkTracker } from './components/WalkTracker';
import { WaterTracker } from './components/WaterTracker';
import { useWellnessStore } from './hooks/useWellnessStore';
import { ActivityCategory, NavTab } from './types/wellness';
import { getDateKey } from './utils/wellnessMath';

export default function App() {
  const [selectedDate, setSelectedDate] = useState<string>(() => getDateKey());
  const [activeTab, setActiveTab] = useState<NavTab>('resumen');
  const [activeActivity, setActiveActivity] = useState<ActivityCategory>('walk');
  const [quickModalOpen, setQuickModalOpen] = useState(false);

  const {
    state,
    stats,
    recentAwards,
    dismissAwardToast,
    logWater,
    logWalk,
    logPhysio,
    logBike,
    deleteLog,
    applyGoalPlan,
    upsertGoal,
    deleteGoal,
    toggleGoalActive,
    bumpGoalByTenPercent,
    upsertCircuit,
    deleteCircuit,
    upsertExercise,
    deleteExercise,
    addCustomReward,
    toggleClaimReward,
    deleteCustomReward,
    resetAllData,
  } = useWellnessStore(selectedDate);

  const walkGoal =
    state.goals.find((g) => g.category === 'walk' && g.cadence === 'daily' && g.active)?.target ?? 2500;
  const physioGoal =
    state.goals.find((g) => g.category === 'physio' && g.cadence === 'daily' && g.active)?.target ?? 20;
  const bikeGoal =
    state.goals.find((g) => g.category === 'bike' && g.cadence === 'daily' && g.active)?.target ?? 25;
  const waterGoal =
    state.goals.find((g) => g.category === 'water' && g.cadence === 'daily' && g.active)?.target ?? 2000;

  const handleOpenActivity = (category: ActivityCategory) => {
    setActiveActivity(category);
    setActiveTab('actividades');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24 md:pb-12">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenQuickLog={() => setQuickModalOpen(true)}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        {activeTab === 'resumen' && (
          <div className="space-y-6">
            <DashboardView
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              stats={stats}
              goals={state.goals}
              onAddWater={(ml) => logWater(ml, selectedDate)}
              onOpenActivity={handleOpenActivity}
              onNavigate={setActiveTab}
              onBumpGoal={bumpGoalByTenPercent}
            />
            <PWAInstallBanner />
          </div>
        )}

        {activeTab === 'actividades' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                  Centro de Actividades
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  Registrando en la fecha {selectedDate === getDateKey() ? 'de hoy' : selectedDate}
                </p>
              </div>
              <DateStrip selectedDate={selectedDate} onSelectDate={setSelectedDate} />
            </div>

            {/* Activity Segmented Controls */}
            <div
              className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-200/70 rounded-2xl w-fit"
              role="tablist"
              aria-label="Seleccionar actividad"
            >
              {(
                [
                  { id: 'walk', label: 'Caminata', icon: Footprints },
                  { id: 'physio', label: 'Fisioterapia', icon: Activity },
                  { id: 'bike', label: 'Bicicleta fija', icon: Bike },
                  { id: 'water', label: 'Tomar agua', icon: Droplets },
                ] as { id: ActivityCategory; label: string; icon: typeof Footprints }[]
              ).map((item) => {
                const Icon = item.icon;
                const isSelected = activeActivity === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveActivity(item.id)}
                    className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {activeActivity === 'walk' && (
              <WalkTracker
                circuits={state.circuits}
                dailyWalkMeters={stats.dailyTotals.walkMeters}
                dailyWalkGoal={walkGoal}
                onLogWalk={(params) => logWalk({ ...params, dateKey: selectedDate })}
                onUpsertCircuit={upsertCircuit}
                onDeleteCircuit={deleteCircuit}
              />
            )}

            {activeActivity === 'physio' && (
              <PhysioTracker
                exercises={state.exercises}
                dailyPhysioMinutes={stats.dailyTotals.physioMinutes}
                dailyPhysioGoal={physioGoal}
                onLogPhysio={(params) => logPhysio({ ...params, dateKey: selectedDate })}
                onUpsertExercise={upsertExercise}
                onDeleteExercise={deleteExercise}
              />
            )}

            {activeActivity === 'bike' && (
              <BikeTracker
                dailyBikeMinutes={stats.dailyTotals.bikeMinutes}
                dailyBikeGoal={bikeGoal}
                onLogBike={(params) => logBike({ ...params, dateKey: selectedDate })}
              />
            )}

            {activeActivity === 'water' && (
              <WaterTracker
                dailyWaterMl={stats.dailyTotals.waterMl}
                dailyWaterGoal={waterGoal}
                onAddWater={(ml) => logWater(ml, selectedDate)}
              />
            )}
          </div>
        )}

        {activeTab === 'metas' && (
          <GoalsView
            selectedPlan={state.selectedPlan}
            goals={state.goals}
            stats={stats}
            onApplyPlan={applyGoalPlan}
            onUpsertGoal={upsertGoal}
            onDeleteGoal={deleteGoal}
            onToggleGoalActive={toggleGoalActive}
          />
        )}

        {activeTab === 'premios' && (
          <RewardsView
            stats={stats}
            customRewards={state.customRewards}
            onAddCustomReward={addCustomReward}
            onToggleClaimReward={toggleClaimReward}
            onDeleteCustomReward={deleteCustomReward}
          />
        )}

        {activeTab === 'historial' && (
          <HistoryView
            logs={state.logs}
            stats={stats}
            onDeleteLog={deleteLog}
            onNavigate={setActiveTab}
            onResetAll={resetAllData}
          />
        )}
      </main>

      <QuickLogModal
        open={quickModalOpen}
        onClose={() => setQuickModalOpen(false)}
        onQuickWater={(ml) => logWater(ml, selectedDate)}
        onLaunchActivity={handleOpenActivity}
      />

      <AwardToast
        awards={recentAwards}
        onDismiss={dismissAwardToast}
        onViewAwards={() => setActiveTab('premios')}
      />
    </div>
  );
}
