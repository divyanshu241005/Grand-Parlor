export type LudoPlayer = 1 | 2;

export interface LudoState {
  // Each player has 4 tokens.
  // -1 = in base yard
  // 0..50 = steps along main track relative to player start
  // 51..55 = home stretch column
  // 56 = reached home center!
  tokens: { 1: number[]; 2: number[] };
  turn: LudoPlayer;
  dice: number | null;
  phase: 'roll' | 'move';
  winner: LudoPlayer | null;
  statusText: string;
}

export const SAFE_GLOBAL_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

export function createInitialLudoState(): LudoState {
  return {
    tokens: { 1: [-1, -1, -1, -1], 2: [-1, -1, -1, -1] },
    turn: 1,
    dice: null,
    phase: 'roll',
    winner: null,
    statusText: 'Ruby to roll the die',
  };
}

export function tokenToGlobalTrack(player: LudoPlayer, progress: number): number | null {
  if (progress < 0 || progress > 50) return null;
  const offset = player === 1 ? 0 : 26;
  return (progress + offset) % 52;
}

export function getLudoMovableTokens(state: LudoState): number[] {
  if (state.phase !== 'move' || state.dice === null || state.winner) return [];
  const d = state.dice;
  const list: number[] = [];
  state.tokens[state.turn].forEach((pos, idx) => {
    if (pos === -1 && d === 6) list.push(idx);
    else if (pos >= 0 && pos + d <= 56) list.push(idx);
  });
  return list;
}

export function rollLudoDice(state: LudoState, forcedRoll?: number): LudoState {
  if (state.phase !== 'roll' || state.winner) return state;
  const dice = forcedRoll ?? Math.floor(Math.random() * 6) + 1;
  const temp: LudoState = { ...state, dice, phase: 'move' };
  const movable = getLudoMovableTokens(temp);
  const label = state.turn === 1 ? 'Ruby' : 'Sapphire';
  if (movable.length === 0) {
    const next: LudoPlayer = state.turn === 1 ? 2 : 1;
    return {
      ...state,
      dice,
      turn: next,
      phase: 'roll',
      statusText: `${label} rolled ${dice} (no moves) — ${next === 1 ? 'Ruby' : 'Sapphire'} rolls`,
    };
  }
  return {
    ...temp,
    statusText: `${label} rolled ${dice} — choose a token`,
  };
}

export function moveLudoToken(state: LudoState, tokenIdx: number): LudoState {
  if (state.phase !== 'move' || state.dice === null || state.winner) return state;
  const movable = getLudoMovableTokens(state);
  if (!movable.includes(tokenIdx)) return state;

  const p = state.turn;
  const opp: LudoPlayer = p === 1 ? 2 : 1;
  const d = state.dice;
  const tokens = { 1: [...state.tokens[1]], 2: [...state.tokens[2]] };
  const cur = tokens[p][tokenIdx];
  const nextPos = cur === -1 ? 0 : cur + d;
  tokens[p][tokenIdx] = nextPos;

  let captured = false;
  const landedGlobal = tokenToGlobalTrack(p, nextPos);
  if (landedGlobal !== null && !SAFE_GLOBAL_INDICES.has(landedGlobal)) {
    tokens[opp] = tokens[opp].map((oppPos) => {
      if (tokenToGlobalTrack(opp, oppPos) === landedGlobal) {
        captured = true;
        return -1;
      }
      return oppPos;
    });
  }

  const reachedHome = nextPos === 56;
  const winner: LudoPlayer | null = tokens[p].every((v) => v === 56) ? p : null;
  const extraTurn = !winner && (d === 6 || captured || reachedHome);
  const nextTurn: LudoPlayer = extraTurn ? p : opp;
  const pName = p === 1 ? 'Ruby' : 'Sapphire';
  const nextName = nextTurn === 1 ? 'Ruby' : 'Sapphire';

  let statusText = `${nextName} to roll`;
  if (winner) statusText = `${pName} brought all 4 tokens home!`;
  else if (captured) statusText = `${pName} captured a rival pawn — bonus roll!`;
  else if (reachedHome) statusText = `${pName} reached home — bonus roll!`;
  else if (d === 6) statusText = `${pName} rolled 6 — bonus roll!`;

  return {
    tokens,
    turn: nextTurn,
    dice: d,
    phase: 'roll',
    winner,
    statusText,
  };
}

export function chooseLudoAIToken(state: LudoState): number {
  const movable = getLudoMovableTokens(state);
  if (movable.length === 0) return -1;
  const p = state.turn;
  const opp: LudoPlayer = p === 1 ? 2 : 1;
  const d = state.dice ?? 1;

  let bestIdx = movable[0];
  let bestScore = -Infinity;
  for (const idx of movable) {
    const cur = state.tokens[p][idx];
    const nextPos = cur === -1 ? 0 : cur + d;
    let score = nextPos;
    if (cur === -1) score += 40; // deploy from yard
    if (nextPos === 56) score += 100; // reach home
    const g = tokenToGlobalTrack(p, nextPos);
    if (g !== null && SAFE_GLOBAL_INDICES.has(g)) score += 25;
    if (g !== null && !SAFE_GLOBAL_INDICES.has(g)) {
      if (state.tokens[opp].some((op) => tokenToGlobalTrack(opp, op) === g)) {
        score += 80; // capture!
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  }
  return bestIdx;
}
