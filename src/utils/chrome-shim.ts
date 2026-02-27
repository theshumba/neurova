// Chrome API shim for standalone demo mode
// When running as a web app (not as extension), this provides mock responses

const isExtension = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id;

if (!isExtension) {
  (window as any).chrome = {
    runtime: {
      id: 'demo-mode',
      getURL: (path: string) => path,
      sendMessage: async (message: any) => {
        // Return mock data for standalone demo
        switch (message.type) {
          case 'GET_SCORE':
            return { overall: 50, performance: 50, consistency: 0, balance: 50, trend: 0, domainScores: { 'working-memory': 50, 'critical-thinking': 50, 'pattern-recognition': 50, 'problem-decomposition': 50 } };
          case 'GET_PROFILE':
            return null;
          case 'GET_TODAY_STATS':
            return { aiSessions: 0, totalPrompts: 0, totalAiMinutes: 0, challengesCompleted: 0, streakDays: 0 };
          case 'CHALLENGE_COMPLETED':
            return { ok: true };
          default:
            return { ok: true };
        }
      },
      onMessage: { addListener: () => {} },
      onInstalled: { addListener: () => {} },
    },
    tabs: {
      create: ({ url }: { url: string }) => { window.open(url, '_blank'); },
      sendMessage: async () => {},
      onRemoved: { addListener: () => {} },
      onUpdated: { addListener: () => {} },
    },
    alarms: {
      create: () => {},
      onAlarm: { addListener: () => {} },
    },
    storage: {
      local: {
        get: async () => ({}),
        set: async () => {},
      },
    },
  };
}

export const isDemoMode = !isExtension;
