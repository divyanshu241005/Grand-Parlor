export type ConnectDisc = 1 | 2;

export interface FourInRowState {
  grid: (ConnectDisc | null)[][]; // 6 rows x 7 cols
  turn: ConnectDisc;
  winner: ConnectDisc | 'draw' | null;
  winningCells: [number, number][];
  lastMove: [number, number] | null;
}

export function createInitialFourInRowState(): FourInRowState {
  return {
    grid: Array.from({ length: 6 }, () => Array<ConnectDisc | null>(7).fill(null)),
    turn: 1,
    winner: null,
    winningCells: [],
    lastMove: null,
  };
}

export function getDropRow(grid: (ConnectDisc | null)[][], col: number): number {
  for (let r = 5; r >= 0; r--) {
    if (grid[r][col] === null) return r;
  }
  return -1;
}

export function findWinningLine(grid: (ConnectDisc | null)[][], player: ConnectDisc): [number, number][] {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 7; c++) {
      if (grid[r][c] !== player) continue;
      for (const [dr, dc] of dirs) {
        const line: [number, number][] = [[r, c]];
        for (let step = 1; step < 4; step++) {
          const nr = r + dr * step, nc = c + dc * step;
          if (nr < 0 || nr >= 6 || nc < 0 || nc >= 7 || grid[nr][nc] !== player) break;
          line.push([nr, nc]);
        }
        if (line.length === 4) return line;
      }
    }
  }
  return [];
}

export function applyFourInRowMove(state: FourInRowState, col: number): FourInRowState {
  if (state.winner || col < 0 || col > 6) return state;
  const row = getDropRow(state.grid, col);
  if (row === -1) return state;

  const grid = state.grid.map((r) => [...r]);
  grid[row][col] = state.turn;
  const winLine = findWinningLine(grid, state.turn);
  const isFull = grid[0].every((cell) => cell !== null);

  return {
    grid,
    turn: state.turn === 1 ? 2 : 1,
    winner: winLine.length === 4 ? state.turn : isFull ? 'draw' : null,
    winningCells: winLine,
    lastMove: [row, col],
  };
}

function scoreWindow(cells: (ConnectDisc | null)[], ai: ConnectDisc): number {
  const opp: ConnectDisc = ai === 1 ? 2 : 1;
  const aiCount = cells.filter((c) => c === ai).length;
  const oppCount = cells.filter((c) => c === opp).length;
  const empty = cells.filter((c) => c === null).length;
  if (aiCount === 4) return 1000;
  if (aiCount === 3 && empty === 1) return 12;
  if (aiCount === 2 && empty === 2) return 3;
  if (oppCount === 3 && empty === 1) return -18;
  return 0;
}

function evaluateGrid(grid: (ConnectDisc | null)[][], ai: ConnectDisc): number {
  let score = 0;
  for (let r = 0; r < 6; r++) {
    if (grid[r][3] === ai) score += 4;
  }
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 7; c++) {
      for (const [dr, dc] of dirs) {
        if (r + 3 * dr < 0 || r + 3 * dr >= 6 || c + 3 * dc < 0 || c + 3 * dc >= 7) continue;
        score += scoreWindow(
          [grid[r][c], grid[r + dr][c + dc], grid[r + 2 * dr][c + 2 * dc], grid[r + 3 * dr][c + 3 * dc]],
          ai
        );
      }
    }
  }
  return score;
}

export function chooseFourInRowAIMove(state: FourInRowState): number {
  const validCols = [3, 2, 4, 1, 5, 0, 6].filter((c) => getDropRow(state.grid, c) !== -1);
  if (validCols.length === 0) return -1;
  const ai = state.turn;
  const opp: ConnectDisc = ai === 1 ? 2 : 1;

  // Immediate win check
  for (const col of validCols) {
    const next = applyFourInRowMove(state, col);
    if (next.winner === ai) return col;
  }
  // Immediate block check
  for (const col of validCols) {
    const oppTry = applyFourInRowMove({ ...state, turn: opp }, col);
    if (oppTry.winner === opp) return col;
  }

  let bestCol = validCols[0];
  let bestScore = -Infinity;
  for (const col of validCols) {
    const next = applyFourInRowMove(state, col);
    // Avoid gifting opponent a winning move right above
    let worstReply = 0;
    for (const rCol of [3, 2, 4, 1, 5, 0, 6]) {
      if (getDropRow(next.grid, rCol) === -1) continue;
      const oppReply = applyFourInRowMove(next, rCol);
      if (oppReply.winner === opp) {
        worstReply = -500;
        break;
      }
    }
    const val = evaluateGrid(next.grid, ai) + worstReply + Math.random() * 1.5;
    if (val > bestScore) {
      bestScore = val;
      bestCol = col;
    }
  }
  return bestCol;
}
