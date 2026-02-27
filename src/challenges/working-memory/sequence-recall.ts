import { type Challenge, type Difficulty } from '../types';

const POOLS = {
  colors: ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Orange', 'Pink', 'Cyan'],
  shapes: ['Circle', 'Square', 'Triangle', 'Star', 'Diamond', 'Heart', 'Moon', 'Cross'],
  letters: 'ABCDEFGHJKLMNPQRSTUVWXYZ'.split(''),
};

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function shuffle<T>(arr: T[]): T[] { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hash(s: string): string { let h = 0; for (const c of s) { h = ((h << 5) - h + c.charCodeAt(0)) | 0; } return Math.abs(h).toString(36).slice(0, 6); }

export function generateSequenceRecall(difficulty: Difficulty): Challenge {
  const config = { easy: { len: 4, displayMs: 3000 }, medium: { len: 6, displayMs: 2000 }, hard: { len: 8, displayMs: 1500 } }[difficulty];
  const poolType = pick(Object.keys(POOLS) as (keyof typeof POOLS)[]);
  const pool = POOLS[poolType];
  const sequence: string[] = [];
  for (let i = 0; i < config.len; i++) sequence.push(pick(pool));

  const id = `seqrecall-${difficulty}-${hash(sequence.join(','))}`;

  return {
    id, type: 'sequence-recall', domain: 'working-memory', difficulty,
    title: 'Sequence Recall',
    instructions: `Remember the sequence of ${config.len} items shown. Reproduce them in the exact order.`,
    timeLimit: difficulty === 'easy' ? 60 : 90,
    data: { sequence, displayTimeMs: config.displayMs, pool: shuffle([...new Set([...sequence, ...pool.slice(0, Math.min(pool.length, config.len + 4))])]) },
    validateAnswer(answer: string[]) {
      let correct = 0;
      for (let i = 0; i < sequence.length; i++) { if (answer[i] === sequence[i]) correct++; }
      const score = Math.round((correct / sequence.length) * 100);
      return { correct: score === 100, score, explanation: score === 100 ? 'Perfect recall!' : `${correct}/${sequence.length} items in the correct position.` };
    },
  };
}
