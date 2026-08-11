export const DEFAULT_SETTINGS = {
  enabled: true,
  disabledOrigins: [],
} as const satisfies Settings;

export type Settings = {
  enabled: boolean;
  disabledOrigins: readonly string[];
};

export function parseSettings(value: unknown): Settings {
  if (typeof value !== "object" || value === null) {
    return DEFAULT_SETTINGS;
  }

  const candidate = value as Partial<Record<keyof Settings, unknown>>;
  return {
    enabled:
      typeof candidate.enabled === "boolean"
        ? candidate.enabled
        : DEFAULT_SETTINGS.enabled,
    disabledOrigins: Array.isArray(candidate.disabledOrigins)
      ? candidate.disabledOrigins.filter(
          (origin): origin is string => typeof origin === "string",
        )
      : DEFAULT_SETTINGS.disabledOrigins,
  };
}

export function getWebOrigin(url: string | undefined): string | null {
  if (!url) return null;

  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:"
      ? parsed.origin
      : null;
  } catch {
    return null;
  }
}

export function isEnabledForOrigin(
  settings: Settings,
  origin: string | null,
): boolean {
  return (
    settings.enabled &&
    (origin === null || !settings.disabledOrigins.includes(origin))
  );
}

export async function loadSettings(): Promise<Settings> {
  return parseSettings(await chrome.storage.sync.get(DEFAULT_SETTINGS));
}
