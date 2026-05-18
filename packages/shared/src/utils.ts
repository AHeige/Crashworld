import type { Rect, Vec2 } from "./types";

export const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

export const distance = (a: Vec2, b: Vec2): number => Math.hypot(a.x - b.x, a.y - b.y);

export const normalize = (vector: Vec2): Vec2 => {
  const length = Math.hypot(vector.x, vector.y);
  if (!length) {
    return { x: 0, y: 0 };
  }

  return { x: vector.x / length, y: vector.y / length };
};

export const insideRect = (point: Vec2, rect: Rect, padding = 0): boolean =>
  point.x >= rect.x + padding &&
  point.x <= rect.x + rect.width - padding &&
  point.y >= rect.y + padding &&
  point.y <= rect.y + rect.height - padding;

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const id = (prefix: string): string => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
