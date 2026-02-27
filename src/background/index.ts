// Neurova Background Service Worker
// Handles AI detection, nudge scheduling, scoring, and streak management

import { db } from '@/storage/db';
import { getOrCreateProfile, startAiSession, endAiSession, incrementPromptCount, incrementCopyCount, getRecentPromptCount, getTodaysChallengeCount, updateStreak, getOrCreateDailySummary, updateDailySummary, getTodaysSessions } from '@/storage/operations';
import { calculateScore } from '@/scoring/engine';
import { isAiToolUrl, matchAiTool } from '@/utils/ai-tools';
import { getTodayString } from '@/utils/format';

// ============ STATE ============
let activeSessions: Map<number, number> = new Map(); // tabId -> sessionDbId
let lastNudgeTime = 0;
let totalPromptsInWindow = 0;
let nudgeCount = 0;

// ============ CONSTANTS ============
const NUDGE_COOLDOWN_MS = 20 * 60 * 1000; // 20 minutes
const BASELINE_NUDGE_INTERVAL_MS = 90 * 60 * 1000; // 90 minutes
const PROMPT_TRIGGER_COUNT = 5; // nudge every N prompts
const MAX_DAILY_NUDGES_FREE = 8;
const SESSION_TIMEOUT_MS = 5 * 60 * 1000; // 5 min inactivity

// ============ MESSAGE HANDLERS ============
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message, sender).then(sendResponse);
  return true; // async response
});

async function handleMessage(message: any, sender: chrome.runtime.MessageSender) {
  switch (message.type) {
    case 'AI_PAGE_DETECTED': {
      const tabId = sender.tab?.id;
      if (!tabId || !message.url) return;
      const tool = matchAiTool(message.url);
      if (!tool) return;
      if (!activeSessions.has(tabId)) {
        const sessionId = await startAiSession(tool.name, message.url);
        activeSessions.set(tabId, sessionId);
      }
      return { ok: true };
    }

    case 'PROMPT_SUBMITTED': {
      const tabId = sender.tab?.id;
      if (!tabId) return;
      const sessionId = activeSessions.get(tabId);
      if (sessionId) {
        await incrementPromptCount(sessionId);
        totalPromptsInWindow++;
        await checkNudgeTrigger(tabId);
      }
      return { ok: true };
    }

    case 'COPY_EVENT': {
      const tabId = sender.tab?.id;
      if (!tabId) return;
      const sessionId = activeSessions.get(tabId);
      if (sessionId) await incrementCopyCount(sessionId);
      return { ok: true };
    }

    case 'GET_SCORE': {
      const score = await calculateScore();
      return score;
    }

    case 'GET_PROFILE': {
      const profile = await getOrCreateProfile();
      return profile;
    }

    case 'GET_TODAY_STATS': {
      const sessions = await getTodaysSessions();
      const challengeCount = await getTodaysChallengeCount();
      const profile = await getOrCreateProfile();
      return {
        aiSessions: sessions.length,
        totalPrompts: sessions.reduce((s, x) => s + x.promptCount, 0),
        totalAiMinutes: Math.round(sessions.reduce((s, x) => s + x.durationSeconds, 0) / 60),
        challengesCompleted: challengeCount,
        streakDays: profile.streakDays,
      };
    }

    case 'CHALLENGE_COMPLETED': {
      await updateStreak();
      await updateDailySummaryAfterChallenge();
      return { ok: true };
    }

    case 'TOGGLE_WORK_MODE': {
      // Handled by storage operations directly from dashboard
      return { ok: true };
    }

    case 'DISMISS_NUDGE': {
      return { ok: true };
    }

    default:
      return { error: 'Unknown message type' };
  }
}

// ============ NUDGE LOGIC ============
async function checkNudgeTrigger(tabId: number) {
  const now = Date.now();
  const profile = await getOrCreateProfile();

  // Check work mode
  if (profile.settings.workModeEnabled) return;

  // Check cooldown
  if (now - lastNudgeTime < NUDGE_COOLDOWN_MS) return;

  // Check daily cap
  if (nudgeCount >= MAX_DAILY_NUDGES_FREE) return;

  // Trigger on every Nth prompt
  const recentPrompts = await getRecentPromptCount(60);
  if (recentPrompts > 0 && recentPrompts % PROMPT_TRIGGER_COUNT === 0) {
    await sendNudge(tabId, recentPrompts);
  }
}

async function sendNudge(tabId: number, promptCount: number) {
  lastNudgeTime = Date.now();
  nudgeCount++;

  try {
    await chrome.tabs.sendMessage(tabId, {
      type: 'SHOW_NUDGE',
      data: {
        message: `You've sent ${promptCount} prompts in the last hour. Ready for a quick challenge?`,
        promptCount,
      },
    });
  } catch {
    // Tab might be closed
  }
}

// ============ TAB LIFECYCLE ============
chrome.tabs.onRemoved.addListener((tabId) => {
  const sessionId = activeSessions.get(tabId);
  if (sessionId) {
    endAiSession(sessionId);
    activeSessions.delete(tabId);
  }
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.url) {
    const sessionId = activeSessions.get(tabId);
    if (sessionId && !isAiToolUrl(changeInfo.url)) {
      endAiSession(sessionId);
      activeSessions.delete(tabId);
    }
  }
});

// ============ ALARMS ============
chrome.alarms.create('baseline-nudge', { periodInMinutes: 90 });
chrome.alarms.create('daily-summary', { periodInMinutes: 60 });
chrome.alarms.create('reset-daily', {
  when: getNextMidnight(),
  periodInMinutes: 24 * 60,
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'baseline-nudge') {
    // Send nudge to active AI tab if any
    const profile = await getOrCreateProfile();
    if (profile.settings.workModeEnabled) return;
    if (nudgeCount >= MAX_DAILY_NUDGES_FREE) return;

    for (const [tabId] of activeSessions) {
      await sendNudge(tabId, 0);
      break; // Only one nudge
    }
  }

  if (alarm.name === 'daily-summary') {
    await updateDailySummaryAfterChallenge();
  }

  if (alarm.name === 'reset-daily') {
    nudgeCount = 0;
    totalPromptsInWindow = 0;
  }
});

// ============ HELPERS ============
function getNextMidnight(): number {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  return tomorrow.getTime();
}

async function updateDailySummaryAfterChallenge() {
  const today = getTodayString();
  const sessions = await getTodaysSessions();
  const challengeCount = await getTodaysChallengeCount();
  const score = await calculateScore();

  await updateDailySummary(today, {
    totalAiSessions: sessions.length,
    totalPrompts: sessions.reduce((s, x) => s + x.promptCount, 0),
    totalAiMinutes: Math.round(sessions.reduce((s, x) => s + x.durationSeconds, 0) / 60),
    challengesCompleted: challengeCount,
    dailyScore: score.overall,
  });
}

// ============ INSTALL ============
chrome.runtime.onInstalled.addListener(async () => {
  await getOrCreateProfile();
  console.log('Neurova installed — Stay sharp in the age of AI.');
});
