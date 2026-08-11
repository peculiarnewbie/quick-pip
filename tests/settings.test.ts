import { describe, expect, it } from "vitest";
import {
  getWebOrigin,
  isEnabledForOrigin,
  parseSettings,
} from "../src/shared/settings";

describe("settings", () => {
  it("falls back safely when storage contains invalid values", () => {
    expect(parseSettings({ enabled: "yes", disabledOrigins: [1, "https://a.test"] }))
      .toEqual({ enabled: true, disabledOrigins: ["https://a.test"] });
  });

  it("disables only exact stored origins", () => {
    const settings = {
      enabled: true,
      disabledOrigins: ["https://video.test"],
    };
    expect(isEnabledForOrigin(settings, "https://video.test")).toBe(false);
    expect(isEnabledForOrigin(settings, "https://www.video.test")).toBe(true);
  });

  it("accepts only web page origins", () => {
    expect(getWebOrigin("https://example.com/watch?v=1")).toBe("https://example.com");
    expect(getWebOrigin("chrome://extensions")).toBeNull();
    expect(getWebOrigin("not a URL")).toBeNull();
  });
});
