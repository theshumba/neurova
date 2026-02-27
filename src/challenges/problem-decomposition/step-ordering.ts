import { type Challenge, type Difficulty } from '../types';

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function shuffle<T>(arr: T[]): T[] { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hash(s: string): string { let h = 0; for (const c of s) { h = ((h << 5) - h + c.charCodeAt(0)) | 0; } return Math.abs(h).toString(36).slice(0, 6); }

interface Scenario { title: string; steps: string[]; explanation: string; }

const SCENARIOS: Scenario[] = [
  {
    title: 'Debugging a Production Issue',
    steps: ['Acknowledge the alert and assess severity', 'Check monitoring dashboards and error logs', 'Identify the affected service or component', 'Reproduce the issue in a staging environment', 'Implement and test the fix', 'Deploy the fix to production', 'Verify the fix and close the incident', 'Write a post-mortem document'],
    explanation: 'Production debugging follows: triage → investigate → isolate → reproduce → fix → deploy → verify → document.',
  },
  {
    title: 'Deploying to Production',
    steps: ['Merge feature branch to main', 'Run the full test suite in CI', 'Build the production artifact', 'Deploy to staging environment', 'Run smoke tests on staging', 'Deploy to production (canary)', 'Monitor metrics and error rates', 'Promote to full production rollout'],
    explanation: 'Safe deployment: merge → test → build → stage → verify → canary → monitor → rollout.',
  },
  {
    title: 'Code Review Process',
    steps: ['Author opens a pull request with description', 'CI checks run automatically', 'Reviewer reads the PR description and context', 'Reviewer examines the code changes', 'Reviewer leaves comments and suggestions', 'Author addresses feedback and pushes updates', 'Reviewer approves the PR', 'Author merges and deletes the branch'],
    explanation: 'Code review: PR created → CI → reviewer reads context → reviews code → comments → author fixes → approval → merge.',
  },
  {
    title: 'Setting Up a New Microservice',
    steps: ['Define the service API contract', 'Set up the project repository and boilerplate', 'Implement core business logic', 'Add database migrations and data layer', 'Write unit and integration tests', 'Configure CI/CD pipeline', 'Deploy to staging and test end-to-end', 'Document the API and update service registry'],
    explanation: 'New service: define API → scaffold → implement → data layer → test → CI/CD → deploy staging → document.',
  },
  {
    title: 'Database Migration',
    steps: ['Write the migration script', 'Test migration on a copy of production data', 'Back up the production database', 'Put the application in maintenance mode', 'Run the migration on production', 'Verify data integrity', 'Bring the application back online', 'Monitor for any issues'],
    explanation: 'DB migration: write script → test on copy → backup → maintenance mode → run → verify → restore service → monitor.',
  },
  {
    title: 'API Endpoint Creation',
    steps: ['Define the endpoint route and HTTP method', 'Create request validation schema', 'Implement the handler/controller logic', 'Add authentication and authorization checks', 'Write the database queries or service calls', 'Add error handling and response formatting', 'Write tests for the endpoint', 'Update API documentation'],
    explanation: 'API endpoint: route → validation → handler → auth → data access → error handling → tests → docs.',
  },
  {
    title: 'Security Vulnerability Response',
    steps: ['Receive and verify the vulnerability report', 'Assess the severity and potential impact', 'Notify the security team and stakeholders', 'Develop a patch or mitigation', 'Test the fix in an isolated environment', 'Deploy the fix with expedited review', 'Notify affected users if data was exposed', 'Update security policies to prevent recurrence'],
    explanation: 'Security response: report → assess → notify → patch → test → deploy → disclose → prevent.',
  },
  {
    title: 'Performance Optimization',
    steps: ['Identify the performance bottleneck with profiling', 'Set measurable performance targets', 'Analyze the root cause of the bottleneck', 'Research and design the optimization approach', 'Implement the optimization', 'Benchmark before and after results', 'Run regression tests to ensure correctness', 'Deploy and monitor production performance'],
    explanation: 'Optimization: profile → set targets → analyze → design → implement → benchmark → test → deploy.',
  },
];

export function generateStepOrdering(difficulty: Difficulty): Challenge {
  const numSteps = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 8;
  const scenario = pick(SCENARIOS);
  const correctSteps = scenario.steps.slice(0, numSteps);
  const steps = correctSteps.map((text, i) => ({ id: `step-${i}`, text }));
  const correctOrder = steps.map(s => s.id);
  const shuffledSteps = shuffle([...steps]);

  const id = `steporder-${difficulty}-${hash(scenario.title)}`;

  return {
    id, type: 'step-ordering', domain: 'problem-decomposition', difficulty,
    title: `Step Ordering: ${scenario.title}`,
    instructions: `Arrange these ${numSteps} steps in the correct order.`,
    timeLimit: difficulty === 'easy' ? 60 : difficulty === 'medium' ? 90 : 120,
    data: { scenario: scenario.title, steps: shuffledSteps, correctOrder, explanation: scenario.explanation },
    validateAnswer(answer: string[]) {
      let correct = 0;
      for (let i = 0; i < correctOrder.length; i++) {
        if (answer[i] === correctOrder[i]) correct++;
      }
      const score = Math.round((correct / correctOrder.length) * 100);
      return { correct: score === 100, score, explanation: scenario.explanation };
    },
  };
}
