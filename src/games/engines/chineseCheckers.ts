export type CCPlayer = 1 | 2;

export interface CCHole {
  key: string;
  q: number;
  r: number;
  x: number; // normalized SVG coordinate
  y: number;
  zone: 'north' | 'south' | 'center';
}

export interface ChineseCheckersState {
  board: Record<string, CCPlayer | null>;
  turn: CCPlayer;
  winner: CCPlayer | null;
  moveCount: number;
  lastMove: { from: string; to: string } | null;
  statusText: string;
}

const AXIAL_DIRS: [number, number][] = [
  [1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1],
];

// Build authentic 121-hole Chinese Checkers star in axial coordinates (q, r)
function buildStarHoles(): CCHole[] {
  const holes: CCHole[] = [];
  for (let r = -8; r <= 8; r++) {
    for (let q = -8; q <= 8; q++) {
      const s = -q - r;
      const inUpTri = r <= 4 && q <= 4 && s <= 4;
      const inDownTri = r >= -4 && q >= -4 && s >= -4;
      if (!inUpTri && !inDownTri) continue;
      // 121 holes: union of two large opposing triangles (each side length 13 => 91 + 91 - 61 = 121!)
      const x = (q + r / 2) * 26;
      const y = r * 22.5;
      let zone: 'north' | 'south' | 'center' = 'center';
      if (r <= -5) zone = 'north';
      else if (r >= 5) zone = 'south';
      holes.push({ key: `${q},${r}`, q, r, x, y, zone });
    }
  }
  return holes;
}

export const CC_HOLES: CCHole[] = buildStarHoles();
export const CC_HOLE_MAP: Record<string, CCHole> = Object.fromEntries(CC_HOLES.map((h) => [h.key, h]));
export const CC_NORTH_KEYS = CC_HOLES.filter((h) => h.zone === 'north').map((h) => h.key);
export const CC_SOUTH_KEYS = CC_HOLES.filter((h) => h.zone === 'south').map((h) => h.key);

export function createInitialChineseCheckersState(): ChineseCheckersState {
  const board: Record<string, CCPlayer | null> = {};
  for (const h of CC_HOLES) {
    if (h.zone === 'south') board[h.key] = 1; // Player 1 starts South, aims North
    else if (h.zone === 'north') board[h.key] = 2; // Player 2 starts North, aims South
    else board[h.key] = null;
  }
  return {
    board,
    turn: 1,
    winner: null,
    moveCount: 0,
    lastMove: null,
    statusText: 'Jade (South) to move toward the North star',
  };
}

export function getChineseCheckersDestinations(
  board: Record<string, CCPlayer | null>,
  fromKey: string
): string[] {
  const origin = CC_HOLE_MAP[fromKey];
  if (!origin || !board[fromKey]) return [];
  const destinations = new Set<string>();

  // 1. Single step to empty adjacent holes
  for (const [dq, dr] of AXIAL_DIRS) {
    const nk = `${origin.q + dq},${origin.r + dr}`;
    if (CC_HOLE_MAP[nk] && board[nk] === null) {
      destinations.add(nk);
    }
  }

  // 2. BFS multi-hop chain jumps over adjacent occupied marbles
  const visited = new Set<string>([fromKey]);
  const queue: string[] = [fromKey];
  while (queue.length > 0) {
    const curKey = queue.shift()!;
    const cur = CC_HOLE_MAP[curKey];
    for (const [dq, dr] of AXIAL_DIRS) {
      const midKey = `${cur.q + dq},${cur.r + dr}`;
      const landKey = `${cur.q + 2 * dq},${cur.r + 2 * dr}`;
      if (
        CC_HOLE_MAP[midKey] &&
        board[midKey] !== null &&
        CC_HOLE_MAP[landKey] &&
        board[landKey] === null &&
        !visited.has(landKey)
      ) {
        visited.add(landKey);
        destinations.add(landKey);
        queue.push(landKey);
      }
    }
  }

  return Array.from(destinations);
}

export function applyChineseCheckersMove(
  state: ChineseCheckersState,
  from: string,
  to: string
): ChineseCheckersState {
  if (state.winner || state.board[from] !== state.turn) return state;
  const legal = getChineseCheckersDestinations(state.board, from);
  if (!legal.includes(to)) return state;

  const board = { ...state.board };
  board[to] = state.turn;
  board[from] = null;

  const p1Won = CC_NORTH_KEYS.every((k) => board[k] === 1);
  const p2Won = CC_SOUTH_KEYS.every((k) => board[k] === 2);
  const winner: CCPlayer | null = p1Won ? 1 : p2Won ? 2 : null;
  const nextTurn: CCPlayer = state.turn === 1 ? 2 : 1;

  return {
    board,
    turn: nextTurn,
    winner,
    moveCount: state.moveCount + 1,
    lastMove: { from, to },
    statusText: winner
      ? `${winner === 1 ? 'Jade' : 'Amber'} filled the opposing star and won!`
      : `${nextTurn === 1 ? 'Jade (South → North)' : 'Amber (North → South)'} to move`,
  };
}

export function chooseChineseCheckersAIMove(
  state: ChineseCheckersState
): { from: string; to: string } | null {
  const p = state.turn;
  const myKeys = Object.keys(state.board).filter((k) => state.board[k] === p);
  let best: { from: string; to: string } | null = null;
  let bestScore = -Infinity;

  for (const from of myKeys) {
    const hFrom = CC_HOLE_MAP[from];
    const dests = getChineseCheckersDestinations(state.board, from);
    for (const to of dests) {
      const hTo = CC_HOLE_MAP[to];
      // Player 2 wants larger r (South: +5..+8); Player 1 wants smaller r (North: -5..-8)
      const forwardGain = p === 2 ? hTo.r - hFrom.r : hFrom.r - hTo.r;
      const centerBonus = Math.abs(hFrom.x) - Math.abs(hTo.x);
      // Avoid moving marbles already deep inside target triangle backward
      const leavingGoalPenalty =
        (p === 2 && hFrom.zone === 'south' && hTo.zone !== 'south') ||
        (p === 1 && hFrom.zone === 'north' && hTo.zone !== 'north')
          ? -30
          : 0;
      const score = forwardGain * 14 + centerBonus * 0.12 + leavingGoalPenalty + Math.random() * 1.5;
      if (score > bestScore) {
        bestScore = score;
        best = { from, to };
      }
    }
  }
  return best;
}
