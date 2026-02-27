import { type Challenge, type Difficulty } from '../types';

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function shuffle<T>(arr: T[]): T[] { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hash(s: string): string { let h = 0; for (const c of s) { h = ((h << 5) - h + c.charCodeAt(0)) | 0; } return Math.abs(h).toString(36).slice(0, 6); }

interface SeqRule { name: string; generate: (start: number, length: number) => number[]; }

const RULES: SeqRule[] = [
  { name: 'Add constant', generate: (s, l) => { const d = pick([2, 3, 4, 5, 7]); return Array.from({ length: l }, (_, i) => s + d * i); } },
  { name: 'Subtract constant', generate: (s, l) => { const d = pick([2, 3, 4, 5]); return Array.from({ length: l }, (_, i) => s - d * i); } },
  { name: 'Multiply by constant', generate: (s, l) => { const m = pick([2, 3]); let v = s; return Array.from({ length: l }, () => { const r = v; v *= m; return r; }); } },
  { name: 'Square numbers', generate: (_, l) => { const off = pick([1, 2, 3]); return Array.from({ length: l }, (_, i) => (i + off) ** 2); } },
  { name: 'Cube numbers', generate: (_, l) => { const off = pick([1, 2]); return Array.from({ length: l }, (_, i) => (i + off) ** 3); } },
  { name: 'Fibonacci-like', generate: (_, l) => { const a = pick([1, 2, 3]); const b = pick([1, 2, 3]); const seq = [a, b]; while (seq.length < l) seq.push(seq[seq.length - 1] + seq[seq.length - 2]); return seq.slice(0, l); } },
  { name: 'Triangular numbers', generate: (_, l) => Array.from({ length: l }, (_, i) => ((i + 1) * (i + 2)) / 2) },
  { name: 'Powers of 2', generate: (_, l) => Array.from({ length: l }, (_, i) => 2 ** (i + 1)) },
  { name: 'Alternating add', generate: (s, l) => { const [a, b] = [pick([1, 2, 3]), pick([4, 5, 6])]; let v = s; return Array.from({ length: l }, (_, i) => { const r = v; v += i % 2 === 0 ? a : b; return r; }); } },
  { name: 'Increasing difference', generate: (s, l) => { let v = s; let d = pick([1, 2]); return Array.from({ length: l }, () => { const r = v; v += d; d++; return r; }); } },
];

export function generateSequenceCompletion(difficulty: Difficulty): Challenge {
  const seqLength = difficulty === 'easy' ? 5 : difficulty === 'medium' ? 6 : 7;
  const numOptions = difficulty === 'hard' ? 5 : 4;

  const ruleSet = difficulty === 'easy' ? RULES.slice(0, 4) : difficulty === 'medium' ? RULES.slice(0, 7) : RULES;
  const rule = pick(ruleSet);
  const start = pick([1, 2, 3, 5, 10]);
  const full = rule.generate(start, seqLength + 1);
  const sequence = full.slice(0, seqLength);
  const answer = full[seqLength];

  // Generate wrong options near the answer
  const wrongs = new Set<number>();
  while (wrongs.size < numOptions - 1) {
    const offset = pick([-3, -2, -1, 1, 2, 3, 5, -5]);
    const w = answer + offset;
    if (w !== answer && !wrongs.has(w)) wrongs.add(w);
  }

  const options = shuffle([answer, ...wrongs]);
  const correctIndex = options.indexOf(answer);
  const id = `seqcomp-${difficulty}-${hash(sequence.join(','))}`;

  return {
    id, type: 'sequence-completion', domain: 'pattern-recognition', difficulty,
    title: 'Sequence Completion',
    instructions: 'Find the next number in the sequence.',
    timeLimit: difficulty === 'easy' ? 60 : 90,
    data: { sequence, options, correctIndex, rule: rule.name },
    validateAnswer(answerIdx: number) {
      const correct = answerIdx === correctIndex;
      return { correct, score: correct ? 100 : 0, explanation: `The pattern is: ${rule.name}. The sequence is ${sequence.join(', ')}, so the next number is ${answer}.` };
    },
  };
}
