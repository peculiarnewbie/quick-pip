import { scoreVideo, type VideoSnapshot } from "./core/video-candidate";
import type { EnterPipResult } from "./shared/messages";

const ENABLED_ATTRIBUTE = "data-quick-pip-enabled";
const SETTINGS_EVENT = "quick-pip:settings-changed";
const ENTER_FUNCTION = Symbol.for("quick-pip:enter");

type QuickPipWindow = Window & {
  [ENTER_FUNCTION]?: () => Promise<EnterPipResult>;
};

type QuickPipMediaSessionAction =
  | MediaSessionAction
  | "enterpictureinpicture";
type QuickPipSetActionHandler = (
  action: QuickPipMediaSessionAction,
  handler: MediaSessionActionHandler | null,
) => void;

function snapshotVideo(video: HTMLVideoElement): VideoSnapshot {
  const bounds = video.getBoundingClientRect();
  const style = getComputedStyle(video);

  return {
    playing: !video.paused && !video.ended,
    audible: !video.muted && video.volume > 0,
    visible:
      video.isConnected &&
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      bounds.width > 0 &&
      bounds.height > 0,
    area: bounds.width * bounds.height,
    ready: video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA,
    pipAllowed: !video.disablePictureInPicture,
  };
}

function findBestVideo(): HTMLVideoElement | null {
  let best: { video: HTMLVideoElement; score: number } | null = null;

  for (const video of document.querySelectorAll("video")) {
    const score = scoreVideo(snapshotVideo(video));
    if (score !== null && (best === null || score > best.score)) {
      best = { video, score };
    }
  }

  return best?.video ?? null;
}

async function enterPictureInPicture(): Promise<EnterPipResult> {
  if (!("pictureInPictureEnabled" in document) || !document.pictureInPictureEnabled) {
    return { status: "unavailable" };
  }

  const video = findBestVideo();
  if (!video) return { status: "no-video" };
  if (document.pictureInPictureElement === video) return { status: "entered" };

  try {
    await video.requestPictureInPicture();
    return { status: "entered" };
  } catch (error) {
    return {
      status: "blocked",
      message: error instanceof Error ? error.message : "Picture-in-Picture was blocked",
    };
  }
}

function installAutoPictureInPicture(): void {
  (window as QuickPipWindow)[ENTER_FUNCTION] = enterPictureInPicture;

  if (!("mediaSession" in navigator)) return;

  const mediaSession = navigator.mediaSession;
  const originalSetActionHandler = mediaSession.setActionHandler.bind(
    mediaSession,
  ) as QuickPipSetActionHandler;
  let siteHandler: MediaSessionActionHandler | null = null;
  let enabled = document.documentElement.getAttribute(ENABLED_ATTRIBUTE) !== "false";

  const extensionHandler: MediaSessionActionHandler = (details) => {
    if (siteHandler) {
      siteHandler(details);
      return;
    }

    void enterPictureInPicture();
  };

  const applyHandler = (): void => {
    try {
      originalSetActionHandler(
        "enterpictureinpicture",
        enabled ? extensionHandler : siteHandler,
      );
    } catch {
      // Older browsers do not recognize the action. The manual button still works.
    }
  };

  const replacement: QuickPipSetActionHandler = (action, handler) => {
    if (action === "enterpictureinpicture") {
      siteHandler = handler;
      applyHandler();
      return;
    }

    originalSetActionHandler(action, handler);
  };

  try {
    Object.defineProperty(mediaSession, "setActionHandler", {
      configurable: true,
      writable: true,
      value: replacement,
    });
  } catch {
    // The browser may expose a non-configurable implementation.
  }

  document.addEventListener(SETTINGS_EVENT, () => {
    enabled = document.documentElement.getAttribute(ENABLED_ATTRIBUTE) !== "false";
    applyHandler();
  });

  applyHandler();
}

installAutoPictureInPicture();
