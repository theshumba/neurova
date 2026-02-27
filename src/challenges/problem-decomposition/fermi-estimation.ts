import { type Challenge, type Difficulty } from '../types';

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function shuffle<T>(arr: T[]): T[] { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hash(s: string): string { let h = 0; for (const c of s) { h = ((h << 5) - h + c.charCodeAt(0)) | 0; } return Math.abs(h).toString(36).slice(0, 6); }

interface FermiQ { question: string; hints: string[]; answer: number; unit: string; range: [number, number]; methodology: string; }

const QUESTIONS: FermiQ[] = [
  {
    question: 'How many lines of code are in the Linux kernel?',
    hints: ['The kernel has been developed for over 30 years.', 'Thousands of contributors work on it.', 'It supports many hardware architectures.'],
    answer: 28000000, unit: 'lines', range: [15000000, 40000000],
    methodology: 'Large project with 30+ years of development, thousands of drivers and architectures. Estimate: ~28 million lines.',
  },
  {
    question: 'How many Google searches happen per day?',
    hints: ['Google has billions of users worldwide.', 'Many people search multiple times per day.', 'Mobile has massively increased search volume.'],
    answer: 8500000000, unit: 'searches', range: [5000000000, 12000000000],
    methodology: '~4 billion internet users × ~2 searches/day avg = ~8.5 billion daily searches.',
  },
  {
    question: 'How many software developers are there worldwide?',
    hints: ['The US alone has about 4.4 million developers.', 'India and China have rapidly growing developer populations.', 'Consider both professional and hobbyist developers.'],
    answer: 28000000, unit: 'developers', range: [20000000, 35000000],
    methodology: 'US: ~4.5M, Europe: ~6M, India: ~5M, China: ~5M, Rest of world: ~7.5M ≈ 28M total.',
  },
  {
    question: 'How many npm packages exist?',
    hints: ['npm is the largest package registry in the world.', 'It has grown rapidly since 2010.', 'Many packages are small utilities.'],
    answer: 2500000, unit: 'packages', range: [1500000, 4000000],
    methodology: 'npm grows by ~500K packages/year, has been running since 2010. Approximately 2.5 million packages.',
  },
  {
    question: 'How many API requests does Stripe process per second?',
    hints: ['Stripe processes billions of dollars annually.', 'Each payment involves multiple API calls.', 'Stripe serves millions of businesses.'],
    answer: 15000, unit: 'requests/second', range: [5000, 50000],
    methodology: 'Millions of businesses, each making multiple API calls. ~500M requests/day ÷ 86400 ≈ ~5,000-15,000 rps.',
  },
  {
    question: 'How many pull requests are opened on GitHub per day?',
    hints: ['GitHub has over 100 million developers.', 'Many are on active teams with daily workflows.', 'Not all developers open PRs daily.'],
    answer: 500000, unit: 'pull requests', range: [200000, 1000000],
    methodology: '100M+ developers, ~5% active daily, ~10% of those open PRs = ~500K PRs/day.',
  },
  {
    question: 'How much data does the average web application\'s database grow per month?',
    hints: ['Consider user-generated content, logs, and metadata.', 'Think about a mid-sized SaaS with 10,000 users.', 'Each user action generates some data.'],
    answer: 5, unit: 'GB/month', range: [1, 20],
    methodology: '10K users × 10 actions/day × 1KB/action × 30 days = ~3GB + logs and metadata ≈ 5GB/month.',
  },
  {
    question: 'How many Docker containers are running globally right now?',
    hints: ['Kubernetes clusters run many containers per node.', 'Major cloud providers host millions of nodes.', 'Microservice architectures multiply container count.'],
    answer: 500000000, unit: 'containers', range: [100000000, 1000000000],
    methodology: 'Millions of K8s nodes × ~30 containers/node + standalone containers ≈ 500M containers.',
  },
];

export function generateFermiEstimation(difficulty: Difficulty): Challenge {
  const q = pick(QUESTIONS);
  const hintsShown = difficulty === 'easy' ? q.hints : difficulty === 'medium' ? q.hints.slice(0, 1) : [];

  // Generate options spanning orders of magnitude
  const magnitude = Math.floor(Math.log10(q.answer));
  const options = [
    { label: `~${formatNum(q.answer / 100)}`, value: q.answer / 100, correct: false },
    { label: `~${formatNum(q.answer / 10)}`, value: q.answer / 10, correct: false },
    { label: `~${formatNum(q.answer)}`, value: q.answer, correct: true },
    { label: `~${formatNum(q.answer * 10)}`, value: q.answer * 10, correct: false },
  ];

  const shuffled = shuffle(options);
  const id = `fermi-${difficulty}-${hash(q.question)}`;

  return {
    id, type: 'fermi-estimation', domain: 'problem-decomposition', difficulty,
    title: 'Fermi Estimation',
    instructions: difficulty === 'easy' ? 'Use the hints to estimate the answer. Pick the closest option.' : 'Estimate the answer by breaking it into smaller, estimable components.',
    timeLimit: difficulty === 'easy' ? 90 : 120,
    data: { question: q.question, hints: hintsShown, options: shuffled, unit: q.unit, methodology: q.methodology, acceptableRange: q.range },
    validateAnswer(answerIdx: number) {
      const chosen = shuffled[answerIdx];
      if (!chosen) return { correct: false, score: 0, explanation: q.methodology };
      const val = chosen.value;
      if (val >= q.range[0] && val <= q.range[1]) {
        return { correct: true, score: 100, explanation: q.methodology };
      }
      // Partial credit for being within one order of magnitude
      const ratio = val > q.answer ? val / q.answer : q.answer / val;
      if (ratio <= 10) {
        return { correct: false, score: 40, explanation: `Close! ${q.methodology}` };
      }
      return { correct: false, score: 0, explanation: q.methodology };
    },
  };
}

function formatNum(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return n.toFixed(0);
}
