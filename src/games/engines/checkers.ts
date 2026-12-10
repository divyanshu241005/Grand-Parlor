export type CheckersPlayer = 'red' | 'black';

export interface CheckersPiece {
  player: CheckersPlayer;
  king: boolean;
}

export interface CheckersMove {
  from: [number, number];
  to: [number, number];
  captured?: [number, number];
}

export interface CheckersState {
  board: (CheckersPiece | null)[][];
  turn: CheckersPlayer;
  mustContinueFrom: [number, number] | null;
  winner: CheckersPlayer | null;
  moveCount: number;
  statusText: string;
}

export function createInitialCheckersState(): CheckersState {
  const board: (CheckersPiece | null)[][] = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) board[r][c] = { player: 'black', king: false };
        else if (r > 4) board[r][c] = { player: 'red', king: false };
      }
    }
  }
  return {
    board,
    turn: 'red',
    mustContinueFrom: null,
    winner: null,
    moveCount: 0,
    statusText: 'Red to move',
  };
}

function getDirs(piece: CheckersPiece): [number, number][] {
  if (piece.king) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  return piece.player === 'red' ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function getCheckersLegalMoves(state: CheckersState): CheckersMove[] {
  if (state.winner) return [];
  const jumps: CheckersMove[] = [];
  const steps: CheckersMove[] = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (state.mustContinueFrom && (state.mustContinueFrom[0] !== r || state.mustContinueFrom[1] !== c)) {
        continue;
      }
      const piece = state.board[r][c];
      if (!piece || piece.player !== state.turn) continue;
      for (const [dr, dc] of getDirs(piece)) {
        const nr = r + dr, nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const adj = state.board[nr][nc];
        if (!adj && !state.mustContinueFrom) {
          steps.push({ from: [r, c], to: [nr, nc] });
        } else if (adj && adj.player !== piece.player) {
          const jr = r + 2 * dr, jc = c + 2 * dc;
          if (inBounds(jr, jc) && !state.board[jr][jc]) {
            jumps.push({ from: [r, c], to: [jr, jc], captured: [nr, nc] });
          }
        }
      }
    }
  }
  return jumps.length > 0 ? jumps : steps;
}

export function applyCheckersMove(state: CheckersState, move: CheckersMove): CheckersState {
  const nextBoard = state.board.map((row) => row.map((p) => (p ? { ...p } : null)));
  const [fr, fc] = move.from;
  const [tr, tc] = move.to;
  const piece = nextBoard[fr][fc];
  if (!piece) return state;

  nextBoard[fr][fc] = null;
  if (move.captured) {
    nextBoard[move.captured[0]][move.captured[1]] = null;
  }
  const justCrowned = !piece.king && ((piece.player === 'red' && tr === 0) || (piece.player === 'black' && tr === 7));
  if (justCrowned) piece.king = true;
  nextBoard[tr][tc] = piece;

  // Check for chain jumps
  if (move.captured && !justCrowned) {
    const chainCheck: CheckersState = {
      ...state,
      board: nextBoard,
      mustContinueFrom: [tr, tc],
    };
    const followJumps = getCheckersLegalMoves(chainCheck).filter((m) => Boolean(m.captured));
    if (followJumps.length > 0) {
      return {
        ...chainCheck,
        moveCount: state.moveCount + 1,
        statusText: `${state.turn === 'red' ? 'Red' : 'Black'} must continue jumping`,
      };
    }
  }

  const nextTurn: CheckersPlayer = state.turn === 'red' ? 'black' : 'red';
  const nextState: CheckersState = {
    board: nextBoard,
    turn: nextTurn,
    mustContinueFrom: null,
    winner: null,
    moveCount: state.moveCount + 1,
    statusText: `${nextTurn === 'red' ? 'Red' : 'Black'} to move`,
  };

  if (getCheckersLegalMoves(nextState).length === 0) {
    nextState.winner = state.turn;
    nextState.statusText = `${state.turn === 'red' ? 'Red' : 'Black'} wins the match`;
  }
  return nextState;
}

export function chooseCheckersAIMove(state: CheckersState): CheckersMove | null {
  const moves = getCheckersLegalMoves(state);
  if (moves.length === 0) return null;
  let best = moves[0];
  let bestScore = -Infinity;
  for (const m of moves) {
    const after = applyCheckersMove(state, m);
    let score = 0;
    if (after.winner === state.turn) score += 500;
    if (m.captured) score += 45;
    if (after.mustContinueFrom) score += 30;
    const piece = after.board[m.to[0]][m.to[1]];
    if (piece?.king) score += 20;
    score += (state.turn === 'black' ? m.to[0] : 7 - m.to[0]) * 2;
    score += Math.random() * 4;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

export function countCheckersPieces(board: (CheckersPiece | null)[][]): { red: number; black: number } {
  let red = 0, black = 0;
  for (const row of board) {
    for (const p of row) {
      if (p?.player === 'red') red++;
      else if (p?.player === 'black') black++;
    }
  }
  return { red, black };
}
