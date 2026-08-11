export type ExtensionMessage =
  | { type: "get-enabled" }
  | { type: "settings-changed" };

export type EnabledResponse = {
  enabled: boolean;
  origin: string | null;
};

export type EnterPipResult =
  | { status: "entered" }
  | { status: "no-video" }
  | { status: "unavailable" }
  | { status: "blocked"; message: string };
