import React, { useState, useEffect, useCallback, useRef } from 'react';
import { generateChallenge, generateRandomChallenge, type Challenge, type Domain, type Difficulty } from '@/challenges';
import { recordChallengeAttempt, getRecentChallengeIds, getCurrentDifficulty, updateStreak } from '@/storage/operations';
import { getDomainLabel, getDomainIcon, getDifficultyLabel, getDifficultyColor, getScoreColor } from '@/utils/format';

type Phase = 'select' | 'playing' | 'result' | 'session-summary';

interface SessionResult {
  domain: string;
  correct: boolean;
  score: number;
  timeTaken: number;
}

export function ArenaPage() {
  const [phase, setPhase] = useState<Phase>('select');
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [answer, setAnswer] = useState<any>(null);
  const [result, setResult] = useState<{ correct: boolean; score: number; explanation: string } | null>(null);
  const [sessionResults, setSessionResults] = useState<SessionResult[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef(0);

  const startChallenge = useCallback(async (domain?: Domain) => {
    const excludeIds = await getRecentChallengeIds(48);
    const diff = domain ? await getCurrentDifficulty(domain) : 'easy';
    const ch = domain
      ? generateChallenge(domain, diff as Difficulty, excludeIds)
      : generateRandomChallenge(diff as Difficulty, excludeIds);
    setChallenge(ch);
    setTimeLeft(ch.timeLimit);
    setAnswer(null);
    setResult(null);
    setPhase('playing');
    startTimeRef.current = Date.now();
  }, []);

  // Timer
  useEffect(() => {
    if (phase !== 'playing' || !challenge) return;
    timerRef.current = window.setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          handleSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [phase, challenge]);

  const handleSubmit = async (timedOut = false) => {
    if (!challenge) return;
    if (timerRef.current) clearInterval(timerRef.current);

    const timeTaken = Math.round((Date.now() - startTimeRef.current) / 1000);
    const res = timedOut
      ? { correct: false, score: 0, explanation: 'Time ran out!' }
      : challenge.validateAnswer(answer);

    setResult(res);
    setPhase('result');

    await recordChallengeAttempt({
      timestamp: Date.now(),
      challengeType: challenge.type,
      challengeId: challenge.id,
      domain: challenge.domain,
      difficulty: challenge.difficulty,
      score: res.score,
      timeTakenSeconds: timeTaken,
      skipped: false,
      correct: res.correct,
    });

    await updateStreak();

    setSessionResults(prev => [...prev, {
      domain: challenge.domain,
      correct: res.correct,
      score: res.score,
      timeTaken,
    }]);
  };

  const timerPercent = challenge ? (timeLeft / challenge.timeLimit) * 100 : 100;
  const timerColor = timerPercent > 50 ? '#7D8E63' : timerPercent > 20 ? '#C4956A' : '#B87070';

  // ============ SELECT PHASE ============
  if (phase === 'select') {
    const domains: Domain[] = ['working-memory', 'critical-thinking', 'pattern-recognition', 'problem-decomposition'];
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-display font-bold text-[#E8E2D6]">Challenge Arena</h1>
          <p className="text-sm text-[#E8E2D6]/50 mt-1">Choose a cognitive domain or go random</p>
        </div>

        <button
          onClick={() => startChallenge()}
          className="w-full py-4 rounded-xl bg-gradient-to-r from-[#C4956A] to-[#7D8E63] text-[#0B0B09] font-display font-bold text-lg hover:brightness-110 transition"
        >
          🎲 Random Challenge
        </button>

        <div className="grid grid-cols-2 gap-4">
          {domains.map(domain => (
            <button
              key={domain}
              onClick={() => startChallenge(domain)}
              className="bg-[#1A1710] border border-[#2A2620] rounded-xl p-6 text-left hover:border-[#C4956A]/40 transition group"
            >
              <div className="text-3xl mb-3">{getDomainIcon(domain)}</div>
              <h3 className="font-display font-bold text-[#E8E2D6] group-hover:text-[#C4956A] transition">
                {getDomainLabel(domain)}
              </h3>
              <p className="text-xs text-[#E8E2D6]/40 mt-1">
                {domain === 'working-memory' && 'N-Back, Sequence Recall, Digit Span'}
                {domain === 'critical-thinking' && 'Logic Puzzles, Spot the Flaw, Inference'}
                {domain === 'pattern-recognition' && 'Matrix, Sequences, Odd One Out'}
                {domain === 'problem-decomposition' && 'Step Ordering, Constraints, Estimation'}
              </p>
            </button>
          ))}
        </div>

        {sessionResults.length > 0 && (
          <div className="bg-[#1A1710] rounded-xl p-4 border border-[#2A2620]">
            <p className="text-xs uppercase tracking-widest text-[#E8E2D6]/40 mb-3">This Session</p>
            <div className="flex gap-2">
              {sessionResults.map((r, i) => (
                <div key={i} className="w-8 h-8 rounded-lg flex items-center justify-center text-sm"
                  style={{ background: r.correct ? '#7D8E63' : '#B87070' }}>
                  {r.correct ? '✓' : '✗'}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============ PLAYING PHASE ============
  if (phase === 'playing' && challenge) {
    return (
      <div className="space-y-6">
        {/* Timer bar */}
        <div className="h-2 bg-[#1A1710] rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-1000"
            style={{ width: `${timerPercent}%`, background: timerColor }}
          />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-lg">{getDomainIcon(challenge.domain)}</span>
            <span className="text-sm font-medium text-[#E8E2D6]/70">{getDomainLabel(challenge.domain)}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs px-2 py-1 rounded-md" style={{ background: getDifficultyColor(challenge.difficulty) + '20', color: getDifficultyColor(challenge.difficulty) }}>
              {getDifficultyLabel(challenge.difficulty)}
            </span>
            <span className="text-lg font-mono" style={{ color: timerColor }}>{timeLeft}s</span>
          </div>
        </div>

        {/* Challenge Content */}
        <div className="bg-[#1A1710] rounded-2xl p-8 border border-[#2A2620]">
          <h2 className="text-xl font-display font-bold text-[#E8E2D6] mb-2">{challenge.title}</h2>
          <p className="text-sm text-[#E8E2D6]/60 mb-6">{challenge.instructions}</p>

          <ChallengeRenderer challenge={challenge} answer={answer} setAnswer={setAnswer} />
        </div>

        {/* Submit */}
        <button
          onClick={() => handleSubmit()}
          disabled={answer === null || answer === undefined}
          className="w-full py-3 rounded-xl bg-[#C4956A] text-[#0B0B09] font-bold text-base hover:brightness-110 transition disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Submit Answer
        </button>
      </div>
    );
  }

  // ============ RESULT PHASE ============
  if (phase === 'result' && result && challenge) {
    return (
      <div className="space-y-6">
        <div className="bg-[#1A1710] rounded-2xl p-8 border border-[#2A2620] text-center">
          <div className="text-6xl mb-4">{result.correct ? '✓' : '✗'}</div>
          <h2 className="text-2xl font-display font-bold mb-2" style={{ color: result.correct ? '#7D8E63' : '#B87070' }}>
            {result.correct ? 'Correct!' : 'Not Quite'}
          </h2>
          <div className="text-4xl font-display font-bold my-4" style={{ color: getScoreColor(result.score) }}>
            +{result.score}
          </div>
          <p className="text-sm text-[#E8E2D6]/60 max-w-md mx-auto">{result.explanation}</p>
        </div>

        <div className="flex gap-4">
          <button
            onClick={() => startChallenge(challenge.domain)}
            className="flex-1 py-3 rounded-xl bg-[#C4956A] text-[#0B0B09] font-bold hover:brightness-110 transition"
          >
            Next Challenge
          </button>
          <button
            onClick={() => setPhase('select')}
            className="flex-1 py-3 rounded-xl border border-[#2A2620] text-[#E8E2D6] hover:bg-[#1A1710] transition"
          >
            Back to Arena
          </button>
        </div>
      </div>
    );
  }

  return null;
}

// ============ CHALLENGE RENDERER ============
function ChallengeRenderer({ challenge, answer, setAnswer }: { challenge: Challenge; answer: any; setAnswer: (a: any) => void }) {
  const { type, data } = challenge;

  // Multiple choice (logic, spot-the-flaw, inference, constraint, fermi, odd-one-out)
  if (data.options && Array.isArray(data.options)) {
    // Check if it has premises/facts/scenario
    return (
      <div className="space-y-4">
        {/* Context */}
        {data.premises && (
          <div className="space-y-2 mb-4">
            {data.premises.map((p: string, i: number) => (
              <div key={i} className="bg-[#0B0B09] rounded-lg p-3 text-sm text-[#E8E2D6]/80">{p}</div>
            ))}
          </div>
        )}
        {data.facts && (
          <div className="space-y-2 mb-4">
            {data.facts.map((f: string, i: number) => (
              <div key={i} className="bg-[#0B0B09] rounded-lg p-3 text-sm text-[#E8E2D6]/80">• {f}</div>
            ))}
          </div>
        )}
        {data.argument && (
          <div className="bg-[#0B0B09] rounded-lg p-4 text-sm text-[#E8E2D6]/80 italic mb-4">"{data.argument}"</div>
        )}
        {data.scenario && (
          <div className="bg-[#0B0B09] rounded-lg p-3 text-sm text-[#E8E2D6]/80 mb-4">{data.scenario}</div>
        )}
        {data.constraints && (
          <div className="space-y-1 mb-4">
            {data.constraints.map((c: string, i: number) => (
              <div key={i} className="text-xs text-[#C4956A]">• {c}</div>
            ))}
          </div>
        )}
        {data.question && <p className="font-medium text-[#E8E2D6] mb-3">{data.question}</p>}
        {data.hints && data.hints.length > 0 && (
          <div className="space-y-1 mb-3">
            {data.hints.map((h: string, i: number) => (
              <div key={i} className="text-xs text-[#7D8E63]">💡 {h}</div>
            ))}
          </div>
        )}

        {/* Grid for matrix reasoning */}
        {data.grid && (
          <div className="flex justify-center mb-4">
            <div className="inline-grid gap-2" style={{ gridTemplateColumns: `repeat(${data.grid[0].length}, 1fr)` }}>
              {data.grid.flat().map((cell: string | null, i: number) => (
                <div key={i} className="w-16 h-16 rounded-lg bg-[#0B0B09] flex items-center justify-center text-2xl border border-[#2A2620]">
                  {cell ?? <span className="text-[#C4956A]">?</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sequence for number completion */}
        {data.sequence && type === 'sequence-completion' && (
          <div className="flex gap-2 justify-center mb-4">
            {data.sequence.map((n: number, i: number) => (
              <div key={i} className="w-12 h-12 rounded-lg bg-[#0B0B09] flex items-center justify-center text-lg font-mono border border-[#2A2620]">{n}</div>
            ))}
            <div className="w-12 h-12 rounded-lg bg-[#0B0B09] flex items-center justify-center text-lg text-[#C4956A] border border-[#C4956A]/30">?</div>
          </div>
        )}

        {/* Items for odd-one-out */}
        {data.items && type === 'odd-one-out' && (
          <div className="flex flex-wrap gap-2 justify-center mb-4">
            {data.items.map((item: string, i: number) => (
              <button
                key={i}
                onClick={() => setAnswer(i)}
                className={`px-4 py-3 rounded-lg border text-sm font-medium transition ${
                  answer === i
                    ? 'border-[#C4956A] bg-[#C4956A]/10 text-[#C4956A]'
                    : 'border-[#2A2620] text-[#E8E2D6]/70 hover:border-[#E8E2D6]/30'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        )}

        {/* Options */}
        {type !== 'odd-one-out' && (
          <div className="space-y-2">
            {data.options.map((opt: any, i: number) => (
              <button
                key={i}
                onClick={() => setAnswer(i)}
                className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition ${
                  answer === i
                    ? 'border-[#C4956A] bg-[#C4956A]/10 text-[#C4956A]'
                    : 'border-[#2A2620] text-[#E8E2D6]/70 hover:border-[#E8E2D6]/30'
                }`}
              >
                {typeof opt === 'string' ? opt : opt.text ?? opt.label ?? JSON.stringify(opt)}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // N-Back
  if (type === 'n-back') {
    return <NBackRenderer data={data} answer={answer} setAnswer={setAnswer} />;
  }

  // Sequence Recall
  if (type === 'sequence-recall') {
    return <SequenceRecallRenderer data={data} answer={answer} setAnswer={setAnswer} />;
  }

  // Digit Span
  if (type === 'digit-span') {
    return <DigitSpanRenderer data={data} answer={answer} setAnswer={setAnswer} />;
  }

  // Step Ordering
  if (type === 'step-ordering') {
    return <StepOrderingRenderer data={data} answer={answer} setAnswer={setAnswer} />;
  }

  return <p className="text-[#E8E2D6]/50">Challenge type not supported yet.</p>;
}

// ============ SPECIALIZED RENDERERS ============

function NBackRenderer({ data, answer, setAnswer }: { data: any; answer: any; setAnswer: (a: any) => void }) {
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [showing, setShowing] = useState(true);
  const [selected, setSelected] = useState<number[]>(answer ?? []);

  useEffect(() => {
    if (currentIndex >= data.sequence.length) return;
    const timer = setTimeout(() => {
      if (currentIndex < data.sequence.length - 1) {
        setCurrentIndex(prev => prev + 1);
      } else {
        setShowing(false);
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [currentIndex]);

  useEffect(() => { setCurrentIndex(0); }, []);
  useEffect(() => { setAnswer(selected); }, [selected]);

  const toggleTarget = (idx: number) => {
    setSelected(prev => prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]);
  };

  if (currentIndex === -1) return <p className="text-center text-[#E8E2D6]/50">Starting...</p>;

  if (showing && currentIndex < data.sequence.length) {
    return (
      <div className="text-center">
        <p className="text-xs text-[#E8E2D6]/40 mb-2">Item {currentIndex + 1} of {data.sequence.length}</p>
        <div className="text-6xl font-display font-bold text-[#C4956A]">{data.sequence[currentIndex]}</div>
        <p className="text-xs text-[#E8E2D6]/40 mt-4">Watch for {data.n}-back matches</p>
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm text-[#E8E2D6]/60 mb-3">Select positions where the letter matched {data.n} step{data.n > 1 ? 's' : ''} back:</p>
      <div className="flex flex-wrap gap-2 justify-center">
        {data.sequence.map((letter: string, i: number) => (
          <button
            key={i}
            onClick={() => toggleTarget(i)}
            disabled={i < data.n}
            className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm font-mono transition ${
              i < data.n
                ? 'bg-[#0B0B09] text-[#E8E2D6]/20 cursor-not-allowed'
                : selected.includes(i)
                  ? 'bg-[#C4956A] text-[#0B0B09] font-bold'
                  : 'bg-[#0B0B09] text-[#E8E2D6]/70 hover:bg-[#2A2620] border border-[#2A2620]'
            }`}
          >
            {letter}
          </button>
        ))}
      </div>
    </div>
  );
}

function SequenceRecallRenderer({ data, answer, setAnswer }: { data: any; answer: any; setAnswer: (a: any) => void }) {
  const [phase, setPhase] = useState<'showing' | 'recalling'>('showing');
  const [showIndex, setShowIndex] = useState(0);
  const [selected, setSelected] = useState<string[]>(answer ?? []);

  useEffect(() => {
    if (phase !== 'showing') return;
    if (showIndex >= data.sequence.length) {
      setPhase('recalling');
      return;
    }
    const timer = setTimeout(() => setShowIndex(prev => prev + 1), data.displayTimeMs);
    return () => clearTimeout(timer);
  }, [showIndex, phase]);

  useEffect(() => { setAnswer(selected); }, [selected]);

  if (phase === 'showing') {
    return (
      <div className="text-center">
        <p className="text-xs text-[#E8E2D6]/40 mb-2">Remember this sequence</p>
        <div className="text-4xl font-display font-bold text-[#C4956A]">
          {showIndex < data.sequence.length ? data.sequence[showIndex] : '...'}
        </div>
        <p className="text-xs text-[#E8E2D6]/40 mt-4">{showIndex + 1} of {data.sequence.length}</p>
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm text-[#E8E2D6]/60 mb-3">Reproduce the sequence ({selected.length}/{data.sequence.length}):</p>
      <div className="flex gap-2 mb-4 min-h-[40px]">
        {selected.map((item, i) => (
          <div key={i} className="px-3 py-2 rounded-lg bg-[#C4956A]/10 border border-[#C4956A] text-sm text-[#C4956A]">{item}</div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {data.pool.map((item: string, i: number) => (
          <button
            key={i}
            onClick={() => setSelected(prev => [...prev, item])}
            className="px-3 py-2 rounded-lg bg-[#0B0B09] border border-[#2A2620] text-sm text-[#E8E2D6]/70 hover:border-[#C4956A]/40 transition"
          >
            {item}
          </button>
        ))}
      </div>
      {selected.length > 0 && (
        <button onClick={() => setSelected(prev => prev.slice(0, -1))} className="mt-2 text-xs text-[#B87070] hover:underline">Undo last</button>
      )}
    </div>
  );
}

function DigitSpanRenderer({ data, answer, setAnswer }: { data: any; answer: any; setAnswer: (a: any) => void }) {
  const [phase, setPhase] = useState<'showing' | 'recalling'>('showing');
  const [showIndex, setShowIndex] = useState(0);
  const [entered, setEntered] = useState<number[]>(answer ?? []);

  useEffect(() => {
    if (phase !== 'showing') return;
    if (showIndex >= data.digits.length) {
      setPhase('recalling');
      return;
    }
    const timer = setTimeout(() => setShowIndex(prev => prev + 1), 1200);
    return () => clearTimeout(timer);
  }, [showIndex, phase]);

  useEffect(() => { setAnswer(entered); }, [entered]);

  if (phase === 'showing') {
    return (
      <div className="text-center">
        <p className="text-xs text-[#E8E2D6]/40 mb-2">Remember these digits ({data.direction})</p>
        <div className="text-6xl font-display font-bold text-[#C4956A]">
          {showIndex < data.digits.length ? data.digits[showIndex] : '...'}
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm text-[#E8E2D6]/60 mb-3">
        Enter the digits in {data.direction} order ({entered.length}/{data.digits.length}):
      </p>
      <div className="flex gap-2 mb-4 min-h-[40px]">
        {entered.map((d, i) => (
          <div key={i} className="w-10 h-10 rounded-lg bg-[#C4956A]/10 border border-[#C4956A] flex items-center justify-center text-lg font-mono text-[#C4956A]">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-5 gap-2 max-w-xs">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => (
          <button
            key={d}
            onClick={() => setEntered(prev => [...prev, d])}
            className="h-12 rounded-lg bg-[#0B0B09] border border-[#2A2620] text-lg font-mono text-[#E8E2D6]/70 hover:border-[#C4956A]/40 transition"
          >
            {d}
          </button>
        ))}
      </div>
      {entered.length > 0 && (
        <button onClick={() => setEntered(prev => prev.slice(0, -1))} className="mt-2 text-xs text-[#B87070] hover:underline">Undo last</button>
      )}
    </div>
  );
}

function StepOrderingRenderer({ data, answer, setAnswer }: { data: any; answer: any; setAnswer: (a: any) => void }) {
  const [ordered, setOrdered] = useState<{ id: string; text: string }[]>([]);
  const [remaining, setRemaining] = useState<{ id: string; text: string }[]>(data.steps);

  useEffect(() => {
    setAnswer(ordered.map(s => s.id));
  }, [ordered]);

  const addStep = (step: { id: string; text: string }) => {
    setOrdered(prev => [...prev, step]);
    setRemaining(prev => prev.filter(s => s.id !== step.id));
  };

  const removeStep = (step: { id: string; text: string }) => {
    setOrdered(prev => prev.filter(s => s.id !== step.id));
    setRemaining(prev => [...prev, step]);
  };

  return (
    <div>
      <p className="text-sm text-[#E8E2D6]/60 mb-1">{data.scenario}</p>
      <p className="text-xs text-[#E8E2D6]/40 mb-4">Click steps in the correct order:</p>

      {ordered.length > 0 && (
        <div className="space-y-1 mb-4">
          <p className="text-xs text-[#7D8E63] mb-1">Your order:</p>
          {ordered.map((step, i) => (
            <button
              key={step.id}
              onClick={() => removeStep(step)}
              className="w-full text-left px-3 py-2 rounded-lg bg-[#7D8E63]/10 border border-[#7D8E63]/30 text-sm text-[#E8E2D6]/80 hover:bg-[#B87070]/10 hover:border-[#B87070]/30 transition"
            >
              <span className="text-[#7D8E63] font-bold mr-2">{i + 1}.</span> {step.text}
            </button>
          ))}
        </div>
      )}

      {remaining.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs text-[#E8E2D6]/40 mb-1">Available steps:</p>
          {remaining.map(step => (
            <button
              key={step.id}
              onClick={() => addStep(step)}
              className="w-full text-left px-3 py-2 rounded-lg bg-[#0B0B09] border border-[#2A2620] text-sm text-[#E8E2D6]/70 hover:border-[#C4956A]/40 transition"
            >
              {step.text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
