import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import '../main.css';
import { getOrCreateProfile } from '@/storage/operations';
import { calculateScore, type ScoreBreakdown } from '@/scoring/engine';
import { getScoreColor, getGreeting, getDomainLabel } from '@/utils/format';

function Popup() {
  const [score, setScore] = useState<ScoreBreakdown | null>(null);
  const [name, setName] = useState('');
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    async function load() {
      const profile = await getOrCreateProfile();
      setName(profile.displayName);
      setStreak(profile.streakDays);
      const s = await calculateScore();
      setScore(s);
    }
    load();
  }, []);

  const openDashboard = () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('src/dashboard/index.html') });
  };

  return (
    <div className="p-5 font-body" style={{ background: '#0B0B09' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#C4956A] to-[#7D8E63] flex items-center justify-center text-sm">🧠</div>
          <span className="text-sm font-display font-bold tracking-wide text-[#C4956A]">NEUROVA</span>
        </div>
        {streak > 0 && (
          <div className="text-xs text-[#C4956A]">🔥 {streak} day streak</div>
        )}
      </div>

      {/* Greeting */}
      <p className="text-sm text-[#E8E2D6]/60 mb-1">{getGreeting()}{name ? `, ${name}` : ''}</p>

      {/* Score */}
      <div className="text-center my-6">
        <div className="text-6xl font-display font-bold" style={{ color: score ? getScoreColor(score.overall) : '#C4956A' }}>
          {score?.overall ?? '—'}
        </div>
        <p className="text-xs text-[#E8E2D6]/50 mt-1">Cognitive Fitness Score</p>
        {score && score.trend !== 0 && (
          <p className="text-xs mt-1" style={{ color: score.trend > 0 ? '#7D8E63' : '#B87070' }}>
            {score.trend > 0 ? '↑' : '↓'} {Math.abs(Math.round(score.trend))} from last week
          </p>
        )}
      </div>

      {/* Domain bars */}
      {score && (
        <div className="space-y-2 mb-5">
          {(Object.entries(score.domainScores) as [string, number][]).map(([domain, value]) => (
            <div key={domain}>
              <div className="flex justify-between text-xs mb-0.5">
                <span className="text-[#E8E2D6]/70">{getDomainLabel(domain)}</span>
                <span style={{ color: getScoreColor(value) }}>{value}</span>
              </div>
              <div className="h-1.5 bg-[#1A1710] rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all" style={{ width: `${value}%`, background: getScoreColor(value) }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CTA */}
      <button
        onClick={openDashboard}
        className="w-full py-2.5 rounded-lg bg-[#C4956A] text-[#0B0B09] font-semibold text-sm hover:brightness-110 transition"
      >
        Open Dashboard
      </button>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Popup />
  </React.StrictMode>
);
