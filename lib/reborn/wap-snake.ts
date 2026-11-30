export type Dir = "up" | "down" | "left" | "right";
export interface Point {
  x: number;
  y: number;
}
export interface Game {
  width: number;
  height: number;
  snake: Point[]; // head first
  dir: Dir;
  food: Point | null;
  score: number;
  alive: boolean;
}

const DELTA: Record<Dir, Point> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const OPPOSITE: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };
const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;

/** First free cell in row-major order, or null when the snake fills the grid. Deterministic on purpose. */
export function nextFood(width: number, height: number, snake: Point[]): Point | null {
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!snake.some((p) => same(p, { x, y }))) return { x, y };
    }
  }
  return null;
}

/** A three-cell snake in the middle row, heading right. Needs width >= 4 and height >= 1. */
export function initial(width: number, height: number): Game {
  const y = Math.floor(height / 2);
  const x = Math.min(3, width - 1);
  const snake = [{ x, y }, { x: x - 1, y }, { x: x - 2, y }];
  return { width, height, snake, dir: "right", food: nextFood(width, height, snake), score: 0, alive: true };
}

/** Advance one tick. Eating grows the snake by one; a wall or the snake's own body ends the game. */
export function step(g: Game, requested: Dir): Game {
  if (!g.alive) return g;
  const dir = requested === OPPOSITE[g.dir] ? g.dir : requested;
  const head = { x: g.snake[0].x + DELTA[dir].x, y: g.snake[0].y + DELTA[dir].y };
  const outside = head.x < 0 || head.y < 0 || head.x >= g.width || head.y >= g.height;
  const eats = g.food !== null && same(head, g.food);
  const body = eats ? g.snake : g.snake.slice(0, -1);
  if (outside || body.some((p) => same(p, head))) return { ...g, dir, alive: false };
  const snake = [head, ...body];
  return { ...g, dir, snake, score: g.score + (eats ? 1 : 0), food: eats ? nextFood(g.width, g.height, snake) : g.food };
}

/** Every state from the start through each move, in order. */
export function simulate(g: Game, moves: Dir[]): Game[] {
  const states = [g];
  for (const m of moves) states.push(step(states[states.length - 1], m));
  return states;
}
// --- proof properties (not shipped) ---
import type { FastCheck, RebornProperty } from "./types";

type Impl = Pick<typeof import("./wap-snake"), "initial" | "simulate">;
const moves = (fc: FastCheck) => fc.array(fc.constantFrom("up", "down", "left", "right"), { maxLength: 60 });
const run = (c: Impl, ms: Dir[]) => c.simulate(c.initial(5, 3), ms);

/** The properties, parameterised by implementation so tests can run them against a broken variant. */
export const propertiesFor = (c: Impl): RebornProperty[] => [
  { id: "grows-by-one-per-food", arbitraries: (fc) => [moves(fc)],
    holds: (ms: Dir[]) => { const s = run(c, ms); return s.every((g, i) => i === 0 || !g.alive || g.snake.length === s[i - 1].snake.length + (g.score - s[i - 1].score)); } },
  { id: "no-cell-twice", arbitraries: (fc) => [moves(fc)],
    holds: (ms: Dir[]) => run(c, ms).every((g) => g.snake.every((p, i) => g.snake.findIndex((q) => same(p, q)) === i)) },
  { id: "head-stays-in-grid-or-dies", arbitraries: (fc) => [moves(fc)],
    holds: (ms: Dir[]) => run(c, ms).every((g) => !g.alive || g.snake.every((p) => p.x >= 0 && p.y >= 0 && p.x < g.width && p.y < g.height)) },
];

export const properties: RebornProperty[] = propertiesFor({ initial, simulate });
