import { type Challenge, type Difficulty } from '../types';

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function shuffle<T>(arr: T[]): T[] { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hash(s: string): string { let h = 0; for (const c of s) { h = ((h << 5) - h + c.charCodeAt(0)) | 0; } return Math.abs(h).toString(36).slice(0, 6); }

const FILLED = ['◆', '●', '▲', '■', '★'];
const HOLLOW = ['◇', '○', '△', '□', '☆'];
const PAIRS: [string, string][] = FILLED.map((f, i) => [f, HOLLOW[i]]);

type Rule = (row: number, col: number, size: number) => string;

function makeRotationRule(): { rule: Rule; desc: string } {
  const set = pick(PAIRS);
  return {
    rule: (r, c) => (r + c) % 2 === 0 ? set[0] : set[1],
    desc: `Alternating ${set[0]}/${set[1]} in checkerboard pattern`,
  };
}

function makeRowProgressionRule(): { rule: Rule; desc: string } {
  const shapes = shuffle([...FILLED]).slice(0, 3);
  return {
    rule: (_, c) => shapes[c % shapes.length],
    desc: `Columns cycle through ${shapes.join(' ')}`,
  };
}

function makeColProgressionRule(): { rule: Rule; desc: string } {
  const shapes = shuffle([...FILLED]).slice(0, 3);
  return {
    rule: (r) => shapes[r % shapes.length],
    desc: `Rows cycle through ${shapes.join(' ')}`,
  };
}

function makeFillRule(): { rule: Rule; desc: string } {
  const pair = pick(PAIRS);
  return {
    rule: (r, c, size) => (r + c < size - 1) ? pair[0] : pair[1],
    desc: `Upper-left is ${pair[0]}, lower-right is ${pair[1]}`,
  };
}

function makeDiagonalRule(): { rule: Rule; desc: string } {
  const shapes = shuffle([...FILLED]).slice(0, 3);
  return {
    rule: (r, c) => {
      if (r === c) return shapes[0];
      if (r < c) return shapes[1];
      return shapes[2];
    },
    desc: `Diagonal: ${shapes[0]}, above: ${shapes[1]}, below: ${shapes[2]}`,
  };
}

const RULE_MAKERS = [makeRotationRule, makeRowProgressionRule, makeColProgressionRule, makeFillRule, makeDiagonalRule];

export function generateMatrixReasoning(difficulty: Difficulty): Challenge {
  const size = difficulty === 'easy' ? 2 : 3;
  const ruleCount = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 1 : 2;

  const ruleMakers = shuffle(RULE_MAKERS).slice(0, ruleCount);
  const rules = ruleMakers.map(m => m());

  // Primary rule determines the grid
  const primaryRule = rules[0];
  const grid: (string | null)[][] = [];
  for (let r = 0; r < size; r++) {
    const row: (string | null)[] = [];
    for (let c = 0; c < size; c++) {
      row.push(primaryRule.rule(r, c, size));
    }
    grid.push(row);
  }

  // The answer is the bottom-right cell
  const answer = grid[size - 1][size - 1]!;
  grid[size - 1][size - 1] = null;

  // Generate wrong options
  const allSymbols = [...new Set([...FILLED, ...HOLLOW])];
  const wrongOptions = shuffle(allSymbols.filter(s => s !== answer)).slice(0, 3);
  const options = shuffle([answer, ...wrongOptions]);
  const correctIndex = options.indexOf(answer);

  const id = `matrix-${difficulty}-${hash(grid.flat().join(''))}`;

  return {
    id, type: 'matrix-reasoning', domain: 'pattern-recognition', difficulty,
    title: 'Matrix Reasoning',
    instructions: `Find the symbol that completes the ${size}x${size} grid pattern.`,
    timeLimit: difficulty === 'easy' ? 60 : difficulty === 'medium' ? 90 : 120,
    data: { grid, options, correctIndex, rules: rules.map(r => r.desc) },
    validateAnswer(answerIdx: number) {
      const correct = answerIdx === correctIndex;
      return { correct, score: correct ? 100 : 0, explanation: `The pattern follows: ${rules.map(r => r.desc).join('; ')}. The missing piece is ${answer}.` };
    },
  };
}
