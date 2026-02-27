import { db } from '@/storage/db';

export interface ScoreBreakdown {
  overall: number;
  performance: number;
  consistency: number;
  balance: number;
  trend: number;
  domainScores: {
    'working-memory': number;
    'critical-thinking': number;
    'pattern-recognition': number;
    'problem-decomposition': number;
  };
}

export async function calculateScore(): Promise<ScoreBreakdown> {
  const now = Date.now();
  const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
  const fourteenDaysAgo = now - 14 * 24 * 60 * 60 * 1000;

  const currentAttempts = await db.challengeAttempts.where('timestamp').between(sevenDaysAgo, now).toArray();
  const previousAttempts = await db.challengeAttempts.where('timestamp').between(fourteenDaysAgo, sevenDaysAgo).toArray();
  const currentSessions = await db.aiSessions.where('timestamp').between(sevenDaysAgo, now).toArray();

  const performance = calcPerformance(currentAttempts);
  const consistency = calcConsistency(currentAttempts);
  const balance = calcBalance(currentAttempts, currentSessions);
  const overall = Math.round(performance * 0.5 + consistency * 0.3 + balance * 0.2);
  const prevPerformance = calcPerformance(previousAttempts);
  const trend = performance - prevPerformance;
  const domainScores = calcDomainScores(currentAttempts);

  return { overall, performance, consistency, balance, trend, domainScores };
}

function calcPerformance(attempts: any[]): number {
  if (attempts.length === 0) return 50;
  const nonSkipped = attempts.filter((a: any) => !a.skipped);
  if (nonSkipped.length === 0) return 30;
  const weighted = nonSkipped.map((a: any) => {
    const mult = a.difficulty === 'hard' ? 1.3 : a.difficulty === 'medium' ? 1.1 : 1.0;
    return a.score * mult;
  });
  return Math.min(100, Math.round(weighted.reduce((s: number, v: number) => s + v, 0) / weighted.length));
}

function calcConsistency(attempts: any[]): number {
  if (attempts.length === 0) return 0;
  const days = new Set(attempts.map((a: any) => new Date(a.timestamp).toISOString().split('T')[0]));
  const dayScore = (days.size / 7) * 100;
  const perDay = Array.from(days).map(d => attempts.filter((a: any) => new Date(a.timestamp).toISOString().split('T')[0] === d).length);
  const avg = attempts.length / Math.max(days.size, 1);
  const variance = perDay.reduce((s, c) => s + Math.pow(c - avg, 2), 0) / Math.max(perDay.length, 1);
  return Math.min(100, Math.round(dayScore + Math.max(0, 20 - variance * 2)));
}

function calcBalance(attempts: any[], sessions: any[]): number {
  const aiMin = sessions.reduce((s: number, x: any) => s + x.durationSeconds / 60, 0);
  const chMin = attempts.reduce((s: number, x: any) => s + x.timeTakenSeconds / 60, 0);
  if (aiMin === 0 && chMin === 0) return 50;
  if (aiMin === 0) return 90;
  const ratio = chMin / aiMin;
  if (ratio >= 0.15) return 90;
  if (ratio >= 0.1) return 75;
  if (ratio >= 0.05) return 60;
  if (ratio >= 0.02) return 40;
  return 20;
}

function calcDomainScores(attempts: any[]): ScoreBreakdown['domainScores'] {
  const domains = ['working-memory', 'critical-thinking', 'pattern-recognition', 'problem-decomposition'] as const;
  const scores: any = {};
  for (const d of domains) {
    const da = attempts.filter((a: any) => a.domain === d && !a.skipped);
    scores[d] = da.length === 0 ? 50 : Math.round(da.reduce((s: number, a: any) => s + a.score, 0) / da.length);
  }
  return scores;
}

export async function generateWeeklyReport() {
  const score = await calculateScore();
  const profile = await db.userProfile.toCollection().first();
  const now = Date.now();
  const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
  const attempts = await db.challengeAttempts.where('timestamp').between(sevenDaysAgo, now).toArray();
  const sessions = await db.aiSessions.where('timestamp').between(sevenDaysAgo, now).toArray();
  const entries = Object.entries(score.domainScores) as [string, number][];
  entries.sort((a, b) => b[1] - a[1]);
  return {
    score: score.overall,
    trend: score.trend,
    challengesCompleted: attempts.filter((a: any) => !a.skipped).length,
    totalAiSessions: sessions.length,
    totalPrompts: sessions.reduce((s: number, x: any) => s + x.promptCount, 0),
    strongestDomain: entries[0]?.[0] ?? 'working-memory',
    weakestDomain: entries[entries.length - 1]?.[0] ?? 'problem-decomposition',
    streakDays: profile?.streakDays ?? 0,
  };
}
