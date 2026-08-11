import { describe, expect, it } from "vitest";
import { scoreVideo, type VideoSnapshot } from "../src/core/video-candidate";

const playable: VideoSnapshot = {
  playing: true,
  audible: true,
  visible: true,
  area: 640 * 360,
  ready: true,
  pipAllowed: true,
};

describe("scoreVideo", () => {
  it("rejects paused, unready, and PiP-disabled videos", () => {
    expect(scoreVideo({ ...playable, playing: false })).toBeNull();
    expect(scoreVideo({ ...playable, ready: false })).toBeNull();
    expect(scoreVideo({ ...playable, pipAllowed: false })).toBeNull();
  });

  it("prefers visible and audible candidates before size", () => {
    const preferred = scoreVideo(playable);
    const hugeButHidden = scoreVideo({
      ...playable,
      audible: false,
      visible: false,
      area: 10_000_000,
    });
    expect(preferred).toBeGreaterThan(hugeButHidden ?? 0);
  });
});
