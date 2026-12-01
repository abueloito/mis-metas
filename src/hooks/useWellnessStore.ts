import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AWARDS_CATALOG,
  createGoalsFromPreset,
  INITIAL_STATE,
} from '../data/defaults';
import {
  ActivityLog,
  AppState,
  AwardDefinition,
  Circuit,
  CustomReward,
  Goal,
  PhysioExercise,
  PlanPresetId,
  WalkMode,
} from '../types/wellness';
import { computeStats, getDateKey, playGentleChime } from '../utils/wellnessMath';

const STORAGE_KEY = 'vitalpaso_state_v1';

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      selectedPlan: parsed.selectedPlan ?? INITIAL_STATE.selectedPlan,
      goals: Array.isArray(parsed.goals) && parsed.goals.length > 0 ? parsed.goals : INITIAL_STATE.goals,
      circuits: Array.isArray(parsed.circuits) && parsed.circuits.length > 0 ? parsed.circuits : INITIAL_STATE.circuits,
      exercises: Array.isArray(parsed.exercises) && parsed.exercises.length > 0 ? parsed.exercises : INITIAL_STATE.exercises,
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      customRewards: Array.isArray(parsed.customRewards) ? parsed.customRewards : INITIAL_STATE.customRewards,
      unlockedAwardIds: Array.isArray(parsed.unlockedAwardIds) ? parsed.unlockedAwardIds : [],
      dismissedSuggestions: Array.isArray(parsed.dismissedSuggestions) ? parsed.dismissedSuggestions : [],
    };
  } catch {
    return INITIAL_STATE;
  }
}

export function useWellnessStore(selectedDate: string) {
  const [state, setState] = useState<AppState>(loadState);
  const [recentAwards, setRecentAwards] = useState<AwardDefinition[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const stats = useMemo(() => computeStats(state, selectedDate), [state, selectedDate]);

  // Evaluate newly unlocked awards whenever state changes
  const evaluateAndUnlockAwards = useCallback((nextState: AppState, dateKey: string): AppState => {
    const nextStats = computeStats(nextState, dateKey);
    const newlyUnlocked: AwardDefinition[] = [];
    const unlockedSet = new Set(nextState.unlockedAwardIds);

    for (const award of AWARDS_CATALOG) {
      if (!unlockedSet.has(award.id) && award.evaluate(nextStats).unlocked) {
        unlockedSet.add(award.id);
        newlyUnlocked.push(award);
      }
    }

    if (newlyUnlocked.length > 0) {
      playGentleChime();
      setRecentAwards((prev) => [...newlyUnlocked, ...prev].slice(0, 3));
      return {
        ...nextState,
        unlockedAwardIds: Array.from(unlockedSet),
      };
    }
    return nextState;
  }, []);

  const addLog = useCallback(
    (entry: Omit<ActivityLog, 'id' | 'timestamp'>) => {
      setState((prev) => {
        const newLog: ActivityLog = {
          ...entry,
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: Date.now(),
        };
        const nextState: AppState = {
          ...prev,
          logs: [newLog, ...prev.logs],
        };
        return evaluateAndUnlockAwards(nextState, entry.date);
      });
    },
    [evaluateAndUnlockAwards]
  );

  const logWater = useCallback(
    (ml: number, dateKey: string = selectedDate) => {
      if (ml === 0) return;
      if (ml < 0) {
        // Remove or reduce from today's water logs cleanly
        setState((prev) => {
          let remainingToSubtract = Math.abs(ml);
          const nextLogs: ActivityLog[] = [];
          for (const log of prev.logs) {
            if (log.category === 'water' && log.date === dateKey && remainingToSubtract > 0) {
              if (log.value <= remainingToSubtract) {
                remainingToSubtract -= log.value;
                continue;
              } else {
                nextLogs.push({ ...log, value: log.value - remainingToSubtract });
                remainingToSubtract = 0;
                continue;
              }
            }
            nextLogs.push(log);
          }
          return { ...prev, logs: nextLogs };
        });
        return;
      }

      addLog({
        date: dateKey,
        category: 'water',
        title: 'Toma de agua',
        value: ml,
        unit: 'ml',
      });
    },
    [addLog, selectedDate]
  );

  const logWalk = useCallback(
    (params: {
      meters: number;
      durationSeconds: number;
      walkMode: WalkMode;
      circuitName?: string;
      laps?: number;
      details?: string;
      dateKey?: string;
    }) => {
      if (params.meters <= 0) return;
      addLog({
        date: params.dateKey ?? selectedDate,
        category: 'walk',
        title:
          params.walkMode === 'gps'
            ? 'Caminata con GPS'
            : `Caminata en ${params.circuitName ?? 'circuito'}`,
        value: Math.round(params.meters),
        unit: 'm',
        durationSeconds: params.durationSeconds,
        walkMode: params.walkMode,
        circuitName: params.circuitName,
        laps: params.laps,
        details: params.details,
      });
    },
    [addLog, selectedDate]
  );

  const logPhysio = useCallback(
    (params: {
      minutes: number;
      durationSeconds: number;
      exercisesCompleted: number;
      details?: string;
      dateKey?: string;
    }) => {
      addLog({
        date: params.dateKey ?? selectedDate,
        category: 'physio',
        title: 'Sesión de fisioterapia',
        value: Math.max(1, Math.round(params.minutes)),
        unit: 'min',
        durationSeconds: params.durationSeconds,
        exercisesCompleted: params.exercisesCompleted,
        details: params.details,
      });
    },
    [addLog, selectedDate]
  );

  const logBike = useCallback(
    (params: {
      minutes: number;
      durationSeconds: number;
      resistance: number;
      bikeKm?: number;
      details?: string;
      dateKey?: string;
    }) => {
      if (params.minutes <= 0) return;
      addLog({
        date: params.dateKey ?? selectedDate,
        category: 'bike',
        title: 'Bicicleta fija',
        value: Math.max(1, Math.round(params.minutes)),
        unit: 'min',
        durationSeconds: params.durationSeconds,
        resistance: params.resistance,
        bikeKm: params.bikeKm,
        details: params.details,
      });
    },
    [addLog, selectedDate]
  );

  const deleteLog = useCallback((logId: string) => {
    setState((prev) => ({
      ...prev,
      logs: prev.logs.filter((l) => l.id !== logId),
    }));
  }, []);

  const applyGoalPlan = useCallback((presetId: PlanPresetId) => {
    const generated = createGoalsFromPreset(presetId);
    setState((prev) => {
      const customGoals = prev.goals.filter((g) => !g.autoGenerated);
      return {
        ...prev,
        selectedPlan: presetId,
        goals: [...generated, ...customGoals],
      };
    });
  }, []);

  const upsertGoal = useCallback((goal: Goal) => {
    setState((prev) => {
      const exists = prev.goals.some((g) => g.id === goal.id);
      const nextGoals = exists
        ? prev.goals.map((g) => (g.id === goal.id ? goal : g))
        : [...prev.goals, goal];
      return { ...prev, goals: nextGoals };
    });
  }, []);

  const deleteGoal = useCallback((goalId: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== goalId),
    }));
  }, []);

  const toggleGoalActive = useCallback((goalId: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === goalId ? { ...g, active: !g.active } : g)),
    }));
  }, []);

  const bumpGoalByTenPercent = useCallback((goalId: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        const step = g.unit === 'm' ? 100 : g.unit === 'ml' ? 250 : 1;
        const bumped = Math.max(g.target + step, Math.round((g.target * 1.1) / step) * step);
        return { ...g, target: bumped };
      }),
    }));
  }, []);

  const upsertCircuit = useCallback((circuit: Circuit) => {
    setState((prev) => {
      const exists = prev.circuits.some((c) => c.id === circuit.id);
      const nextCircuits = exists
        ? prev.circuits.map((c) => (c.id === circuit.id ? circuit : c))
        : [...prev.circuits, circuit];
      return { ...prev, circuits: nextCircuits };
    });
  }, []);

  const deleteCircuit = useCallback((circuitId: string) => {
    setState((prev) => ({
      ...prev,
      circuits: prev.circuits.filter((c) => c.id !== circuitId),
    }));
  }, []);

  const upsertExercise = useCallback((exercise: PhysioExercise) => {
    setState((prev) => {
      const exists = prev.exercises.some((e) => e.id === exercise.id);
      const nextExercises = exists
        ? prev.exercises.map((e) => (e.id === exercise.id ? exercise : e))
        : [...prev.exercises, exercise];
      return { ...prev, exercises: nextExercises };
    });
  }, []);

  const deleteExercise = useCallback((exerciseId: string) => {
    setState((prev) => ({
      ...prev,
      exercises: prev.exercises.filter((e) => e.id !== exerciseId),
    }));
  }, []);

  const addCustomReward = useCallback((reward: Omit<CustomReward, 'id' | 'claimed'>) => {
    setState((prev) => ({
      ...prev,
      customRewards: [
        ...prev.customRewards,
        {
          ...reward,
          id: `reward-${Date.now()}`,
          claimed: false,
        },
      ],
    }));
  }, []);

  const toggleClaimReward = useCallback((rewardId: string) => {
    setState((prev) => ({
      ...prev,
      customRewards: prev.customRewards.map((r) =>
        r.id === rewardId ? { ...r, claimed: !r.claimed } : r
      ),
    }));
  }, []);

  const deleteCustomReward = useCallback((rewardId: string) => {
    setState((prev) => ({
      ...prev,
      customRewards: prev.customRewards.filter((r) => r.id !== rewardId),
    }));
  }, []);

  const dismissAwardToast = useCallback((awardId: string) => {
    setRecentAwards((prev) => prev.filter((a) => a.id !== awardId));
  }, []);

  const resetAllData = useCallback(() => {
    const fresh: AppState = {
      ...INITIAL_STATE,
      goals: createGoalsFromPreset('constante'),
    };
    setState(fresh);
    setRecentAwards([]);
  }, []);

  return {
    state,
    stats,
    todayKey: getDateKey(),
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
  };
}
