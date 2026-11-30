// Deliberately broken variant (test-only): eating adds a point but the snake never grows.
import { initial, step as realStep, type Dir, type Game } from "@/lib/reborn/wap-snake";
export { initial };
export function step(g: Game, requested: Dir): Game {
  const next = realStep(g, requested);
  return next.score > g.score ? { ...next, snake: g.snake.map((p) => ({ ...p })) } : next;
}
export function simulate(g: Game, moves: Dir[]): Game[] {
  const states = [g];
  for (const m of moves) states.push(step(states[states.length - 1], m));
  return states;
}
