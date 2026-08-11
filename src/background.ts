import type { EnabledResponse, ExtensionMessage } from "./shared/messages";
import {
  DEFAULT_SETTINGS,
  getWebOrigin,
  isEnabledForOrigin,
  loadSettings,
} from "./shared/settings";

chrome.runtime.onInstalled.addListener(() => {
  void chrome.storage.sync.get(DEFAULT_SETTINGS).then((stored) => {
    void chrome.storage.sync.set({
      enabled:
        typeof stored.enabled === "boolean"
          ? stored.enabled
          : DEFAULT_SETTINGS.enabled,
      disabledOrigins: Array.isArray(stored.disabledOrigins)
        ? stored.disabledOrigins
        : DEFAULT_SETTINGS.disabledOrigins,
    });
  });
});

chrome.runtime.onMessage.addListener(
  (
    message: ExtensionMessage,
    sender,
    sendResponse: (response: EnabledResponse) => void,
  ) => {
    if (message.type !== "get-enabled") return;

    void loadSettings().then((settings) => {
      const origin = getWebOrigin(sender.tab?.url);
      sendResponse({
        enabled: isEnabledForOrigin(settings, origin),
        origin,
      });
    });

    return true;
  },
);
