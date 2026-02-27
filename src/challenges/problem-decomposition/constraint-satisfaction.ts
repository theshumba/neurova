import { type Challenge, type Difficulty } from '../types';

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function shuffle<T>(arr: T[]): T[] { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hash(s: string): string { let h = 0; for (const c of s) { h = ((h << 5) - h + c.charCodeAt(0)) | 0; } return Math.abs(h).toString(36).slice(0, 6); }

interface CSP { scenario: string; constraints: string[]; options: { text: string; correct: boolean; violates?: string }[]; explanation: string; }

const PROBLEMS: CSP[] = [
  {
    scenario: 'You need to schedule a team meeting. Which time slot works?',
    constraints: ['Alice is available only in the morning (9-12).', 'Bob cannot attend before 10 AM.', 'The meeting room is booked from 11-12.'],
    options: [
      { text: '10:00 - 11:00 AM', correct: true },
      { text: '9:00 - 10:00 AM', correct: false, violates: 'Bob cannot attend before 10 AM' },
      { text: '11:00 - 12:00 PM', correct: false, violates: 'Meeting room is booked 11-12' },
      { text: '1:00 - 2:00 PM', correct: false, violates: 'Alice is only available in the morning' },
    ],
    explanation: '10-11 AM satisfies all: Alice is available (morning), Bob can attend (after 10), room is free (before 11).',
  },
  {
    scenario: 'Assign three developers to three tasks. Which assignment works?',
    constraints: ['Alice cannot work on the frontend (she only does backend).', 'Bob must work on the API, not the database.', 'Carol has no database experience.'],
    options: [
      { text: 'Alice: Database, Bob: API, Carol: Frontend', correct: true },
      { text: 'Alice: Frontend, Bob: API, Carol: Database', correct: false, violates: 'Alice cannot work on frontend' },
      { text: 'Alice: API, Bob: Database, Carol: Frontend', correct: false, violates: 'Bob must work on the API' },
      { text: 'Alice: Backend, Bob: Frontend, Carol: Database', correct: false, violates: 'Bob must work on the API; Carol has no DB experience' },
    ],
    explanation: 'Alice → Database (not frontend ✓), Bob → API (required ✓), Carol → Frontend (not database ✓).',
  },
  {
    scenario: 'Choose a tech stack for a new project. Which combination satisfies all requirements?',
    constraints: ['Must use a statically-typed language.', 'Must have a mature ORM for PostgreSQL.', 'Must support serverless deployment.', 'Team has no experience with JVM languages.'],
    options: [
      { text: 'TypeScript + Prisma + AWS Lambda', correct: true },
      { text: 'Java + Hibernate + AWS Lambda', correct: false, violates: 'Team has no JVM experience' },
      { text: 'Python + SQLAlchemy + AWS Lambda', correct: false, violates: 'Python is dynamically typed' },
      { text: 'TypeScript + Prisma + Bare Metal Server', correct: false, violates: 'Must support serverless deployment' },
    ],
    explanation: 'TypeScript (static types ✓) + Prisma (PostgreSQL ORM ✓) + Lambda (serverless ✓), no JVM ✓.',
  },
  {
    scenario: 'Select a deployment strategy for a critical financial application.',
    constraints: ['Zero downtime is required.', 'Must be able to roll back within 30 seconds.', 'Cannot run two different versions simultaneously.', 'Must test with real traffic before full rollout.'],
    options: [
      { text: 'Blue-green deployment with instant DNS switch', correct: true },
      { text: 'Rolling update across server fleet', correct: false, violates: 'Runs two versions simultaneously during rollout' },
      { text: 'Stop old version, deploy new version', correct: false, violates: 'Zero downtime required' },
      { text: 'Canary deployment to 5% of traffic', correct: false, violates: 'Runs two versions simultaneously' },
    ],
    explanation: 'Blue-green: zero downtime ✓, instant rollback via DNS ✓, only one version serves traffic ✓, test on blue before switch ✓.',
  },
  {
    scenario: 'Pick the right database for a new feature.',
    constraints: ['Must handle millions of time-series data points.', 'Needs sub-millisecond read latency.', 'Data is append-only (no updates).', 'Must support SQL queries.', 'Budget is limited (no enterprise licenses).'],
    options: [
      { text: 'TimescaleDB (PostgreSQL extension)', correct: true },
      { text: 'MongoDB with time-series collections', correct: false, violates: 'Must support SQL queries' },
      { text: 'MySQL with partitioned tables', correct: false, violates: 'Not optimized for time-series at scale' },
      { text: 'InfluxDB', correct: false, violates: 'Uses InfluxQL, not standard SQL' },
    ],
    explanation: 'TimescaleDB: time-series optimized ✓, fast reads ✓, append-only fits ✓, full SQL (PostgreSQL) ✓, open-source ✓.',
  },
  {
    scenario: 'Choose an authentication method for a public API.',
    constraints: ['Must work with mobile and web clients.', 'Tokens must expire automatically.', 'Must support role-based access control.', 'Cannot require server-side session storage.'],
    options: [
      { text: 'JWT with role claims and expiry', correct: true },
      { text: 'Server-side sessions with cookies', correct: false, violates: 'Requires server-side session storage' },
      { text: 'API keys with no expiry', correct: false, violates: 'Tokens must expire automatically' },
      { text: 'Basic auth over HTTPS', correct: false, violates: 'No built-in role-based access or expiry' },
    ],
    explanation: 'JWT: works everywhere ✓, has exp claim ✓, can embed roles ✓, stateless (no server sessions) ✓.',
  },
];

export function generateConstraintSatisfaction(difficulty: Difficulty): Challenge {
  const numConstraints = difficulty === 'easy' ? 3 : difficulty === 'medium' ? 4 : 5;
  const problem = pick(PROBLEMS);
  const constraints = problem.constraints.slice(0, numConstraints);
  const options = shuffle([...problem.options].slice(0, difficulty === 'easy' ? 3 : 4));

  const id = `constraint-${difficulty}-${hash(problem.scenario)}`;

  return {
    id, type: 'constraint-satisfaction', domain: 'problem-decomposition', difficulty,
    title: 'Constraint Satisfaction',
    instructions: 'Find the option that satisfies ALL constraints.',
    timeLimit: difficulty === 'easy' ? 60 : difficulty === 'medium' ? 90 : 120,
    data: { scenario: problem.scenario, constraints, options, explanation: problem.explanation },
    validateAnswer(answerIdx: number) {
      const chosen = options[answerIdx];
      return { correct: chosen?.correct ?? false, score: chosen?.correct ? 100 : 0, explanation: problem.explanation };
    },
  };
}
