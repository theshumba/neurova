import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getOrCreateProfile } from '@/storage/operations';
import { calculateScore, type ScoreBreakdown } from '@/scoring/engine';
import { getScoreColor, getGreeting, getDomainLabel, getDomainIcon } from '@/utils/format';

interface TodayStats {
  aiSessions: number;
  totalPrompts: number;
  totalAiMinutes: number;
  challengesCompleted: number;
  streakDays: number;
}

export function HomePage() {
  const [score, setScore] = useState<ScoreBreakdown | null>(null);
  const [stats, setStats] = useState<TodayStats | null>(null);
  const [name, setName] = useState('');

  useEffect(() => {
    async function load() {
      const profile = await getOrCreateProfile();
      setName(profile.displayName);
      setStats({
        aiSessions: 0,
        totalPrompts: 0,
        totalAiMinutes: 0,
        challengesCompleted: 0,
        streakDays: profile.streakDays,
      });

      try {
        // Try to get live data from background
        const liveStats = await chrome.runtime.sendMessage({ type: 'GET_TODAY_STATS' });
        if (liveStats && !liveStats.error) setStats(liveStats);
      } catch {
        // Extension context may not be available in dev
      }

      const s = await calculateScore();
      setScore(s);
    }
    load();
  }, []);

  return (
    <div className="space-y-8">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl font-display font-bold text-[#E8E2D6]">
          {getGreeting()}{name ? `, ${name}` : ''}
        </h1>
        <p className="text-sm text-[#E8E2D6]/50 mt-1">Here's your cognitive fitness overview</p>
      </div>

      {/* Score + Streak row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Main Score */}
        <div className="md:col-span-2 bg-[#1A1710] rounded-2xl p-8 border border-[#2A2620]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#E8E2D6]/40 mb-4">Cognitive Fitness Score</p>
              <div className="flex items-end gap-4">
                <span
                  className="text-7xl font-display font-bold leading-none"
                  style={{ color: score ? getScoreColor(score.overall) : '#C4956A' }}
                >
                  {score?.overall ?? '—'}
                </span>
                <span className="text-lg text-[#E8E2D6]/30 mb-2">/100</span>
              </div>
              {score && score.trend !== 0 && (
                <p className="text-sm mt-3 flex items-center gap-1" style={{ color: score.trend > 0 ? '#7D8E63' : '#B87070' }}>
                  {score.trend > 0 ? '↑' : '↓'} {Math.abs(Math.round(score.trend))} from last week
                </p>
              )}
            </div>
            {/* Score breakdown */}
            {score && (
              <div className="space-y-2 text-right">
                <ScoreChip label="Performance" value={score.performance} />
                <ScoreChip label="Consistency" value={score.consistency} />
                <ScoreChip label="Balance" value={score.balance} />
              </div>
            )}
          </div>
        </div>

        {/* Streak */}
        <div className="bg-[#1A1710] rounded-2xl p-6 border border-[#2A2620] flex flex-col justify-between">
          <p className="text-xs uppercase tracking-widest text-[#E8E2D6]/40">Current Streak</p>
          <div className="text-center my-4">
            <span className="text-5xl font-display font-bold text-[#C4956A]">
              {stats?.streakDays ?? 0}
            </span>
            <p className="text-sm text-[#E8E2D6]/50 mt-1">day{(stats?.streakDays ?? 0) !== 1 ? 's' : ''}</p>
          </div>
          <p className="text-xs text-[#E8E2D6]/30 text-center">Complete a challenge daily to keep your streak</p>
        </div>
      </div>

      {/* Today's AI Usage */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="AI Sessions" value={stats?.aiSessions ?? 0} />
        <StatCard label="Prompts Sent" value={stats?.totalPrompts ?? 0} />
        <StatCard label="Challenges Done" value={stats?.challengesCompleted ?? 0} />
      </div>

      {/* Domain Breakdown */}
      {score && (
        <div className="bg-[#1A1710] rounded-2xl p-6 border border-[#2A2620]">
          <p className="text-xs uppercase tracking-widest text-[#E8E2D6]/40 mb-4">Domain Breakdown</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {(Object.entries(score.domainScores) as [string, number][]).map(([domain, value]) => (
              <div key={domain} className="text-center">
                <div className="text-2xl mb-1">{getDomainIcon(domain)}</div>
                <div className="text-2xl font-display font-bold" style={{ color: getScoreColor(value) }}>{value}</div>
                <p className="text-xs text-[#E8E2D6]/50 mt-1">{getDomainLabel(domain)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CTA */}
      <div className="text-center">
        <Link
          to="/arena"
          className="inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-[#C4956A] text-[#0B0B09] font-display font-bold text-lg hover:brightness-110 transition"
        >
          ⚡ Begin Challenge
        </Link>
      </div>
    </div>
  );
}

function ScoreChip({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center gap-2 justify-end">
      <span className="text-xs text-[#E8E2D6]/40">{label}</span>
      <span className="text-sm font-bold" style={{ color: getScoreColor(value) }}>{value}</span>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-[#1A1710] rounded-xl p-4 border border-[#2A2620] text-center">
      <div className="text-2xl font-display font-bold text-[#E8E2D6]">{value}</div>
      <p className="text-xs text-[#E8E2D6]/40 mt-1">{label}</p>
    </div>
  );
}
