export type Domain = 'working-memory' | 'critical-thinking' | 'pattern-recognition' | 'problem-decomposition';
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Challenge {
  id: string;
  type: string;
  domain: Domain;
  difficulty: Difficulty;
  title: string;
  instructions: string;
  timeLimit: number;
  data: any;
  validateAnswer: (answer: any) => { correct: boolean; score: number; explanation: string };
}

export interface ChallengeResult {
  challengeId: string;
  domain: Domain;
  difficulty: Difficulty;
  correct: boolean;
  score: number;
  timeTaken: number;
  explanation: string;
}

export type ChallengeGenerator = (difficulty: Difficulty) => Challenge;
