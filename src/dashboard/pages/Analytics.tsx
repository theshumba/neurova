import React, { useEffect, useState } from 'react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { getDailySummaries } from '@/storage/operations';
import { calculateScore, generateWeeklyReport, type ScoreBreakdown } from '@/scoring/engine';
import { getScoreColor, getDomainLabel, getDomainIcon, formatDate } from '@/utils/format';
import type { DailySummary } from '@/storage/db';

type TimeRange = '7d' | '30d' | 'all';

export function AnalyticsPage() {
  const [range, setRange] = useState<TimeRange>('7d');
  const [summaries, setSummaries] = useState<DailySummary[]>([]);
  const [score, setScore] = useState<ScoreBreakdown | null>(null);
  const [weeklyReport, setWeeklyReport] = useState<any>(null);

  useEffect(() => {
    async function load() {
      const days = range === '7d' ? 7 : range === '30d' ? 30 : 365;
      const data = await getDailySummaries(days);
      setSummaries(data);
      const s = await calculateScore();
      setScore(s);
      const wr = await generateWeeklyReport();
      setWeeklyReport(wr);
    }
    load();
  }, [range]);

  const chartData = summaries.map(s => ({
    date: s.date.slice(5), // MM-DD
    score: s.dailyScore,
    prompts: s.totalPrompts,
    challenges: s.challengesCompleted,
    aiMinutes: s.totalAiMinutes,
  }));

  const DOMAIN_COLORS = ['#C4956A', '#7D8E63', '#E8E2D6', '#B87070'];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-[#E8E2D6]">Analytics</h1>
          <p className="text-sm text-[#E8E2D6]/50 mt-1">Track your cognitive fitness journey</p>
        </div>
        <div className="flex gap-1 bg-[#1A1710] rounded-lg p-1">
          {(['7d', '30d', 'all'] as TimeRange[]).map(r => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                range === r ? 'bg-[#C4956A] text-[#0B0B09]' : 'text-[#E8E2D6]/50 hover:text-[#E8E2D6]'
              }`}
            >
              {r === '7d' ? '7 Days' : r === '30d' ? '30 Days' : 'All Time'}
            </button>
          ))}
        </div>
      </div>

      {/* Score History Chart */}
      <div className="bg-[#1A1710] rounded-2xl p-6 border border-[#2A2620]">
        <p className="text-xs uppercase tracking-widest text-[#E8E2D6]/40 mb-4">Score History</p>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#C4956A" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#C4956A" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fill: '#E8E2D660', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fill: '#E8E2D660', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#1A1710', border: '1px solid #2A2620', borderRadius: 8, color: '#E8E2D6', fontSize: 12 }} />
              <Area type="monotone" dataKey="score" stroke="#C4956A" fill="url(#scoreGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-[200px] flex items-center justify-center text-sm text-[#E8E2D6]/30">Complete challenges to see your score history</div>
        )}
      </div>

      {/* Score Breakdown */}
      {score && (
        <div className="grid grid-cols-3 gap-4">
          <BreakdownCard label="Performance" value={score.performance} weight="50%" desc="Challenge accuracy" />
          <BreakdownCard label="Consistency" value={score.consistency} weight="30%" desc="Daily engagement" />
          <BreakdownCard label="Balance" value={score.balance} weight="20%" desc="AI usage ratio" />
        </div>
      )}

      {/* AI Usage & Challenge Activity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#1A1710] rounded-2xl p-6 border border-[#2A2620]">
          <p className="text-xs uppercase tracking-widest text-[#E8E2D6]/40 mb-4">AI Prompts Per Day</p>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={chartData}>
                <XAxis dataKey="date" tick={{ fill: '#E8E2D660', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#E8E2D660', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#1A1710', border: '1px solid #2A2620', borderRadius: 8, color: '#E8E2D6', fontSize: 12 }} />
                <Bar dataKey="prompts" fill="#C4956A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[160px] flex items-center justify-center text-sm text-[#E8E2D6]/30">No data yet</div>
          )}
        </div>

        <div className="bg-[#1A1710] rounded-2xl p-6 border border-[#2A2620]">
          <p className="text-xs uppercase tracking-widest text-[#E8E2D6]/40 mb-4">Challenges Per Day</p>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={chartData}>
                <XAxis dataKey="date" tick={{ fill: '#E8E2D660', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#E8E2D660', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#1A1710', border: '1px solid #2A2620', borderRadius: 8, color: '#E8E2D6', fontSize: 12 }} />
                <Bar dataKey="challenges" fill="#7D8E63" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[160px] flex items-center justify-center text-sm text-[#E8E2D6]/30">No data yet</div>
          )}
        </div>
      </div>

      {/* Domain Performance */}
      {score && (
        <div className="bg-[#1A1710] rounded-2xl p-6 border border-[#2A2620]">
          <p className="text-xs uppercase tracking-widest text-[#E8E2D6]/40 mb-4">Domain Performance</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {(Object.entries(score.domainScores) as [string, number][]).map(([domain, value], i) => (
              <div key={domain} className="text-center">
                <div className="text-2xl mb-2">{getDomainIcon(domain)}</div>
                <div className="relative w-20 h-20 mx-auto mb-2">
                  <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke="#2A2620" strokeWidth="2" />
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke={DOMAIN_COLORS[i]} strokeWidth="2"
                      strokeDasharray={`${value} ${100 - value}`} strokeLinecap="round" />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-lg font-bold" style={{ color: getScoreColor(value) }}>{value}</span>
                  </div>
                </div>
                <p className="text-xs text-[#E8E2D6]/50">{getDomainLabel(domain)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Weekly Report */}
      {weeklyReport && (
        <div className="bg-[#1A1710] rounded-2xl p-6 border border-[#2A2620]">
          <p className="text-xs uppercase tracking-widest text-[#E8E2D6]/40 mb-4">Weekly Report</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MiniStat label="Score" value={weeklyReport.score} suffix="/100" />
            <MiniStat label="Trend" value={`${weeklyReport.trend > 0 ? '+' : ''}${weeklyReport.trend}`} color={weeklyReport.trend >= 0 ? '#7D8E63' : '#B87070'} />
            <MiniStat label="Challenges" value={weeklyReport.challengesCompleted} />
            <MiniStat label="Streak" value={`${weeklyReport.streakDays} days`} />
          </div>
          <div className="mt-4 flex gap-4 text-xs text-[#E8E2D6]/50">
            <span>Strongest: {getDomainIcon(weeklyReport.strongestDomain)} {getDomainLabel(weeklyReport.strongestDomain)}</span>
            <span>Weakest: {getDomainIcon(weeklyReport.weakestDomain)} {getDomainLabel(weeklyReport.weakestDomain)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function BreakdownCard({ label, value, weight, desc }: { label: string; value: number; weight: string; desc: string }) {
  return (
    <div className="bg-[#1A1710] rounded-xl p-4 border border-[#2A2620]">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-[#E8E2D6]/40">{label}</span>
        <span className="text-[10px] text-[#E8E2D6]/20">{weight}</span>
      </div>
      <div className="text-2xl font-display font-bold" style={{ color: getScoreColor(value) }}>{value}</div>
      <div className="h-1 bg-[#0B0B09] rounded-full mt-2 overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${value}%`, background: getScoreColor(value) }} />
      </div>
      <p className="text-[10px] text-[#E8E2D6]/30 mt-1">{desc}</p>
    </div>
  );
}

function MiniStat({ label, value, suffix, color }: { label: string; value: any; suffix?: string; color?: string }) {
  return (
    <div className="text-center">
      <p className="text-xs text-[#E8E2D6]/40 mb-1">{label}</p>
      <p className="text-xl font-display font-bold" style={{ color: color ?? '#E8E2D6' }}>
        {value}{suffix && <span className="text-xs text-[#E8E2D6]/30">{suffix}</span>}
      </p>
    </div>
  );
}
