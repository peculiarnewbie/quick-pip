export type VideoSnapshot = {
  playing: boolean;
  audible: boolean;
  visible: boolean;
  area: number;
  ready: boolean;
  pipAllowed: boolean;
};

export function scoreVideo(snapshot: VideoSnapshot): number | null {
  if (!snapshot.playing || !snapshot.ready || !snapshot.pipAllowed) {
    return null;
  }

  const visibleBonus = snapshot.visible ? 1_000_000_000 : 0;
  const audibleBonus = snapshot.audible ? 100_000_000 : 0;
  return visibleBonus + audibleBonus + Math.max(0, snapshot.area);
}
