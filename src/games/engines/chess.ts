export type ChessColor = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface ChessPiece {
  color: ChessColor;
  type: PieceType;
}

export interface ChessMove {
  from: [number, number];
  to: [number, number];
  promotion?: PieceType;
  isCastle?: 'kingside' | 'queenside';
  isEnPassant?: boolean;
  captured?: PieceType;
  notation: string;
}

export interface ChessState {
  board: (ChessPiece | null)[][];
  turn: ChessColor;
  castling: { wK: boolean; wQ: boolean; bK: boolean; bQ: boolean };
  enPassant: [number, number] | null;
  history: string[];
  winner: ChessColor | 'draw' | null;
  statusText: string;
  inCheck: boolean;
  lastMove: { from: [number, number]; to: [number, number] } | null;
}

const FILES = 'abcdefgh';
const PIECE_VALUE: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

export function createInitialChessState(): ChessState {
  const emptyRow = () => Array<ChessPiece | null>(8).fill(null);
  const back: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board: (ChessPiece | null)[][] = [
    back.map((t) => ({ color: 'b', type: t })),
    Array.from({ length: 8 }, () => ({ color: 'b', type: 'p' as PieceType })),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    Array.from({ length: 8 }, () => ({ color: 'w', type: 'p' as PieceType })),
    back.map((t) => ({ color: 'w', type: t })),
  ];
  return {
    board,
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null,
    history: [],
    winner: null,
    statusText: 'White to move',
    inCheck: false,
    lastMove: null,
  };
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function cloneBoard(board: (ChessPiece | null)[][]): (ChessPiece | null)[][] {
  return board.map((row) => row.map((p) => (p ? { ...p } : null)));
}

export function isSquareAttacked(
  board: (ChessPiece | null)[][],
  r: number,
  c: number,
  byColor: ChessColor
): boolean {
  // Pawn attacks
  const pawnDir = byColor === 'w' ? 1 : -1;
  for (const dc of [-1, 1]) {
    const pr = r + pawnDir;
    const pc = c + dc;
    if (inBounds(pr, pc) && board[pr][pc]?.color === byColor && board[pr][pc]?.type === 'p') {
      return true;
    }
  }
  // Knight
  const kn = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of kn) {
    const nr = r + dr, nc = c + dc;
    if (inBounds(nr, nc) && board[nr][nc]?.color === byColor && board[nr][nc]?.type === 'n') {
      return true;
    }
  }
  // King
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && board[nr][nc]?.color === byColor && board[nr][nc]?.type === 'k') {
        return true;
      }
    }
  }
  // Rook / Queen
  for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    let nr = r + dr, nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      nr += dr; nc += dc;
    }
  }
  // Bishop / Queen
  for (const [dr, dc] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    let nr = r + dr, nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      nr += dr; nc += dc;
    }
  }
  return false;
}

function findKing(board: (ChessPiece | null)[][], color: ChessColor): [number, number] | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.color === color && board[r][c]?.type === 'k') {
        return [r, c];
      }
    }
  }
  return null;
}

export function isInCheck(board: (ChessPiece | null)[][], color: ChessColor): boolean {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king[0], king[1], color === 'w' ? 'b' : 'w');
}

function formatNotation(
  piece: ChessPiece,
  from: [number, number],
  to: [number, number],
  captured?: PieceType,
  isCastle?: 'kingside' | 'queenside',
  promotion?: PieceType
): string {
  if (isCastle === 'kingside') return 'O-O';
  if (isCastle === 'queenside') return 'O-O-O';
  const sq = `${FILES[to[1]]}${8 - to[0]}`;
  const cap = captured ? 'x' : '';
  const pChar = piece.type === 'p' ? (captured ? FILES[from[1]] : '') : piece.type.toUpperCase();
  const promo = promotion ? `=${promotion.toUpperCase()}` : '';
  return `${pChar}${cap}${sq}${promo}`;
}

function generatePseudoMoves(state: ChessState, r: number, c: number): ChessMove[] {
  const piece = state.board[r][c];
  if (!piece || piece.color !== state.turn) return [];
  const moves: ChessMove[] = [];
  const enemy: ChessColor = piece.color === 'w' ? 'b' : 'w';

  const pushMove = (
    tr: number,
    tc: number,
    extra: Partial<ChessMove> = {}
  ) => {
    const cap = extra.captured ?? state.board[tr][tc]?.type;
    moves.push({
      from: [r, c],
      to: [tr, tc],
      captured: cap,
      ...extra,
      notation: formatNotation(piece, [r, c], [tr, tc], cap, extra.isCastle, extra.promotion),
    });
  };

  if (piece.type === 'p') {
    const dir = piece.color === 'w' ? -1 : 1;
    const startRow = piece.color === 'w' ? 6 : 1;
    const promoRow = piece.color === 'w' ? 0 : 7;
    if (inBounds(r + dir, c) && !state.board[r + dir][c]) {
      if (r + dir === promoRow) {
        pushMove(r + dir, c, { promotion: 'q' });
      } else {
        pushMove(r + dir, c);
        if (r === startRow && !state.board[r + 2 * dir][c]) {
          pushMove(r + 2 * dir, c);
        }
      }
    }
    for (const dc of [-1, 1]) {
      const tr = r + dir, tc = c + dc;
      if (!inBounds(tr, tc)) continue;
      const target = state.board[tr][tc];
      if (target && target.color === enemy) {
        if (tr === promoRow) {
          pushMove(tr, tc, { promotion: 'q' });
        } else {
          pushMove(tr, tc);
        }
      } else if (state.enPassant && state.enPassant[0] === tr && state.enPassant[1] === tc) {
        pushMove(tr, tc, { isEnPassant: true, captured: 'p' });
      }
    }
  } else if (piece.type === 'n') {
    for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
      const tr = r + dr, tc = c + dc;
      if (inBounds(tr, tc) && state.board[tr][tc]?.color !== piece.color) {
        pushMove(tr, tc);
      }
    }
  } else if (piece.type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const tr = r + dr, tc = c + dc;
        if (inBounds(tr, tc) && state.board[tr][tc]?.color !== piece.color) {
          pushMove(tr, tc);
        }
      }
    }
    // Castling
    const homeRow = piece.color === 'w' ? 7 : 0;
    if (r === homeRow && c === 4 && !isSquareAttacked(state.board, homeRow, 4, enemy)) {
      const canK = piece.color === 'w' ? state.castling.wK : state.castling.bK;
      const canQ = piece.color === 'w' ? state.castling.wQ : state.castling.bQ;
      if (
        canK &&
        !state.board[homeRow][5] &&
        !state.board[homeRow][6] &&
        state.board[homeRow][7]?.type === 'r' &&
        state.board[homeRow][7]?.color === piece.color &&
        !isSquareAttacked(state.board, homeRow, 5, enemy) &&
        !isSquareAttacked(state.board, homeRow, 6, enemy)
      ) {
        pushMove(homeRow, 6, { isCastle: 'kingside' });
      }
      if (
        canQ &&
        !state.board[homeRow][1] &&
        !state.board[homeRow][2] &&
        !state.board[homeRow][3] &&
        state.board[homeRow][0]?.type === 'r' &&
        state.board[homeRow][0]?.color === piece.color &&
        !isSquareAttacked(state.board, homeRow, 3, enemy) &&
        !isSquareAttacked(state.board, homeRow, 2, enemy)
      ) {
        pushMove(homeRow, 2, { isCastle: 'queenside' });
      }
    }
  } else {
    const dirs: [number, number][] = [];
    if (piece.type === 'r' || piece.type === 'q') dirs.push([1, 0], [-1, 0], [0, 1], [0, -1]);
    if (piece.type === 'b' || piece.type === 'q') dirs.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
    for (const [dr, dc] of dirs) {
      let tr = r + dr, tc = c + dc;
      while (inBounds(tr, tc)) {
        const target = state.board[tr][tc];
        if (!target) {
          pushMove(tr, tc);
        } else {
          if (target.color === enemy) pushMove(tr, tc);
          break;
        }
        tr += dr; tc += dc;
      }
    }
  }
  return moves;
}

function applyRawMove(board: (ChessPiece | null)[][], move: ChessMove): (ChessPiece | null)[][] {
  const next = cloneBoard(board);
  const [fr, fc] = move.from;
  const [tr, tc] = move.to;
  const piece = next[fr][fc];
  if (!piece) return next;
  next[fr][fc] = null;
  if (move.isEnPassant) {
    next[fr][tc] = null;
  }
  if (move.isCastle === 'kingside') {
    next[tr][5] = next[tr][7];
    next[tr][7] = null;
  } else if (move.isCastle === 'queenside') {
    next[tr][3] = next[tr][0];
    next[tr][0] = null;
  }
  next[tr][tc] = move.promotion ? { color: piece.color, type: move.promotion } : piece;
  return next;
}

export function getLegalChessMoves(state: ChessState, from?: [number, number]): ChessMove[] {
  if (state.winner) return [];
  const all: ChessMove[] = [];
  const startR = from ? from[0] : 0;
  const endR = from ? from[0] : 7;
  const startC = from ? from[1] : 0;
  const endC = from ? from[1] : 7;

  for (let r = startR; r <= endR; r++) {
    for (let c = startC; c <= endC; c++) {
      const pseudo = generatePseudoMoves(state, r, c);
      for (const m of pseudo) {
        const nextBoard = applyRawMove(state.board, m);
        if (!isInCheck(nextBoard, state.turn)) {
          all.push(m);
        }
      }
    }
  }
  return all;
}

export function applyChessMove(state: ChessState, move: ChessMove): ChessState {
  const [fr, fc] = move.from;
  const [tr, tc] = move.to;
  const piece = state.board[fr][fc];
  if (!piece) return state;

  const nextBoard = applyRawMove(state.board, move);
  const nextCastling = { ...state.castling };
  if (piece.type === 'k') {
    if (piece.color === 'w') { nextCastling.wK = false; nextCastling.wQ = false; }
    else { nextCastling.bK = false; nextCastling.bQ = false; }
  }
  if (fr === 7 && fc === 0) nextCastling.wQ = false;
  if (fr === 7 && fc === 7) nextCastling.wK = false;
  if (fr === 0 && fc === 0) nextCastling.bQ = false;
  if (fr === 0 && fc === 7) nextCastling.bK = false;
  if (tr === 7 && tc === 0) nextCastling.wQ = false;
  if (tr === 7 && tc === 7) nextCastling.wK = false;
  if (tr === 0 && tc === 0) nextCastling.bQ = false;
  if (tr === 0 && tc === 7) nextCastling.bK = false;

  const enPassant: [number, number] | null =
    piece.type === 'p' && Math.abs(tr - fr) === 2 ? [(fr + tr) / 2, fc] : null;

  const nextTurn: ChessColor = state.turn === 'w' ? 'b' : 'w';
  const checked = isInCheck(nextBoard, nextTurn);

  const tentative: ChessState = {
    board: nextBoard,
    turn: nextTurn,
    castling: nextCastling,
    enPassant,
    history: [...state.history, move.notation + (checked ? '+' : '')],
    winner: null,
    statusText: '',
    inCheck: checked,
    lastMove: { from: move.from, to: move.to },
  };

  const replyMoves = getLegalChessMoves(tentative);
  if (replyMoves.length === 0) {
    if (checked) {
      tentative.winner = state.turn;
      tentative.statusText = `Checkmate — ${state.turn === 'w' ? 'White' : 'Black'} wins`;
      tentative.history[tentative.history.length - 1] = move.notation + '#';
    } else {
      tentative.winner = 'draw';
      tentative.statusText = 'Stalemate — Draw';
    }
  } else {
    tentative.statusText = `${nextTurn === 'w' ? 'White' : 'Black'} to move${checked ? ' (Check)' : ''}`;
  }

  return tentative;
}

function evaluateBoard(board: (ChessPiece | null)[][]): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const centerBonus = (3.5 - Math.abs(3.5 - r)) * 4 + (3.5 - Math.abs(3.5 - c)) * 5;
      const val = PIECE_VALUE[p.type] + (p.type === 'k' ? 0 : centerBonus);
      score += p.color === 'b' ? val : -val;
    }
  }
  return score;
}

function minimax(state: ChessState, depth: number, alpha: number, beta: number, maximizing: boolean): number {
  if (depth === 0 || state.winner) {
    if (state.winner === 'b') return 50000 + depth;
    if (state.winner === 'w') return -50000 - depth;
    if (state.winner === 'draw') return 0;
    return evaluateBoard(state.board);
  }
  const moves = getLegalChessMoves(state);
  moves.sort((a, b) => (b.captured ? PIECE_VALUE[b.captured] : 0) - (a.captured ? PIECE_VALUE[a.captured] : 0));

  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      const val = minimax(applyChessMove(state, m), depth - 1, alpha, beta, false);
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      const val = minimax(applyChessMove(state, m), depth - 1, alpha, beta, true);
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function chooseChessAIMove(state: ChessState): ChessMove | null {
  const moves = getLegalChessMoves(state);
  if (moves.length === 0) return null;
  moves.sort((a, b) => (b.captured ? PIECE_VALUE[b.captured] : 0) - (a.captured ? PIECE_VALUE[a.captured] : 0));
  const maximizing = state.turn === 'b';
  let bestMove = moves[0];
  let bestVal = maximizing ? -Infinity : Infinity;
  for (const m of moves) {
    const val = minimax(applyChessMove(state, m), 1, -Infinity, Infinity, !maximizing);
    const jitter = (Math.random() - 0.5) * 4;
    if (maximizing ? val + jitter > bestVal : val + jitter < bestVal) {
      bestVal = val + jitter;
      bestMove = m;
    }
  }
  return bestMove;
}

export function getChessMaterialCount(board: (ChessPiece | null)[][]): { w: number; b: number } {
  const weights: Record<PieceType, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  let w = 0, b = 0;
  for (const row of board) {
    for (const p of row) {
      if (!p) continue;
      if (p.color === 'w') w += weights[p.type];
      else b += weights[p.type];
    }
  }
  return { w, b };
}
