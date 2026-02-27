import { type Challenge, type Domain, type Difficulty, type ChallengeGenerator } from './types';
import { generateNBack } from './working-memory/n-back';
import { generateSequenceRecall } from './working-memory/sequence-recall';
import { generateDigitSpan } from './working-memory/digit-span';
import { generateLogicPuzzle } from './critical-thinking/logic-puzzles';
import { generateSpotTheFlaw } from './critical-thinking/spot-the-flaw';
import { generateInferenceChain } from './critical-thinking/inference-chains';
import { generateMatrixReasoning } from './pattern-recognition/matrix-reasoning';
import { generateSequenceCompletion } from './pattern-recognition/sequence-completion';
import { generateOddOneOut } from './pattern-recognition/odd-one-out';
import { generateStepOrdering } from './problem-decomposition/step-ordering';
import { generateConstraintSatisfaction } from './problem-decomposition/constraint-satisfaction';
import { generateFermiEstimation } from './problem-decomposition/fermi-estimation';

interface RegistryEntry {
  domain: Domain;
  type: string;
  generator: ChallengeGenerator;
}

const registry: RegistryEntry[] = [
  { domain: 'working-memory', type: 'n-back', generator: generateNBack },
  { domain: 'working-memory', type: 'sequence-recall', generator: generateSequenceRecall },
  { domain: 'working-memory', type: 'digit-span', generator: generateDigitSpan },
  { domain: 'critical-thinking', type: 'logic-puzzle', generator: generateLogicPuzzle },
  { domain: 'critical-thinking', type: 'spot-the-flaw', generator: generateSpotTheFlaw },
  { domain: 'critical-thinking', type: 'inference-chain', generator: generateInferenceChain },
  { domain: 'pattern-recognition', type: 'matrix-reasoning', generator: generateMatrixReasoning },
  { domain: 'pattern-recognition', type: 'sequence-completion', generator: generateSequenceCompletion },
  { domain: 'pattern-recognition', type: 'odd-one-out', generator: generateOddOneOut },
  { domain: 'problem-decomposition', type: 'step-ordering', generator: generateStepOrdering },
  { domain: 'problem-decomposition', type: 'constraint-satisfaction', generator: generateConstraintSatisfaction },
  { domain: 'problem-decomposition', type: 'fermi-estimation', generator: generateFermiEstimation },
];

export function generateChallenge(domain: Domain, difficulty: Difficulty, excludeIds: string[] = []): Challenge {
  const domainEntries = registry.filter(r => r.domain === domain);
  let attempts = 0;
  let challenge: Challenge;
  do {
    const entry = domainEntries[Math.floor(Math.random() * domainEntries.length)];
    challenge = entry.generator(difficulty);
    attempts++;
  } while (excludeIds.includes(challenge.id) && attempts < 10);
  return challenge;
}

export function generateRandomChallenge(difficulty: Difficulty, excludeIds: string[] = []): Challenge {
  const domains: Domain[] = ['working-memory', 'critical-thinking', 'pattern-recognition', 'problem-decomposition'];
  const domain = domains[Math.floor(Math.random() * domains.length)];
  return generateChallenge(domain, difficulty, excludeIds);
}

export function getAllDomains(): Domain[] {
  return ['working-memory', 'critical-thinking', 'pattern-recognition', 'problem-decomposition'];
}

export { type Challenge, type ChallengeResult, type Domain, type Difficulty } from './types';
