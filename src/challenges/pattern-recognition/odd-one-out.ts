import { type Challenge, type Difficulty } from '../types';

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function shuffle<T>(arr: T[]): T[] { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hash(s: string): string { let h = 0; for (const c of s) { h = ((h << 5) - h + c.charCodeAt(0)) | 0; } return Math.abs(h).toString(36).slice(0, 6); }

interface OddSet { category: string; items: string[]; odd: string; reason: string; difficulty: 'easy' | 'medium' | 'hard'; }

const SETS: OddSet[] = [
  { category: 'Programming Languages', items: ['Python', 'Java', 'Rust', 'HTML'], odd: 'HTML', reason: 'HTML is a markup language, not a programming language.', difficulty: 'easy' },
  { category: 'Version Control', items: ['Git', 'SVN', 'Mercurial', 'Docker'], odd: 'Docker', reason: 'Docker is a containerization tool, not a version control system.', difficulty: 'easy' },
  { category: 'Databases', items: ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Nginx'], odd: 'Nginx', reason: 'Nginx is a web server, not a database.', difficulty: 'easy' },
  { category: 'HTTP Methods', items: ['GET', 'POST', 'DELETE', 'TCP'], odd: 'TCP', reason: 'TCP is a transport protocol, not an HTTP method.', difficulty: 'easy' },
  { category: 'Compiled Languages', items: ['C', 'C++', 'Rust', 'Go', 'Python'], odd: 'Python', reason: 'Python is interpreted, while the others are compiled languages.', difficulty: 'medium' },
  { category: 'Functional Languages', items: ['Haskell', 'Erlang', 'Clojure', 'Elixir', 'Java'], odd: 'Java', reason: 'Java is primarily object-oriented, while the others are functional-first languages.', difficulty: 'medium' },
  { category: 'NoSQL Databases', items: ['MongoDB', 'Cassandra', 'CouchDB', 'DynamoDB', 'PostgreSQL'], odd: 'PostgreSQL', reason: 'PostgreSQL is a relational (SQL) database, not a NoSQL database.', difficulty: 'medium' },
  { category: 'AWS Services', items: ['Lambda', 'S3', 'EC2', 'Kubernetes'], odd: 'Kubernetes', reason: 'Kubernetes is an open-source container orchestrator, not an AWS-specific service.', difficulty: 'medium' },
  { category: 'Statically Typed', items: ['TypeScript', 'Rust', 'Go', 'Kotlin', 'Swift'], odd: 'Swift', reason: 'All are statically typed, but Swift is the only one primarily designed for Apple ecosystem development. (Trick: the distinction is platform-specific vs cross-platform.)', difficulty: 'hard' },
  { category: 'Data Structures', items: ['Array', 'Stack', 'Queue', 'Hash Map', 'Binary Search'], odd: 'Binary Search', reason: 'Binary Search is an algorithm, not a data structure. Binary Search Tree would be a data structure.', difficulty: 'hard' },
  { category: 'Design Patterns', items: ['Singleton', 'Observer', 'Factory', 'MVC', 'Strategy'], odd: 'MVC', reason: 'MVC is an architectural pattern, while the others are design patterns — a subtle but real distinction.', difficulty: 'hard' },
  { category: 'O(1) Operations', items: ['Array index access', 'Hash map lookup', 'Stack push', 'Binary search', 'Queue dequeue'], odd: 'Binary search', reason: 'Binary search is O(log n), while the others are O(1) amortized operations.', difficulty: 'hard' },
];

export function generateOddOneOut(difficulty: Difficulty): Challenge {
  const candidates = SETS.filter(s => s.difficulty === difficulty);
  const set = pick(candidates);
  const numItems = difficulty === 'easy' ? 4 : 5;

  const items = shuffle([...set.items]).slice(0, numItems);
  if (!items.includes(set.odd)) {
    items[Math.floor(Math.random() * items.length)] = set.odd;
  }
  const shuffled = shuffle(items);
  const correctIndex = shuffled.indexOf(set.odd);

  const id = `oddone-${difficulty}-${hash(shuffled.join(','))}`;

  return {
    id, type: 'odd-one-out', domain: 'pattern-recognition', difficulty,
    title: 'Odd One Out',
    instructions: 'Which item does not belong with the others?',
    timeLimit: difficulty === 'easy' ? 45 : 60,
    data: { items: shuffled, correctIndex, category: set.category, reason: set.reason },
    validateAnswer(answerIdx: number) {
      const correct = answerIdx === correctIndex;
      return { correct, score: correct ? 100 : 0, explanation: set.reason };
    },
  };
}
