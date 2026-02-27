import { type Challenge, type Difficulty } from '../types';

const LETTERS = 'ABCDEFGH'.split('');

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function hash(s: string): string { let h = 0; for (const c of s) { h = ((h << 5) - h + c.charCodeAt(0)) | 0; } return Math.abs(h).toString(36).slice(0, 6); }

export function generateNBack(difficulty: Difficulty): Challenge {
  const config = { easy: { n: 1, len: 10, targets: 3 }, medium: { n: 2, len: 12, targets: 4 }, hard: { n: 3, len: 15, targets: 4 } }[difficulty];
  const { n, len, targets } = config;

  const sequence: string[] = [];
  for (let i = 0; i < len; i++) sequence.push(pick(LETTERS));

  const targetIndices = new Set<number>();
  const available = Array.from({ length: len - n }, (_, i) => i + n);
  while (targetIndices.size < targets && available.length > 0) {
    const idx = available.splice(Math.floor(Math.random() * available.length), 1)[0];
    sequence[idx] = sequence[idx - n];
    targetIndices.add(idx);
  }

  const id = `nback-${difficulty}-${hash(sequence.join(''))}`;
  const targetArr = Array.from(targetIndices).sort((a, b) => a - b);

  return {
    id, type: 'n-back', domain: 'working-memory', difficulty,
    title: `${n}-Back Challenge`,
    instructions: `Letters will appear one at a time. Click when the current letter matches the one from ${n} step${n > 1 ? 's' : ''} ago.`,
    timeLimit: difficulty === 'easy' ? 60 : difficulty === 'medium' ? 90 : 120,
    data: { sequence, n, targetIndices: targetArr },
    validateAnswer(answer: number[]) {
      const userSet = new Set(answer);
      let hits = 0, misses = 0, falsePos = 0;
      for (const t of targetArr) { if (userSet.has(t)) hits++; else misses++; }
      for (const a of answer) { if (!targetIndices.has(a)) falsePos++; }
      const score = Math.max(0, Math.round(((hits - falsePos * 0.5) / targetArr.length) * 100));
      const correct = hits === targetArr.length && falsePos === 0;
      return { correct, score, explanation: correct ? 'Perfect! All targets identified.' : `You found ${hits}/${targetArr.length} targets with ${falsePos} false positive${falsePos !== 1 ? 's' : ''}.` };
    },
  };
}
