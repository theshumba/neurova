import Dexie, { type Table } from 'dexie';

export interface AISession {
  id?: number;
  timestamp: number;
  toolName: string;
  url: string;
  durationSeconds: number;
  promptCount: number;
  copyCount: number;
  endedAt?: number;
}

export interface ChallengeAttempt {
  id?: number;
  timestamp: number;
  challengeType: string;
  challengeId: string;
  domain: 'working-memory' | 'critical-thinking' | 'pattern-recognition' | 'problem-decomposition';
  difficulty: 'easy' | 'medium' | 'hard';
  score: number;       // 0-100
  timeTakenSeconds: number;
  skipped: boolean;
  correct: boolean;
}

export interface DailySummary {
  id?: number;
  date: string;        // YYYY-MM-DD
  totalAiSessions: number;
  totalPrompts: number;
  totalAiMinutes: number;
  challengesCompleted: number;
  challengesSkipped: number;
  dailyScore: number;
}

export interface UserProfile {
  id?: number;
  displayName: string;
  createdAt: number;
  currentScore: number;
  streakDays: number;
  lastStreakDate: string;    // YYYY-MM-DD
  totalChallenges: number;
  settings: UserSettings;
  workModeHistory: WorkModeEntry[];
}

export interface UserSettings {
  nudgeFrequency: 'less' | 'default' | 'more';
  workModeEnabled: boolean;
  customAiTools: CustomAiTool[];
  theme: 'dark';
}

export interface CustomAiTool {
  name: string;
  urlPattern: string;
  enabled: boolean;
}

export interface WorkModeEntry {
  startedAt: number;
  endedAt?: number;
  durationMinutes?: number;
}

export interface DomainScore {
  id?: number;
  domain: 'working-memory' | 'critical-thinking' | 'pattern-recognition' | 'problem-decomposition';
  difficulty: 'easy' | 'medium' | 'hard';
  consecutiveCorrect: number;
  consecutiveIncorrect: number;
  totalAttempts: number;
  totalCorrect: number;
  averageScore: number;
}

class NeurovaDatabase extends Dexie {
  aiSessions!: Table<AISession>;
  challengeAttempts!: Table<ChallengeAttempt>;
  dailySummaries!: Table<DailySummary>;
  userProfile!: Table<UserProfile>;
  domainScores!: Table<DomainScore>;

  constructor() {
    super('neurova');
    this.version(1).stores({
      aiSessions: '++id, timestamp, toolName, [toolName+timestamp]',
      challengeAttempts: '++id, timestamp, domain, difficulty, challengeId, [domain+timestamp]',
      dailySummaries: '++id, &date',
      userProfile: '++id',
      domainScores: '++id, &domain',
    });
  }
}

export const db = new NeurovaDatabase();
