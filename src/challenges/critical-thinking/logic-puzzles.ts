import { type Challenge, type Difficulty } from '../types';

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function shuffle<T>(arr: T[]): T[] { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hash(s: string): string { let h = 0; for (const c of s) { h = ((h << 5) - h + c.charCodeAt(0)) | 0; } return Math.abs(h).toString(36).slice(0, 6); }

const CATEGORIES = [
  ['doctors', 'scientists', 'engineers', 'teachers', 'artists'],
  ['cats', 'dogs', 'birds', 'fish', 'reptiles'],
  ['roses', 'tulips', 'daisies', 'orchids', 'lilies'],
  ['French', 'German', 'Italian', 'Spanish', 'Portuguese'],
  ['pianists', 'guitarists', 'violinists', 'drummers', 'singers'],
];

interface Template { premises: (a: string, b: string, c: string, d: string) => string[]; question: (a: string, b: string, c: string, d: string) => string; correct: (a: string, b: string, c: string, d: string) => string; wrong: (a: string, b: string, c: string, d: string) => string[]; explanation: (a: string, b: string, c: string, d: string) => string; }

const EASY_TEMPLATES: Template[] = [
  {
    premises: (a, b) => [`All ${a} are ${b}.`, `All ${b} are creative.`],
    question: (a) => `What can we conclude about ${a}?`,
    correct: (a) => `All ${a} are creative.`,
    wrong: (a, b) => [`No ${a} are creative.`, `Some ${a} are not creative.`],
    explanation: (a, b) => `Since all ${a} are ${b}, and all ${b} are creative, all ${a} must be creative (transitive property).`,
  },
  {
    premises: (a, b) => [`No ${a} are ${b}.`, `All ${b} are tall.`],
    question: (a, b) => `What can we conclude?`,
    correct: (a, b) => `No ${a} are ${b}.`,
    wrong: (a, b) => [`All ${a} are tall.`, `Some ${a} are ${b}.`],
    explanation: (a, b) => `We know no ${a} are ${b}. We cannot conclude anything about whether ${a} are tall.`,
  },
  {
    premises: (a, b, c) => [`All ${a} are ${b}.`, `${c} is a ${a.slice(0, -1)}.`],
    question: (_, __, c) => `What can we conclude about ${c}?`,
    correct: (_, b, c) => `${c} is a ${b.slice(0, -1)}.`,
    wrong: (a, b, c) => [`${c} is not a ${b.slice(0, -1)}.`, `We cannot conclude anything about ${c}.`],
    explanation: (a, b, c) => `Since ${c} is a ${a.slice(0, -1)}, and all ${a} are ${b}, ${c} must be a ${b.slice(0, -1)}.`,
  },
];

const MEDIUM_TEMPLATES: Template[] = [
  {
    premises: (a, b, c) => [`If someone is a ${a.slice(0, -1)}, then they study ${b}.`, `All who study ${b} understand ${c}.`, `Alex is a ${a.slice(0, -1)}.`],
    question: () => `What can we conclude about Alex?`,
    correct: (_, __, c) => `Alex understands ${c}.`,
    wrong: (a, b, c) => [`Alex does not understand ${c}.`, `Alex might study ${b}.`, `We cannot be sure about Alex.`],
    explanation: (a, b, c) => `Alex is a ${a.slice(0, -1)} → studies ${b} → understands ${c}. Both steps follow necessarily.`,
  },
  {
    premises: (a, b, c) => [`All ${a} can ${b}.`, `Some ${a} can also ${c}.`, `No ${a} can fly.`],
    question: (a, _, c) => `Which must be true?`,
    correct: (a, _, c) => `Some ${a} can ${c} but cannot fly.`,
    wrong: (a, b, c) => [`All ${a} can ${c}.`, `Some ${a} can fly.`, `No ${a} can ${b}.`],
    explanation: (a, _, c) => `Since some ${a} can ${c} and no ${a} can fly, those ${a} can ${c} but not fly.`,
  },
];

const HARD_TEMPLATES: Template[] = [
  {
    premises: (a, b, c, d) => [`All ${a} are ${b}.`, `No ${b} are ${c}.`, `Some ${d} are ${c}.`, `All ${d} are hardworking.`],
    question: (a, _, c) => `Which must be true?`,
    correct: (a, _, c) => `No ${a} are ${c}.`,
    wrong: (a, b, c, d) => [`Some ${a} are ${c}.`, `All ${d} are ${b}.`, `Some ${a} are not hardworking.`],
    explanation: (a, b, c) => `All ${a} are ${b}, and no ${b} are ${c}, so no ${a} can be ${c}.`,
  },
  {
    premises: (a, b, c) => [`If it rains, ${a} stay indoors.`, `If ${a} stay indoors, they read ${b}.`, `It is not raining.`],
    question: (a, b) => `What can we conclude?`,
    correct: () => `We cannot determine whether they read or not.`,
    wrong: (a, b) => [`${a} are not reading ${b}.`, `${a} are outdoors.`, `${a} are reading ${b}.`],
    explanation: () => `"If it rains" being false doesn't tell us anything — they might read for other reasons. Denying the antecedent is a fallacy.`,
  },
];

export function generateLogicPuzzle(difficulty: Difficulty): Challenge {
  const cats = pick(CATEGORIES);
  const [a, b, c, d] = shuffle(cats);
  const templates = difficulty === 'easy' ? EASY_TEMPLATES : difficulty === 'medium' ? MEDIUM_TEMPLATES : HARD_TEMPLATES;
  const t = pick(templates);

  const premises = t.premises(a, b, c, d);
  const question = t.question(a, b, c, d);
  const correctText = t.correct(a, b, c, d);
  const wrongTexts = t.wrong(a, b, c, d);
  const options = shuffle([
    { text: correctText, correct: true },
    ...wrongTexts.map(text => ({ text, correct: false })),
  ]);

  const id = `logic-${difficulty}-${hash(premises.join('|'))}`;

  return {
    id, type: 'logic-puzzle', domain: 'critical-thinking', difficulty,
    title: 'Logic Puzzle',
    instructions: 'Read the premises carefully and select the valid conclusion.',
    timeLimit: difficulty === 'easy' ? 60 : difficulty === 'medium' ? 90 : 120,
    data: { premises, question, options, explanation: t.explanation(a, b, c, d) },
    validateAnswer(answerIndex: number) {
      const chosen = options[answerIndex];
      const score = chosen?.correct ? 100 : 0;
      return { correct: chosen?.correct ?? false, score, explanation: t.explanation(a, b, c, d) };
    },
  };
}
