import { db, type AISession, type ChallengeAttempt, type DailySummary, type UserProfile, type DomainScore, type UserSettings, type WorkModeEntry } from './db';

// ============ USER PROFILE ============

export async function getOrCreateProfile(): Promise<UserProfile> {
  const existing = await db.userProfile.toCollection().first();
  if (existing) return existing;

  const defaultProfile: UserProfile = {
    displayName: '',
    createdAt: Date.now(),
    currentScore: 50,
    streakDays: 0,
    lastStreakDate: '',
    totalChallenges: 0,
    settings: {
      nudgeFrequency: 'default',
      workModeEnabled: false,
      customAiTools: [],
      theme: 'dark',
    },
    workModeHistory: [],
  };

  const id = await db.userProfile.add(defaultProfile);
  return { ...defaultProfile, id };
}

export async function updateProfile(updates: Partial<UserProfile>): Promise<void> {
  const profile = await getOrCreateProfile();
  await db.userProfile.update(profile.id!, updates);
}

export async function updateSettings(settings: Partial<UserSettings>): Promise<void> {
  const profile = await getOrCreateProfile();
  await db.userProfile.update(profile.id!, {
    settings: { ...profile.settings, ...settings },
  });
}

// ============ AI SESSIONS ============

export async function startAiSession(toolName: string, url: string): Promise<number> {
  return db.aiSessions.add({
    timestamp: Date.now(),
    toolName,
    url,
    durationSeconds: 0,
    promptCount: 0,
    copyCount: 0,
  });
}

export async function updateAiSession(id: number, updates: Partial<AISession>): Promise<void> {
  await db.aiSessions.update(id, updates);
}

export async function endAiSession(id: number): Promise<void> {
  const session = await db.aiSessions.get(id);
  if (session) {
    const duration = Math.round((Date.now() - session.timestamp) / 1000);
    await db.aiSessions.update(id, { endedAt: Date.now(), durationSeconds: duration });
  }
}

export async function incrementPromptCount(sessionId: number): Promise<void> {
  const session = await db.aiSessions.get(sessionId);
  if (session) {
    await db.aiSessions.update(sessionId, { promptCount: session.promptCount + 1 });
  }
}

export async function incrementCopyCount(sessionId: number): Promise<void> {
  const session = await db.aiSessions.get(sessionId);
  if (session) {
    await db.aiSessions.update(sessionId, { copyCount: session.copyCount + 1 });
  }
}

export async function getTodaysSessions(): Promise<AISession[]> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  return db.aiSessions.where('timestamp').aboveOrEqual(startOfDay.getTime()).toArray();
}

export async function getSessionsSince(since: number): Promise<AISession[]> {
  return db.aiSessions.where('timestamp').aboveOrEqual(since).toArray();
}

export async function getRecentPromptCount(windowMinutes: number = 60): Promise<number> {
  const since = Date.now() - windowMinutes * 60 * 1000;
  const sessions = await db.aiSessions.where('timestamp').aboveOrEqual(since).toArray();
  return sessions.reduce((sum, s) => sum + s.promptCount, 0);
}

// ============ CHALLENGE ATTEMPTS ============

export async function recordChallengeAttempt(attempt: Omit<ChallengeAttempt, 'id'>): Promise<number> {
  const id = await db.challengeAttempts.add(attempt as ChallengeAttempt);

  // Update domain scores
  await updateDomainScore(attempt.domain, attempt.difficulty, attempt.correct, attempt.score);

  // Update profile
  const profile = await getOrCreateProfile();
  await db.userProfile.update(profile.id!, {
    totalChallenges: profile.totalChallenges + 1,
  });

  return id;
}

export async function getRecentAttempts(days: number = 7): Promise<ChallengeAttempt[]> {
  const since = Date.now() - days * 24 * 60 * 60 * 1000;
  return db.challengeAttempts.where('timestamp').aboveOrEqual(since).toArray();
}

export async function getAttemptsByDomain(domain: string, days: number = 7): Promise<ChallengeAttempt[]> {
  const since = Date.now() - days * 24 * 60 * 60 * 1000;
  return db.challengeAttempts
    .where('[domain+timestamp]')
    .between([domain, since], [domain, Date.now()])
    .toArray();
}

export async function getRecentChallengeIds(hours: number = 48): Promise<string[]> {
  const since = Date.now() - hours * 60 * 60 * 1000;
  const attempts = await db.challengeAttempts.where('timestamp').aboveOrEqual(since).toArray();
  return attempts.map(a => a.challengeId);
}

export async function getTodaysChallengeCount(): Promise<number> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  return db.challengeAttempts.where('timestamp').aboveOrEqual(startOfDay.getTime()).count();
}

// ============ DOMAIN SCORES ============

async function updateDomainScore(domain: string, difficulty: string, correct: boolean, score: number): Promise<void> {
  let domainScore = await db.domainScores.where('domain').equals(domain).first();

  if (!domainScore) {
    domainScore = {
      domain: domain as DomainScore['domain'],
      difficulty: 'easy',
      consecutiveCorrect: 0,
      consecutiveIncorrect: 0,
      totalAttempts: 0,
      totalCorrect: 0,
      averageScore: 0,
    };
    domainScore.id = await db.domainScores.add(domainScore);
  }

  const newTotalAttempts = domainScore.totalAttempts + 1;
  const newTotalCorrect = domainScore.totalCorrect + (correct ? 1 : 0);
  const newAvgScore = ((domainScore.averageScore * domainScore.totalAttempts) + score) / newTotalAttempts;

  let newConsecutiveCorrect = correct ? domainScore.consecutiveCorrect + 1 : 0;
  let newConsecutiveIncorrect = correct ? 0 : domainScore.consecutiveIncorrect + 1;

  // Adaptive difficulty
  let newDifficulty = domainScore.difficulty;
  if (newConsecutiveCorrect >= 3) {
    if (domainScore.difficulty === 'easy') newDifficulty = 'medium';
    else if (domainScore.difficulty === 'medium') newDifficulty = 'hard';
    newConsecutiveCorrect = 0;
  }
  if (newConsecutiveIncorrect >= 2) {
    if (domainScore.difficulty === 'hard') newDifficulty = 'medium';
    else if (domainScore.difficulty === 'medium') newDifficulty = 'easy';
    newConsecutiveIncorrect = 0;
  }

  await db.domainScores.update(domainScore.id!, {
    difficulty: newDifficulty,
    consecutiveCorrect: newConsecutiveCorrect,
    consecutiveIncorrect: newConsecutiveIncorrect,
    totalAttempts: newTotalAttempts,
    totalCorrect: newTotalCorrect,
    averageScore: newAvgScore,
  });
}

export async function getDomainScores(): Promise<DomainScore[]> {
  const domains: DomainScore['domain'][] = ['working-memory', 'critical-thinking', 'pattern-recognition', 'problem-decomposition'];
  const scores: DomainScore[] = [];

  for (const domain of domains) {
    let score = await db.domainScores.where('domain').equals(domain).first();
    if (!score) {
      score = {
        domain,
        difficulty: 'easy',
        consecutiveCorrect: 0,
        consecutiveIncorrect: 0,
        totalAttempts: 0,
        totalCorrect: 0,
        averageScore: 0,
      };
    }
    scores.push(score);
  }

  return scores;
}

export async function getCurrentDifficulty(domain: string): Promise<'easy' | 'medium' | 'hard'> {
  const score = await db.domainScores.where('domain').equals(domain).first();
  return score?.difficulty ?? 'easy';
}

// ============ DAILY SUMMARIES ============

export async function getOrCreateDailySummary(date: string): Promise<DailySummary> {
  const existing = await db.dailySummaries.where('date').equals(date).first();
  if (existing) return existing;

  const summary: DailySummary = {
    date,
    totalAiSessions: 0,
    totalPrompts: 0,
    totalAiMinutes: 0,
    challengesCompleted: 0,
    challengesSkipped: 0,
    dailyScore: 0,
  };

  summary.id = await db.dailySummaries.add(summary);
  return summary;
}

export async function updateDailySummary(date: string, updates: Partial<DailySummary>): Promise<void> {
  const summary = await getOrCreateDailySummary(date);
  await db.dailySummaries.update(summary.id!, updates);
}

export async function getDailySummaries(days: number = 30): Promise<DailySummary[]> {
  const summaries = await db.dailySummaries.orderBy('date').reverse().limit(days).toArray();
  return summaries.reverse();
}

// ============ STREAK ============

export async function updateStreak(): Promise<number> {
  const profile = await getOrCreateProfile();
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

  if (profile.lastStreakDate === today) {
    return profile.streakDays;
  }

  let newStreak: number;
  if (profile.lastStreakDate === yesterday) {
    newStreak = profile.streakDays + 1;
  } else if (profile.lastStreakDate === '') {
    newStreak = 1;
  } else {
    newStreak = 1; // streak broken
  }

  await db.userProfile.update(profile.id!, {
    streakDays: newStreak,
    lastStreakDate: today,
  });

  return newStreak;
}

// ============ WORK MODE ============

export async function toggleWorkMode(enabled: boolean): Promise<void> {
  const profile = await getOrCreateProfile();

  if (enabled) {
    const entry: WorkModeEntry = { startedAt: Date.now() };
    await db.userProfile.update(profile.id!, {
      settings: { ...profile.settings, workModeEnabled: true },
      workModeHistory: [...profile.workModeHistory, entry],
    });
  } else {
    const history = [...profile.workModeHistory];
    const lastEntry = history[history.length - 1];
    if (lastEntry && !lastEntry.endedAt) {
      lastEntry.endedAt = Date.now();
      lastEntry.durationMinutes = Math.round((Date.now() - lastEntry.startedAt) / 60000);
    }
    await db.userProfile.update(profile.id!, {
      settings: { ...profile.settings, workModeEnabled: false },
      workModeHistory: history,
    });
  }
}

// ============ DATA EXPORT ============

export async function exportAllData(): Promise<string> {
  const data = {
    exportedAt: new Date().toISOString(),
    version: '1.0.0',
    profile: await db.userProfile.toArray(),
    aiSessions: await db.aiSessions.toArray(),
    challengeAttempts: await db.challengeAttempts.toArray(),
    dailySummaries: await db.dailySummaries.toArray(),
    domainScores: await db.domainScores.toArray(),
  };
  return JSON.stringify(data, null, 2);
}

export async function deleteAllData(): Promise<void> {
  await db.delete();
  window.location.reload();
}
