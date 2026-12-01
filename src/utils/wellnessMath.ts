import { AWARDS_CATALOG } from '../data/defaults';
import {
  ActivityCategory,
  ActivityLog,
  AppState,
  ComputedStats,
  Goal,
} from '../types/wellness';

export function getDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getRecentDateKeys(count: number = 7): string[] {
  const keys: string[] = [];
  const base = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    keys.push(getDateKey(d));
  }
  return keys;
}

export function getWeekDateKeys(referenceDateKey: string): string[] {
  const [y, m, d] = referenceDateKey.split('-').map(Number);
  const ref = new Date(y, m - 1, d);
  const day = ref.getDay(); // 0 = Sun, 1 = Mon
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(ref);
  monday.setDate(ref.getDate() + diffToMonday);

  const keys: string[] = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    keys.push(getDateKey(cur));
  }
  return keys;
}

export function formatShortDay(dateKey: string): { weekday: string; dayNum: string; isToday: boolean } {
  const todayKey = getDateKey();
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const weekdays = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  return {
    weekday: weekdays[dt.getDay()],
    dayNum: String(d),
    isToday: dateKey === todayKey,
  };
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function getGoalProgressValue(
  goal: Goal,
  stats: ComputedStats
): number {
  const source = goal.cadence === 'daily' ? stats.dailyTotals : stats.weeklyTotals;
  switch (goal.category) {
    case 'walk':
      return source.walkMeters;
    case 'physio':
      return goal.unit === 'sesiones' ? source.physioSessions : source.physioMinutes;
    case 'bike':
      return goal.unit === 'sesiones' ? source.bikeSessions : source.bikeMinutes;
    case 'water':
      return source.waterMl;
  }
}

export function getCategoryLabel(category: ActivityCategory): string {
  switch (category) {
    case 'walk':
      return 'Caminata';
    case 'physio':
      return 'Fisioterapia';
    case 'bike':
      return 'Bicicleta fija';
    case 'water':
      return 'Hidratación';
  }
}

export function computeStats(state: AppState, selectedDate: string): ComputedStats {
  const todayKey = getDateKey();
  const weekKeys = new Set(getWeekDateKeys(selectedDate));

  const dailyTotals = {
    walkMeters: 0,
    physioMinutes: 0,
    physioSessions: 0,
    bikeMinutes: 0,
    bikeSessions: 0,
    waterMl: 0,
  };

  const weeklyTotals = {
    walkMeters: 0,
    physioMinutes: 0,
    physioSessions: 0,
    bikeMinutes: 0,
    bikeSessions: 0,
    waterMl: 0,
  };

  const allTimeTotals = {
    walkMeters: 0,
    walkSessions: 0,
    gpsWalks: 0,
    circuitWalks: 0,
    physioMinutes: 0,
    physioSessions: 0,
    bikeMinutes: 0,
    bikeSessions: 0,
    waterMl: 0,
    daysWithWaterGoalMet: 0,
    tripleCrownDays: 0,
  };

  const waterByDay = new Map<string, number>();
  const categoriesByDay = new Map<string, Set<ActivityCategory>>();

  for (const log of state.logs) {
    if (!categoriesByDay.has(log.date)) {
      categoriesByDay.set(log.date, new Set());
    }
    categoriesByDay.get(log.date)!.add(log.category);

    const isSelectedDay = log.date === selectedDate;
    const isInWeek = weekKeys.has(log.date);

    if (log.category === 'walk') {
      allTimeTotals.walkMeters += log.value;
      allTimeTotals.walkSessions += 1;
      if (log.walkMode === 'gps') allTimeTotals.gpsWalks += 1;
      if (log.walkMode === 'circuit') allTimeTotals.circuitWalks += 1;
      if (isSelectedDay) dailyTotals.walkMeters += log.value;
      if (isInWeek) weeklyTotals.walkMeters += log.value;
    } else if (log.category === 'physio') {
      allTimeTotals.physioMinutes += log.value;
      allTimeTotals.physioSessions += 1;
      if (isSelectedDay) {
        dailyTotals.physioMinutes += log.value;
        dailyTotals.physioSessions += 1;
      }
      if (isInWeek) {
        weeklyTotals.physioMinutes += log.value;
        weeklyTotals.physioSessions += 1;
      }
    } else if (log.category === 'bike') {
      allTimeTotals.bikeMinutes += log.value;
      allTimeTotals.bikeSessions += 1;
      if (isSelectedDay) {
        dailyTotals.bikeMinutes += log.value;
        dailyTotals.bikeSessions += 1;
      }
      if (isInWeek) {
        weeklyTotals.bikeMinutes += log.value;
        weeklyTotals.bikeSessions += 1;
      }
    } else if (log.category === 'water') {
      allTimeTotals.waterMl += log.value;
      waterByDay.set(log.date, (waterByDay.get(log.date) ?? 0) + log.value);
      if (isSelectedDay) dailyTotals.waterMl += log.value;
      if (isInWeek) weeklyTotals.waterMl += log.value;
    }
  }

  const waterGoal =
    state.goals.find((g) => g.category === 'water' && g.cadence === 'daily' && g.active)
      ?.target ?? 2000;

  for (const [, ml] of waterByDay) {
    if (ml >= waterGoal) {
      allTimeTotals.daysWithWaterGoalMet += 1;
    }
  }

  for (const [, cats] of categoriesByDay) {
    const hasWalk = cats.has('walk');
    const hasMovement = cats.has('physio') || cats.has('bike');
    const hasWater = cats.has('water');
    if (hasWalk && hasMovement && hasWater) {
      allTimeTotals.tripleCrownDays += 1;
    }
  }

  // Compute consecutive active streak ending today or yesterday
  let streak = 0;
  const today = new Date();
  const hasToday = categoriesByDay.has(todayKey);
  const startOffset = hasToday ? 0 : 1;
  for (let i = startOffset; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = getDateKey(d);
    if (categoriesByDay.has(key)) {
      streak += 1;
    } else {
      break;
    }
  }

  const baseStats: ComputedStats = {
    selectedDate,
    todayKey,
    dailyTotals,
    weeklyTotals,
    allTimeTotals,
    activeStreakDays: streak,
    dailyGoalCompletionPct: 0,
    totalPoints: 0,
  };

  // Daily goal completion %
  const activeDailyGoals = state.goals.filter((g) => g.active && g.cadence === 'daily');
  if (activeDailyGoals.length > 0) {
    const sumPct = activeDailyGoals.reduce((acc, g) => {
      const current = getGoalProgressValue(g, baseStats);
      return acc + Math.min(1, current / Math.max(1, g.target));
    }, 0);
    baseStats.dailyGoalCompletionPct = Math.round((sumPct / activeDailyGoals.length) * 100);
  }

  // Points: activity points + unlocked award points
  let activityPoints = 0;
  for (const log of state.logs) {
    if (log.category === 'walk') activityPoints += Math.max(10, Math.round(log.value / 100));
    if (log.category === 'physio') activityPoints += Math.max(15, Math.round(log.value * 2));
    if (log.category === 'bike') activityPoints += Math.max(15, Math.round(log.value * 2));
    if (log.category === 'water') activityPoints += Math.round(log.value / 50);
  }

  let awardPoints = 0;
  for (const award of AWARDS_CATALOG) {
    if (award.evaluate(baseStats).unlocked) {
      awardPoints += award.points;
    }
  }

  baseStats.totalPoints = activityPoints + awardPoints;
  return baseStats;
}

export function getUserLevel(points: number): { title: string; nextLevelPoints: number; progressPct: number } {
  if (points < 150) {
    return { title: 'Nivel 1 · Inicio Activo', nextLevelPoints: 150, progressPct: Math.round((points / 150) * 100) };
  }
  if (points < 400) {
    return {
      title: 'Nivel 2 · Rutina Constante',
      nextLevelPoints: 400,
      progressPct: Math.round(((points - 150) / 250) * 100),
    };
  }
  if (points < 800) {
    return {
      title: 'Nivel 3 · Vitalidad Sostenida',
      nextLevelPoints: 800,
      progressPct: Math.round(((points - 400) / 400) * 100),
    };
  }
  return {
    title: 'Nivel 4 · Maestro del Bienestar',
    nextLevelPoints: 1200,
    progressPct: Math.min(100, Math.round(((points - 800) / 400) * 100)),
  };
}

export function getLogSummaryText(log: ActivityLog): string {
  const parts: string[] = [];
  if (log.category === 'walk') {
    parts.push(`${Math.round(log.value).toLocaleString('es-AR')} m`);
    if (log.walkMode === 'gps') parts.push('GPS en vivo');
    if (log.walkMode === 'circuit') {
      parts.push(log.circuitName ? `Circuito ${log.circuitName}` : 'Por circuito');
      if (log.laps) parts.push(`${log.laps} vueltas`);
    }
    if (log.durationSeconds) parts.push(formatDuration(log.durationSeconds));
  } else if (log.category === 'physio') {
    parts.push(`${Math.round(log.value)} min`);
    if (log.exercisesCompleted) parts.push(`${log.exercisesCompleted} ejercicios`);
  } else if (log.category === 'bike') {
    parts.push(`${Math.round(log.value)} min`);
    if (log.resistance) parts.push(`Nivel ${log.resistance}/10`);
    if (log.bikeKm) parts.push(`${log.bikeKm} km`);
  } else if (log.category === 'water') {
    parts.push(`${Math.round(log.value)} ml`);
  }
  if (log.details) parts.push(log.details);
  return parts.join(' · ');
}

export function playGentleChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.11);
      gain.gain.setValueAtTime(0.001, now + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.08, now + i * 0.11 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.38);
    });
  } catch {
    // Ignore audio context restrictions
  }
}
