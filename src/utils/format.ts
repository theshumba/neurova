export function formatScore(score: number): string {
  return Math.round(score).toString();
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins < 60) return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  const hours = Math.floor(mins / 60);
  return `${hours}h ${mins % 60}m`;
}

export function formatDate(date: Date | number | string): string {
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatRelativeDate(date: Date | number): string {
  const diff = Date.now() - (typeof date === 'number' ? date : date.getTime());
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`;
  return formatDate(date);
}

export function getScoreColor(score: number): string {
  if (score < 40) return '#B87070';
  if (score < 70) return '#C4956A';
  return '#7D8E63';
}

export function getDomainLabel(domain: string): string {
  const m: Record<string, string> = {
    'working-memory': 'Working Memory',
    'critical-thinking': 'Critical Thinking',
    'pattern-recognition': 'Pattern Recognition',
    'problem-decomposition': 'Problem Decomposition',
  };
  return m[domain] ?? domain;
}

export function getDomainIcon(domain: string): string {
  const m: Record<string, string> = {
    'working-memory': '🧠',
    'critical-thinking': '🔬',
    'pattern-recognition': '🔷',
    'problem-decomposition': '🧩',
  };
  return m[domain] ?? '📊';
}

export function getDifficultyLabel(d: string): string {
  return d.charAt(0).toUpperCase() + d.slice(1);
}

export function getDifficultyColor(d: string): string {
  if (d === 'easy') return '#7D8E63';
  if (d === 'medium') return '#C4956A';
  return '#B87070';
}

export function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getTodayString(): string {
  return new Date().toISOString().split('T')[0];
}
