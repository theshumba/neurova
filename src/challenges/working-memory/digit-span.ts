import { type Challenge, type Difficulty } from '../types';

function hash(s: string): string { let h = 0; for (const c of s) { h = ((h << 5) - h + c.charCodeAt(0)) | 0; } return Math.abs(h).toString(36).slice(0, 6); }

export function generateDigitSpan(difficulty: Difficulty): Challenge {
  const config = {
    easy: { len: 5, direction: 'forward' as const },
    medium: { len: 6, direction: (Math.random() > 0.5 ? 'forward' : 'backward') as 'forward' | 'backward' },
    hard: { len: 7, direction: 'backward' as const },
  }[difficulty];

  const digits: number[] = [];
  for (let i = 0; i < config.len; i++) digits.push(Math.floor(Math.random() * 9) + 1);

  const expected = config.direction === 'backward' ? [...digits].reverse() : [...digits];
  const id = `digitspan-${difficulty}-${hash(digits.join(''))}`;

  return {
    id, type: 'digit-span', domain: 'working-memory', difficulty,
    title: `Digit Span (${config.direction === 'forward' ? 'Forward' : 'Backward'})`,
    instructions: `Remember the ${config.len} digits shown, then enter them in ${config.direction} order.`,
    timeLimit: difficulty === 'easy' ? 45 : 60,
    data: { digits, direction: config.direction },
    validateAnswer(answer: number[]) {
      let correct = 0;
      for (let i = 0; i < expected.length; i++) { if (answer[i] === expected[i]) correct++; }
      const score = Math.round((correct / expected.length) * 100);
      return { correct: score === 100, score, explanation: score === 100 ? 'Perfect!' : `${correct}/${expected.length} digits correct. Expected: ${expected.join(' ')}` };
    },
  };
}
