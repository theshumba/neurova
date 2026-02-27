// Neurova Content Script
// Injected into AI tool pages to detect usage and show nudges

// ============ AI PAGE DETECTION ============
const url = window.location.href;
chrome.runtime.sendMessage({ type: 'AI_PAGE_DETECTED', url });

// ============ DOM MONITORING ============

// Detect form submissions (prompt sends)
function observePromptSubmissions() {
  // Universal: detect Enter key in textareas and contenteditable elements
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      const target = e.target as HTMLElement;
      if (target.tagName === 'TEXTAREA' || target.getAttribute('contenteditable') === 'true') {
        // Small delay to let the form actually submit
        setTimeout(() => {
          chrome.runtime.sendMessage({ type: 'PROMPT_SUBMITTED' });
        }, 100);
      }
    }
  }, true);

  // Detect button clicks that look like send buttons
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const button = target.closest('button');
    if (button) {
      const text = button.textContent?.toLowerCase() ?? '';
      const ariaLabel = button.getAttribute('aria-label')?.toLowerCase() ?? '';
      const testId = button.getAttribute('data-testid')?.toLowerCase() ?? '';
      if (text.includes('send') || ariaLabel.includes('send') || testId.includes('send') ||
          text.includes('submit') || ariaLabel.includes('submit')) {
        chrome.runtime.sendMessage({ type: 'PROMPT_SUBMITTED' });
      }
    }
  }, true);
}

// Detect copy events
function observeCopyEvents() {
  document.addEventListener('copy', () => {
    chrome.runtime.sendMessage({ type: 'COPY_EVENT' });
  });
}

// ============ NUDGE UI ============
let nudgeContainer: HTMLDivElement | null = null;
let nudgeTimeout: number | null = null;

function showNudge(message: string) {
  removeNudge();

  nudgeContainer = document.createElement('div');
  nudgeContainer.id = 'neurova-nudge';
  nudgeContainer.innerHTML = `
    <div style="
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 2147483647;
      font-family: 'DM Sans', -apple-system, sans-serif;
      max-width: 360px;
      animation: neurova-slide-in 0.3s ease-out;
    ">
      <style>
        @keyframes neurova-slide-in {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes neurova-slide-out {
          from { transform: translateX(0); opacity: 1; }
          to { transform: translateX(100%); opacity: 0; }
        }
      </style>
      <div style="
        background: #1A1710;
        border: 1px solid #2A2620;
        border-radius: 12px;
        padding: 16px 20px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.4);
        color: #E8E2D6;
      ">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 10px;">
          <div style="
            width: 24px; height: 24px; border-radius: 50%;
            background: linear-gradient(135deg, #C4956A, #7D8E63);
            display: flex; align-items: center; justify-content: center;
            font-size: 12px;
          ">🧠</div>
          <span style="font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #C4956A; font-weight: 600;">Neurova</span>
        </div>
        <p style="font-size: 14px; line-height: 1.5; margin: 0 0 14px 0; color: #E8E2D6;">${message}</p>
        <div style="display: flex; gap: 8px;">
          <button id="neurova-accept" style="
            flex: 1; padding: 8px 16px; border-radius: 8px;
            background: #C4956A; color: #0B0B09; border: none;
            font-size: 13px; font-weight: 600; cursor: pointer;
            font-family: inherit;
          ">Let's go</button>
          <button id="neurova-dismiss" style="
            flex: 1; padding: 8px 16px; border-radius: 8px;
            background: transparent; color: #E8E2D6; border: 1px solid #2A2620;
            font-size: 13px; cursor: pointer;
            font-family: inherit;
          ">Not now</button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(nudgeContainer);

  // Auto-dismiss after 15 seconds
  nudgeTimeout = window.setTimeout(() => removeNudge(), 15000);

  // Button handlers
  nudgeContainer.querySelector('#neurova-accept')?.addEventListener('click', () => {
    removeNudge();
    chrome.runtime.sendMessage({ type: 'OPEN_DASHBOARD' });
    // Open dashboard in new tab
    window.open(chrome.runtime.getURL('src/dashboard/index.html#/arena'), '_blank');
  });

  nudgeContainer.querySelector('#neurova-dismiss')?.addEventListener('click', () => {
    removeNudge();
    chrome.runtime.sendMessage({ type: 'DISMISS_NUDGE' });
  });
}

function removeNudge() {
  if (nudgeTimeout) {
    clearTimeout(nudgeTimeout);
    nudgeTimeout = null;
  }
  if (nudgeContainer) {
    nudgeContainer.remove();
    nudgeContainer = null;
  }
}

// ============ LISTEN FOR NUDGE MESSAGES ============
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'SHOW_NUDGE') {
    showNudge(message.data.message);
  }
});

// ============ INIT ============
observePromptSubmissions();
observeCopyEvents();
