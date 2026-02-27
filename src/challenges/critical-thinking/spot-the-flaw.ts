import { type Challenge, type Difficulty } from '../types';

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function shuffle<T>(arr: T[]): T[] { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hash(s: string): string { let h = 0; for (const c of s) { h = ((h << 5) - h + c.charCodeAt(0)) | 0; } return Math.abs(h).toString(36).slice(0, 6); }

interface Flaw { argument: string; fallacy: string; explanation: string; }

const FLAWS: Flaw[] = [
  { argument: "You can't trust Dr. Smith's research on climate change — he was caught speeding last year.", fallacy: 'Ad Hominem', explanation: "Attacking the person rather than addressing the argument. A speeding ticket is irrelevant to research quality." },
  { argument: "Either we ban all AI tools from schools, or students will never learn to think for themselves.", fallacy: 'False Dichotomy', explanation: "Presents only two extreme options, ignoring middle-ground approaches like balanced AI use with oversight." },
  { argument: "Our product is the best because it's the highest quality product on the market.", fallacy: 'Circular Reasoning', explanation: "The conclusion (best product) is the same as the premise (highest quality), just restated differently." },
  { argument: "Professor Williams, a renowned physicist, says this new diet is the healthiest option. So it must be true.", fallacy: 'Appeal to Authority', explanation: "A physics professor's expertise doesn't extend to nutrition. Authority in one domain doesn't transfer to another." },
  { argument: "My neighbour's kid learned to code using AI tools and can't solve basic problems independently. Clearly, all young developers who use AI are losing their skills.", fallacy: 'Hasty Generalization', explanation: "Drawing a broad conclusion from a single anecdote. One case doesn't represent all young developers." },
  { argument: "If we let employees work from home one day a week, soon they'll want two days, then three, and eventually no one will ever come to the office again.", fallacy: 'Slippery Slope', explanation: "Assumes one small step inevitably leads to an extreme outcome without evidence for each intermediate step." },
  { argument: "We shouldn't worry about AI replacing jobs. Look at how much AI has improved productivity in healthcare!", fallacy: 'Red Herring', explanation: "Healthcare productivity improvements don't address the separate question of job replacement across industries." },
  { argument: "Nobody has proven that excessive screen time is harmful to adults, so it must be perfectly safe.", fallacy: 'Appeal to Ignorance', explanation: "Absence of proof is not proof of absence. Not having proven harm doesn't prove safety." },
  { argument: "My opponent wants to reduce military spending. Clearly, they don't care about national security at all.", fallacy: 'Straw Man', explanation: "Misrepresents the position. Wanting to reduce spending doesn't mean not caring about security — it could mean spending more efficiently." },
  { argument: "I started wearing my lucky socks, and then our team won three games in a row. The socks are clearly the reason we're winning.", fallacy: 'Post Hoc (False Cause)', explanation: "Correlation doesn't imply causation. The wins coincided with the socks but weren't caused by them." },
];

const ALL_FALLACIES = ['Ad Hominem', 'False Dichotomy', 'Circular Reasoning', 'Appeal to Authority', 'Hasty Generalization', 'Slippery Slope', 'Red Herring', 'Appeal to Ignorance', 'Straw Man', 'Post Hoc (False Cause)'];

export function generateSpotTheFlaw(difficulty: Difficulty): Challenge {
  const flaw = pick(FLAWS);
  const numOptions = difficulty === 'easy' ? 3 : 4;

  const wrongFallacies = shuffle(ALL_FALLACIES.filter(f => f !== flaw.fallacy)).slice(0, numOptions - 1);
  const options = shuffle([
    { text: flaw.fallacy, correct: true },
    ...wrongFallacies.map(f => ({ text: f, correct: false })),
  ]);

  const id = `flaw-${difficulty}-${hash(flaw.argument)}`;

  return {
    id, type: 'spot-the-flaw', domain: 'critical-thinking', difficulty,
    title: 'Spot the Flaw',
    instructions: 'Read the argument below and identify the logical fallacy.',
    timeLimit: difficulty === 'easy' ? 60 : 90,
    data: { argument: flaw.argument, question: 'Which logical fallacy is present in this argument?', options, fallacyName: flaw.fallacy, explanation: flaw.explanation },
    validateAnswer(answerIndex: number) {
      const chosen = options[answerIndex];
      return { correct: chosen?.correct ?? false, score: chosen?.correct ? 100 : 0, explanation: flaw.explanation };
    },
  };
}
