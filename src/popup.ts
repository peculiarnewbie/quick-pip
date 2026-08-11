import type { EnterPipResult } from "./shared/messages";
import {
  getWebOrigin,
  isEnabledForOrigin,
  loadSettings,
  type Settings,
} from "./shared/settings";

const globalToggle = requireElement<HTMLInputElement>("global-toggle");
const siteToggle = requireElement<HTMLInputElement>("site-toggle");
const siteRow = requireElement<HTMLElement>("site-row");
const siteName = requireElement<HTMLElement>("site-name");
const enterButton = requireElement<HTMLButtonElement>("enter-pip");
const feedback = requireElement<HTMLElement>("feedback");

let settings: Settings;
let activeTab: chrome.tabs.Tab | undefined;
let activeOrigin: string | null = null;

function requireElement<T extends Element>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id}`);
  return element as unknown as T;
}

function render(): void {
  globalToggle.checked = settings.enabled;
  const supportedPage = activeOrigin !== null;
  siteToggle.disabled = !supportedPage || !settings.enabled;
  siteToggle.checked = isEnabledForOrigin(settings, activeOrigin);
  siteRow.dataset.disabled = String(!supportedPage || !settings.enabled);
  enterButton.disabled = !supportedPage;

  if (activeOrigin) {
    siteName.textContent = new URL(activeOrigin).hostname;
  } else {
    siteName.textContent = "Unavailable on this page";
  }
}

async function saveSettings(next: Settings): Promise<void> {
  settings = next;
  await chrome.storage.sync.set(next);
  render();
}

globalToggle.addEventListener("change", () => {
  void saveSettings({ ...settings, enabled: globalToggle.checked });
});

siteToggle.addEventListener("change", () => {
  if (!activeOrigin) return;

  const disabledOrigins = new Set(settings.disabledOrigins);
  if (siteToggle.checked) disabledOrigins.delete(activeOrigin);
  else disabledOrigins.add(activeOrigin);

  void saveSettings({
    ...settings,
    disabledOrigins: [...disabledOrigins],
  });
});

enterButton.addEventListener("click", async () => {
  if (activeTab?.id === undefined) return;

  enterButton.disabled = true;
  feedback.textContent = "Looking for a playing video…";

  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: activeTab.id, allFrames: true },
      world: "MAIN",
      func: async (): Promise<EnterPipResult> => {
        const enter = (
          window as unknown as Window & {
            [key: symbol]: (() => Promise<EnterPipResult>) | undefined;
          }
        )[Symbol.for("quick-pip:enter")];
        return enter ? await enter() : { status: "unavailable" };
      },
    });

    const outcomes = results.map(({ result }) => result).filter(Boolean);
    const entered = outcomes.some((result) => result?.status === "entered");
    const blocked = outcomes.find((result) => result?.status === "blocked");

    if (entered) feedback.textContent = "Video is now floating.";
    else if (blocked) feedback.textContent = "The browser blocked PiP on this page.";
    else feedback.textContent = "No playing video found on this page.";
  } catch {
    feedback.textContent = "Quick PiP cannot run on this page.";
  } finally {
    enterButton.disabled = activeOrigin === null;
  }
});

async function initialize(): Promise<void> {
  [settings, [activeTab]] = await Promise.all([
    loadSettings(),
    chrome.tabs.query({ active: true, currentWindow: true }),
  ]);
  activeOrigin = getWebOrigin(activeTab?.url);
  render();
}

void initialize();
