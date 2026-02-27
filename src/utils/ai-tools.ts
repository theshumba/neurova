export interface AiTool {
  name: string;
  urlPatterns: string[];
  icon: string;
  color: string;
}

export const AI_TOOLS: AiTool[] = [
  { name: 'ChatGPT', urlPatterns: ['chat.openai.com'], icon: '🤖', color: '#10A37F' },
  { name: 'Claude', urlPatterns: ['claude.ai'], icon: '🟣', color: '#CC785C' },
  { name: 'Gemini', urlPatterns: ['gemini.google.com'], icon: '✨', color: '#4285F4' },
  { name: 'Perplexity', urlPatterns: ['perplexity.ai'], icon: '🔍', color: '#20808D' },
  { name: 'GitHub Copilot', urlPatterns: ['github.com/copilot', 'copilot.microsoft.com'], icon: '🐙', color: '#6E40C9' },
  { name: 'DeepSeek', urlPatterns: ['chat.deepseek.com'], icon: '🐋', color: '#4D6BFE' },
  { name: 'Grok', urlPatterns: ['grok.com'], icon: '⚡', color: '#1DA1F2' },
  { name: 'Mistral', urlPatterns: ['chat.mistral.ai'], icon: '🌬️', color: '#FF7000' },
];

export function matchAiTool(url: string): AiTool | null {
  try {
    const u = new URL(url);
    const full = u.hostname + u.pathname;
    for (const tool of AI_TOOLS) {
      for (const pattern of tool.urlPatterns) {
        if (full.startsWith(pattern) || u.hostname.includes(pattern.split('/')[0])) {
          return tool;
        }
      }
    }
  } catch { /* invalid URL */ }
  return null;
}

export function isAiToolUrl(url: string): boolean {
  return matchAiTool(url) !== null;
}
