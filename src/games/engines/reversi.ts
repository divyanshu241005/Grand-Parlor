export type ReversiDisc = 'black' | 'white';

export interface ReversiState {
  board: (ReversiDisc | null)[][];
  turn: ReversiDisc;
  winner: ReversiDisc | 'draw' | null;
  lastMove: [number, number] | null;
  statusText: string;
}

const DIRS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

const POS_WEIGHTS = [
  [100, -25, 10, 5, 5, 10, -25, 100],
  [-25, -40, -2, -2, -2, -2, -40, -25],
  [10, -2, 6, 2, 2, 6, -2, 10],
  [5, -2, 2, 1, 1, 2, -2, 5],
  [5, -2, 2, 1, 1, 2, -2, 5],
  [10, -2, 6, 2, 2, 6, -2, 10],
  [-25, -40, -2, -2, -2, -2, -40, -25],
  [100, -25, 10, 5, 5, 10, -25, 100],
];

export function createInitialReversiState(): ReversiState {
  const board: (ReversiDisc | null)[][] = Array.from({ length: 8 }, () => Array(8).fill(null));
  board[3][3] = 'white';
  board[3][4] = 'black';
  board[4][3] = 'black';
  board[4][4] = 'white';
  return {
    board,
    turn: 'black',
    winner: null,
    lastMove: null,
    statusText: 'Black to move',
  };
}

export function getReversiFlips(
  board: (ReversiDisc | null)[][],
  r: number,
  c: number,
  player: ReversiDisc
): [number, number][] {
  if (board[r][c] !== null) return [];
  const opp: ReversiDisc = player === 'black' ? 'white' : 'black';
  const flips: [number, number][] = [];
  for (const [dr, dc] of DIRS) {
    const line: [number, number][] = [];
    let nr = r + dr, nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr][nc] === opp) {
      line.push([nr, nc]);
      nr += dr; nc += dc;
    }
    if (line.length > 0 && nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr][nc] === player) {
      flips.push(...line);
    }
  }
  return flips;
}

export function getReversiValidMoves(board: (ReversiDisc | null)[][], player: ReversiDisc): [number, number][] {
  const moves: [number, number][] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (getReversiFlips(board, r, c, player).length > 0) {
        moves.push([r, c]);
      }
    }
  }
  return moves;
}

export function countReversiDiscs(board: (ReversiDisc | null)[][]): { black: number; white: number } {
  let black = 0, white = 0;
  for (const row of board) {
    for (const cell of row) {
      if (cell === 'black') black++;
      else if (cell === 'white') white++;
    }
  }
  return { black, white };
}

export function applyReversiMove(state: ReversiState, r: number, c: number): ReversiState {
  if (state.winner) return state;
  const flips = getReversiFlips(state.board, r, c, state.turn);
  if (flips.length === 0) return state;

  const nextBoard = state.board.map((row) => [...row]);
  nextBoard[r][c] = state.turn;
  for (const [fr, fc] of flips) nextBoard[fr][fc] = state.turn;

  const opp: ReversiDisc = state.turn === 'black' ? 'white' : 'black';
  const oppMoves = getReversiValidMoves(nextBoard, opp);
  const myMoves = getReversiValidMoves(nextBoard, state.turn);

  if (oppMoves.length > 0) {
    return {
      board: nextBoard,
      turn: opp,
      winner: null,
      lastMove: [r, c],
      statusText: `${opp === 'black' ? 'Black' : 'White'} to move`,
    };
  }
  if (myMoves.length > 0) {
    return {
      board: nextBoard,
      turn: state.turn,
      winner: null,
      lastMove: [r, c],
      statusText: `${opp === 'black' ? 'Black' : 'White'} has no moves — ${state.turn === 'black' ? 'Black' : 'White'} plays again`,
    };
  }

  const { black, white } = countReversiDiscs(nextBoard);
  const winner: ReversiDisc | 'draw' = black > white ? 'black' : white > black ? 'white' : 'draw';
  return {
    board: nextBoard,
    turn: opp,
    winner,
    lastMove: [r, c],
    statusText: winner === 'draw' ? `Draw (${black}–${white})` : `${winner === 'black' ? 'Black' : 'White'} wins (${black}–${white})`,
  };
}

export function chooseReversiAIMove(state: ReversiState): [number, number] | null {
  const moves = getReversiValidMoves(state.board, state.turn);
  if (moves.length === 0) return null;
  let best = moves[0];
  let bestScore = -Infinity;
  for (const [r, c] of moves) {
    const flips = getReversiFlips(state.board, r, c, state.turn).length;
    const score = POS_WEIGHTS[r][c] + flips * 3 + Math.random() * 2;
    if (score > bestScore) {
      bestScore = score;
      best = [r, c];
    }
  }
  return best;
}
