export type SnakePlayer = 1 | 2;

export interface SnakeLadderState {
  positions: { 1: number; 2: number };
  turn: SnakePlayer;
  lastRoll: number | null;
  lastEvent: string;
  winner: SnakePlayer | null;
  history: string[];
}

export const LADDERS: Record<number, number> = {
  4: 25,
  13: 46,
  33: 49,
  42: 63,
  50: 69,
  62: 81,
  74: 92,
};

export const SNAKES: Record<number, number> = {
  27: 5,
  40: 3,
  43: 18,
  54: 31,
  66: 45,
  76: 58,
  89: 53,
  99: 41,
};

export function createInitialSnakeLadderState(): SnakeLadderState {
  return {
    positions: { 1: 1, 2: 1 },
    turn: 1,
    lastRoll: null,
    lastEvent: 'Roll the die to begin the climb to 100.',
    winner: null,
    history: [],
  };
}

export function applySnakeLadderRoll(state: SnakeLadderState, forcedRoll?: number): SnakeLadderState {
  if (state.winner) return state;
  const roll = forcedRoll ?? Math.floor(Math.random() * 6) + 1;
  const p = state.turn;
  const name = p === 1 ? 'Gold' : 'Crimson';
  const start = state.positions[p];
  let nextPos = start + roll;
  let event = `${name} rolled ${roll} (${start} → ${Math.min(100, nextPos)})`;

  if (nextPos > 100) {
    nextPos = start;
    event = `${name} rolled ${roll} — needs exact ${100 - start} to finish`;
  } else if (LADDERS[nextPos]) {
    const top = LADDERS[nextPos];
    event = `${name} rolled ${roll}, climbed ladder ${nextPos} → ${top}!`;
    nextPos = top;
  } else if (SNAKES[nextPos]) {
    const tail = SNAKES[nextPos];
    event = `${name} rolled ${roll}, slid down snake ${nextPos} → ${tail}!`;
    nextPos = tail;
  }

  const positions = { ...state.positions, [p]: nextPos };
  const winner: SnakePlayer | null = nextPos === 100 ? p : null;
  const bonusTurn = roll === 6 && !winner;

  return {
    positions,
    turn: bonusTurn ? p : p === 1 ? 2 : 1,
    lastRoll: roll,
    lastEvent: winner ? `${name} reached 100 and won!` : bonusTurn ? `${event} (Bonus roll for 6!)` : event,
    winner,
    history: [event, ...state.history].slice(0, 10),
  };
}

// Convert square 1..100 to visual row (0 top .. 9 bottom) and col (0 left .. 9 right)
export function squareToGridCoords(sq: number): { row: number; col: number } {
  const zero = sq - 1;
  const fromBottom = Math.floor(zero / 10);
  const row = 9 - fromBottom;
  const colInRow = zero % 10;
  const col = fromBottom % 2 === 0 ? colInRow : 9 - colInRow;
  return { row, col };
}
