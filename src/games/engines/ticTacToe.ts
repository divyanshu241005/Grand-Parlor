export type Mark = 'X' | 'O';

export interface TicTacToeState {
  size: 3 | 4;
  cells: (Mark | null)[];
  turn: Mark;
  winner: Mark | 'draw' | null;
  winningLine: number[];
}

export function createInitialTicTacToeState(size: 3 | 4 = 3): TicTacToeState {
  return {
    size,
    cells: Array(size * size).fill(null),
    turn: 'X',
    winner: null,
    winningLine: [],
  };
}

function getLines(size: 3 | 4): number[][] {
  const lines: number[][] = [];
  for (let r = 0; r < size; r++) {
    lines.push(Array.from({ length: size }, (_, c) => r * size + c));
  }
  for (let c = 0; c < size; c++) {
    lines.push(Array.from({ length: size }, (_, r) => r * size + c));
  }
  lines.push(Array.from({ length: size }, (_, i) => i * size + i));
  lines.push(Array.from({ length: size }, (_, i) => i * size + (size - 1 - i)));
  return lines;
}

export function applyTicTacToeMove(state: TicTacToeState, index: number): TicTacToeState {
  if (state.winner || state.cells[index] !== null) return state;
  const cells = [...state.cells];
  cells[index] = state.turn;
  const lines = getLines(state.size);
  for (const line of lines) {
    if (line.every((idx) => cells[idx] === state.turn)) {
      return {
        ...state,
        cells,
        winner: state.turn,
        winningLine: line,
        turn: state.turn === 'X' ? 'O' : 'X',
      };
    }
  }
  const isDraw = cells.every((c) => c !== null);
  return {
    ...state,
    cells,
    winner: isDraw ? 'draw' : null,
    winningLine: [],
    turn: state.turn === 'X' ? 'O' : 'X',
  };
}

function minimax3(cells: (Mark | null)[], turn: Mark, ai: Mark, depth: number): number {
  const lines = getLines(3);
  const opp: Mark = ai === 'X' ? 'O' : 'X';
  for (const line of lines) {
    if (line.every((i) => cells[i] === ai)) return 10 - depth;
    if (line.every((i) => cells[i] === opp)) return depth - 10;
  }
  if (cells.every((c) => c !== null)) return 0;

  if (turn === ai) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (cells[i] !== null) continue;
      cells[i] = turn;
      best = Math.max(best, minimax3(cells, opp, ai, depth + 1));
      cells[i] = null;
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (cells[i] !== null) continue;
      cells[i] = turn;
      best = Math.min(best, minimax3(cells, ai, ai, depth + 1));
      cells[i] = null;
    }
    return best;
  }
}

export function chooseTicTacToeAIMove(state: TicTacToeState, difficulty: 'hard' | 'casual' = 'hard'): number {
  const open = state.cells.map((c, i) => (c === null ? i : -1)).filter((i) => i !== -1);
  if (open.length === 0) return -1;
  if (difficulty === 'casual' && Math.random() < 0.35) {
    return open[Math.floor(Math.random() * open.length)];
  }
  const ai = state.turn;
  const opp: Mark = ai === 'X' ? 'O' : 'X';

  // Immediate win or block
  for (const idx of open) {
    if (applyTicTacToeMove(state, idx).winner === ai) return idx;
  }
  for (const idx of open) {
    if (applyTicTacToeMove({ ...state, turn: opp }, idx).winner === opp) return idx;
  }

  if (state.size === 3) {
    let bestMove = open[0];
    let bestScore = -Infinity;
    const copy = [...state.cells];
    for (const idx of open) {
      copy[idx] = ai;
      const sc = minimax3(copy, opp, ai, 0);
      copy[idx] = null;
      if (sc > bestScore) {
        bestScore = sc;
        bestMove = idx;
      }
    }
    return bestMove;
  }

  // 4x4 heuristic: center preference
  const centers = [5, 6, 9, 10].filter((i) => state.cells[i] === null);
  if (centers.length > 0) return centers[Math.floor(Math.random() * centers.length)];
  return open[Math.floor(Math.random() * open.length)];
}
