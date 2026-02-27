import { type Challenge, type Difficulty } from '../types';

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function shuffle<T>(arr: T[]): T[] { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hash(s: string): string { let h = 0; for (const c of s) { h = ((h << 5) - h + c.charCodeAt(0)) | 0; } return Math.abs(h).toString(36).slice(0, 6); }

interface Scenario { facts: string[]; redHerring?: string; question: string; correct: string; wrong: string[]; steps: string[]; }

const SCENARIOS: Scenario[] = [
  {
    facts: ['The server crashed at 3 AM.', 'The last deployment was at 2:55 AM.', 'The deployment included a database migration.'],
    question: 'What is the most likely cause of the crash?',
    correct: 'The database migration in the 2:55 AM deployment caused the crash.',
    wrong: ['The server ran out of memory from normal traffic.', 'A scheduled maintenance task caused the crash.', 'The crash was caused by a hardware failure.'],
    steps: ['Crash at 3 AM → look for recent changes.', 'Deployment at 2:55 AM = 5 minutes before crash.', 'Deployment included DB migration = high-risk change.'],
  },
  {
    facts: ['All team leads attend the Monday standup.', 'Sarah is a team lead.', 'The Monday standup is cancelled this week.'],
    question: 'What can we conclude?',
    correct: 'Sarah does not need to attend the Monday standup this week.',
    wrong: ['Sarah will attend a different meeting instead.', 'Sarah is no longer a team lead.', 'The standup will happen on Tuesday instead.'],
    steps: ['Sarah is a team lead → normally attends Monday standup.', 'Standup is cancelled → no meeting to attend.'],
  },
  {
    facts: ['Every pull request requires two approvals.', 'Alice approved PR #42.', 'Bob approved PR #42.', 'PR #42 has no failing tests.'],
    redHerring: 'The repository has 500 stars on GitHub.',
    question: 'Can PR #42 be merged?',
    correct: 'Yes — it has two approvals and no failing tests.',
    wrong: ['No — it needs three approvals.', 'No — Alice and Bob cannot both approve the same PR.', 'We cannot determine this from the given facts.'],
    steps: ['Requires 2 approvals → Alice + Bob = 2 approvals ✓', 'No failing tests ✓', 'Both conditions met → can be merged.'],
  },
  {
    facts: ['The API returns 500 errors only during peak hours.', 'Peak hours are 9 AM to 11 AM.', 'The database connection pool is set to 10.', 'During peak hours, there are 200 concurrent users.'],
    question: 'What is the most likely root cause?',
    correct: 'The connection pool (10) is too small for peak concurrent users (200).',
    wrong: ['The API code has a bug that only triggers in the morning.', 'The database server is physically too far from the API server.', 'Users are sending malformed requests during peak hours.'],
    steps: ['500 errors only during peak hours → load-related issue.', '200 concurrent users but only 10 DB connections.', 'Connection pool exhaustion → requests fail → 500 errors.'],
  },
  {
    facts: ['Developers who pair program report fewer bugs.', 'Team Alpha started pair programming last month.', 'Team Alpha\'s bug count dropped by 40%.'],
    redHerring: 'Team Alpha also got new office chairs last month.',
    question: 'What conclusion is best supported?',
    correct: 'Pair programming likely contributed to Team Alpha\'s reduced bug count.',
    wrong: ['Pair programming eliminates all bugs.', 'New office chairs improved code quality.', 'Team Alpha was already the best team before pair programming.'],
    steps: ['General trend: pair programming → fewer bugs.', 'Team Alpha adopted pair programming.', 'Team Alpha saw 40% fewer bugs → consistent with the general trend.'],
  },
  {
    facts: ['The CI pipeline takes 45 minutes.', 'Tests run in parallel across 4 workers.', 'Adding 4 more workers would halve the test run time.', 'The build step takes 15 minutes and cannot be parallelized.'],
    question: 'What would the total pipeline time be with 8 workers?',
    correct: 'About 30 minutes — 15 min build + 15 min tests (halved from 30).',
    wrong: ['About 22 minutes — everything runs twice as fast.', 'About 45 minutes — the build bottleneck prevents improvement.', 'About 15 minutes — all steps are parallelized.'],
    steps: ['Current: 45 min total = 15 min build + 30 min tests.', 'Tests halved with 8 workers: 30 → 15 min.', 'Build unchanged at 15 min.', 'Total: 15 + 15 = 30 min.'],
  },
  {
    facts: ['Feature flags are enabled for 10% of users.', 'User complaints about the new checkout flow increased 300%.', 'Only users with the feature flag see the new checkout flow.'],
    question: 'What does this suggest?',
    correct: 'The new checkout flow (behind the feature flag) is causing user complaints.',
    wrong: ['All users are experiencing checkout issues.', 'The feature flag system is broken.', '10% of users generate 300% more complaints naturally.'],
    steps: ['Complaints up 300% → something changed.', 'New checkout flow is the change → only shown to flagged users.', 'Flagged users see new flow → they are complaining about it.'],
  },
  {
    facts: ['Memory usage grows by 50MB per hour.', 'The application restarts every 24 hours.', 'The server has 16GB of RAM.', 'Base memory usage is 2GB.'],
    redHerring: 'The application is written in Java.',
    question: 'Is there a memory leak risk?',
    correct: 'Yes, but the 24-hour restart prevents it from crashing (2GB + 50MB × 24 = 3.2GB < 16GB).',
    wrong: ['No, Java manages memory automatically so leaks are impossible.', 'Yes, the server will crash within 12 hours.', 'No, 50MB per hour is normal for any application.'],
    steps: ['50MB/hour × 24 hours = 1.2GB growth per cycle.', '2GB base + 1.2GB growth = 3.2GB peak before restart.', '3.2GB < 16GB → won\'t crash, but growing memory indicates a leak.'],
  },
];

export function generateInferenceChain(difficulty: Difficulty): Challenge {
  const scenario = pick(SCENARIOS);
  const facts = [...scenario.facts];
  if (difficulty === 'hard' && scenario.redHerring) facts.push(scenario.redHerring);

  const numOptions = difficulty === 'easy' ? 3 : 4;
  const wrongSlice = shuffle(scenario.wrong).slice(0, numOptions - 1);
  const options = shuffle([
    { text: scenario.correct, correct: true },
    ...wrongSlice.map(t => ({ text: t, correct: false })),
  ]);

  const id = `inference-${difficulty}-${hash(scenario.question)}`;

  return {
    id, type: 'inference-chain', domain: 'critical-thinking', difficulty,
    title: 'Inference Chain',
    instructions: 'Read the facts and determine the valid conclusion.',
    timeLimit: difficulty === 'easy' ? 60 : difficulty === 'medium' ? 90 : 120,
    data: { facts: shuffle(facts), question: scenario.question, options, steps: scenario.steps, explanation: scenario.steps.join(' → ') },
    validateAnswer(answerIndex: number) {
      const chosen = options[answerIndex];
      return { correct: chosen?.correct ?? false, score: chosen?.correct ? 100 : 0, explanation: scenario.steps.join(' → ') };
    },
  };
}
