export type DotsPlayer = 1 | 2;

export interface DotsAndBoxesState {
  size: number; // number of boxes per side (4 => 5x5 dots)
  hEdges: (DotsPlayer | null)[][]; // (size+1) x size
  vEdges: (DotsPlayer | null)[][]; // size x (size+1)
  boxes: (DotsPlayer | null)[][];  // size x size
  scores: { 1: number; 2: number };
  turn: DotsPlayer;
  winner: DotsPlayer | 'draw' | null;
  lastEdge: { orientation: 'h' | 'v'; r: number; c: number } | null;
}

export interface DotsEdgeMove {
  orientation: 'h' | 'v';
  r: number;
  c: number;
}

export function createInitialDotsState(size = 4): DotsAndBoxesState {
  return {
    size,
    hEdges: Array.from({ length: size + 1 }, () => Array<DotsPlayer | null>(size).fill(null)),
    vEdges: Array.from({ length: size }, () => Array<DotsPlayer | null>(size + 1).fill(null)),
    boxes: Array.from({ length: size }, () => Array<DotsPlayer | null>(size).fill(null)),
    scores: { 1: 0, 2: 0 },
    turn: 1,
    winner: null,
    lastEdge: null,
  };
}

function countBoxSides(
  hEdges: (DotsPlayer | null)[][],
  vEdges: (DotsPlayer | null)[][],
  r: number,
  c: number
): number {
  let count = 0;
  if (hEdges[r][c] !== null) count++;
  if (hEdges[r + 1][c] !== null) count++;
  if (vEdges[r][c] !== null) count++;
  if (vEdges[r][c + 1] !== null) count++;
  return count;
}

export function applyDotsMove(state: DotsAndBoxesState, move: DotsEdgeMove): DotsAndBoxesState {
  if (state.winner) return state;
  const hEdges = state.hEdges.map((row) => [...row]);
  const vEdges = state.vEdges.map((row) => [...row]);
  const boxes = state.boxes.map((row) => [...row]);

  if (move.orientation === 'h') {
    if (hEdges[move.r]?.[move.c] !== null) return state;
    hEdges[move.r][move.c] = state.turn;
  } else {
    if (vEdges[move.r]?.[move.c] !== null) return state;
    vEdges[move.r][move.c] = state.turn;
  }

  let captured = 0;
  for (let r = 0; r < state.size; r++) {
    for (let c = 0; c < state.size; c++) {
      if (boxes[r][c] === null && countBoxSides(hEdges, vEdges, r, c) === 4) {
        boxes[r][c] = state.turn;
        captured++;
      }
    }
  }

  const scores = { ...state.scores };
  scores[state.turn] += captured;
  const totalBoxes = state.size * state.size;
  const filled = scores[1] + scores[2];
  let winner: DotsPlayer | 'draw' | null = null;
  if (filled === totalBoxes) {
    winner = scores[1] > scores[2] ? 1 : scores[2] > scores[1] ? 2 : 'draw';
  }

  return {
    ...state,
    hEdges,
    vEdges,
    boxes,
    scores,
    turn: captured > 0 ? state.turn : state.turn === 1 ? 2 : 1,
    winner,
    lastEdge: move,
  };
}

export function getDotsAvailableMoves(state: DotsAndBoxesState): DotsEdgeMove[] {
  const moves: DotsEdgeMove[] = [];
  for (let r = 0; r <= state.size; r++) {
    for (let c = 0; c < state.size; c++) {
      if (state.hEdges[r][c] === null) moves.push({ orientation: 'h', r, c });
    }
  }
  for (let r = 0; r < state.size; r++) {
    for (let c = 0; c <= state.size; c++) {
      if (state.vEdges[r][c] === null) moves.push({ orientation: 'v', r, c });
    }
  }
  return moves;
}

export function chooseDotsAIMove(state: DotsAndBoxesState): DotsEdgeMove | null {
  const moves = getDotsAvailableMoves(state);
  if (moves.length === 0) return null;

  // 1. Prioritize any edge that completes a box
  for (const m of moves) {
    const next = applyDotsMove(state, m);
    if (next.scores[state.turn] > state.scores[state.turn]) {
      return m;
    }
  }

  // 2. Pick safe moves that do NOT create a 3-sided box for opponent
  const safeMoves: DotsEdgeMove[] = [];
  for (const m of moves) {
    const next = applyDotsMove(state, m);
    let givesAway = false;
    for (let r = 0; r < state.size; r++) {
      for (let c = 0; c < state.size; c++) {
        if (next.boxes[r][c] === null && countBoxSides(next.hEdges, next.vEdges, r, c) === 3) {
          givesAway = true;
          break;
        }
      }
      if (givesAway) break;
    }
    if (!givesAway) safeMoves.push(m);
  }

  const pool = safeMoves.length > 0 ? safeMoves : moves;
  return pool[Math.floor(Math.random() * pool.length)];
}
