import type { EnabledResponse, ExtensionMessage } from "./shared/messages";

const ENABLED_ATTRIBUTE = "data-quick-pip-enabled";
const SETTINGS_EVENT = "quick-pip:settings-changed";

async function syncEnabledState(): Promise<void> {
  try {
    const message: ExtensionMessage = { type: "get-enabled" };
    const response = await chrome.runtime.sendMessage<
      ExtensionMessage,
      EnabledResponse
    >(message);
    document.documentElement.setAttribute(
      ENABLED_ATTRIBUTE,
      String(response.enabled),
    );
    document.dispatchEvent(new Event(SETTINGS_EVENT));
  } catch {
    // The extension may have been reloaded while this page remained open.
  }
}

void syncEnabledState();

chrome.storage.onChanged.addListener((_changes, areaName) => {
  if (areaName === "sync") void syncEnabledState();
});
