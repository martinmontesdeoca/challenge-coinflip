import { MAX_FLIP_LIFT } from './coin-motion.ts';

export const OUTER_RING_RADIUS = 188;
export const WIN_SCALE_BOOST = 0.14;
export const WIN_LIFT = 10;

const SCENE_INSET_PX = 4;
const SCENE_WIDTH = 480;

export function fitCoinScene(widthPx: number, heightPx: number, coinDiameter: number) {
  const radius = coinDiameter / 2;
  const backdropExtent = OUTER_RING_RADIUS + 1;
  const winRadius = radius * (1 + WIN_SCALE_BOOST);
  const above = Math.max(backdropExtent, radius + MAX_FLIP_LIFT, winRadius + WIN_LIFT);
  const below = Math.max(backdropExtent, radius, winRadius);
  const usableHeightPx = Math.max(1, heightPx - 2 * SCENE_INSET_PX);
  const scale = Math.min(widthPx / SCENE_WIDTH, usableHeightPx / (above + below));

  // Center the full range of motion so the peak clears the canvas edge.
  const centerYPx = (heightPx + (above - below) * scale) / 2;
  return { centerYPx, scale };
}
