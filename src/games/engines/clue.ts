export const CLUE_SUSPECTS = [
  'Miss Scarlet',
  'Col. Mustard',
  'Mrs. White',
  'Mr. Green',
  'Mrs. Peacock',
  'Prof. Plum',
] as const;

export const CLUE_WEAPONS = [
  'Candlestick',
  'Dagger',
  'Lead Pipe',
  'Revolver',
  'Rope',
  'Wrench',
] as const;

export const CLUE_ROOMS = [
  'Study',
  'Hall',
  'Lounge',
  'Dining Room',
  'Kitchen',
  'Ballroom',
  'Conservatory',
  'Billiard Room',
  'Library',
] as const;

export type CluePlayerId = 1 | 2;

export interface ClueEnvelope {
  suspect: string;
  weapon: string;
  room: string;
}

export interface ClueSuggestionRecord {
  by: CluePlayerId;
  suspect: string;
  weapon: string;
  room: string;
  refutedBy: CluePlayerId | null;
  revealedCard?: string; // Visible only to suggester
}

export interface ClueState {
  envelope: ClueEnvelope;
  hands: { 1: string[]; 2: string[] };
  positions: { 1: string; 2: string };
  turn: CluePlayerId;
  seenBy: { 1: string[]; 2: string[] }; // Known eliminated cards
  notebookNotes: Record<string, 'eliminated' | 'maybe' | 'none'>;
  history: ClueSuggestionRecord[];
  winner: CluePlayerId | null;
  statusText: string;
}

function seededShuffle<T>(arr: readonly T[], seed: number): T[] {
  const copy = [...arr];
  let s = seed;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createInitialClueState(seed = Date.now()): ClueState {
  const suspects = seededShuffle(CLUE_SUSPECTS, seed);
  const weapons = seededShuffle(CLUE_WEAPONS, seed + 17);
  const rooms = seededShuffle(CLUE_ROOMS, seed + 53);

  const envelope: ClueEnvelope = {
    suspect: suspects[0],
    weapon: weapons[0],
    room: rooms[0],
  };

  const remaining = seededShuffle(
    [...suspects.slice(1), ...weapons.slice(1), ...rooms.slice(1)],
    seed + 97
  );
  const half = Math.ceil(remaining.length / 2);
  const hand1 = remaining.slice(0, half);
  const hand2 = remaining.slice(half);

  const notebookNotes: Record<string, 'eliminated' | 'maybe' | 'none'> = {};
  for (const card of hand1) notebookNotes[card] = 'eliminated';

  return {
    envelope,
    hands: { 1: hand1, 2: hand2 },
    positions: { 1: 'Hall', 2: 'Lounge' },
    turn: 1,
    seenBy: { 1: [...hand1], 2: [...hand2] },
    notebookNotes,
    history: [],
    winner: null,
    statusText: 'Select a room and make a Suggestion, or make your final Accusation.',
  };
}

export function makeClueSuggestion(
  state: ClueState,
  suspect: string,
  weapon: string,
  room: string
): ClueState {
  if (state.winner) return state;
  const p = state.turn;
  const opp: CluePlayerId = p === 1 ? 2 : 1;
  const oppHand = state.hands[opp];
  const matches = [suspect, weapon, room].filter((c) => oppHand.includes(c));
  const revealedCard = matches.length > 0 ? matches[0] : undefined;

  const seenBy = {
    1: [...state.seenBy[1]],
    2: [...state.seenBy[2]],
  };
  const notebookNotes = { ...state.notebookNotes };
  if (revealedCard && !seenBy[p].includes(revealedCard)) {
    seenBy[p].push(revealedCard);
    if (p === 1) notebookNotes[revealedCard] = 'eliminated';
  }

  const record: ClueSuggestionRecord = {
    by: p,
    suspect,
    weapon,
    room,
    refutedBy: revealedCard ? opp : null,
    revealedCard,
  };

  const actor = p === 1 ? 'You' : 'Detective AI';
  const statusText = revealedCard
    ? p === 1
      ? `Rival refuted your theory by showing "${revealedCard}".`
      : `You refuted Detective AI's theory in the ${room}.`
    : `${actor} suggested ${suspect} with the ${weapon} in the ${room} — NO ONE could refute!`;

  return {
    ...state,
    positions: { ...state.positions, [p]: room },
    turn: opp,
    seenBy,
    notebookNotes,
    history: [record, ...state.history].slice(0, 14),
    statusText,
  };
}

export function makeClueAccusation(
  state: ClueState,
  suspect: string,
  weapon: string,
  room: string
): ClueState {
  if (state.winner) return state;
  const p = state.turn;
  const opp: CluePlayerId = p === 1 ? 2 : 1;
  const correct =
    state.envelope.suspect === suspect &&
    state.envelope.weapon === weapon &&
    state.envelope.room === room;

  if (correct) {
    return {
      ...state,
      winner: p,
      statusText: `${p === 1 ? 'You' : 'Detective AI'} solved the mystery! (${suspect}, ${weapon}, ${room})`,
    };
  }
  return {
    ...state,
    winner: opp,
    statusText: `${p === 1 ? 'Your' : "Detective AI's"} accusation was wrong! The truth was ${state.envelope.suspect} with the ${state.envelope.weapon} in the ${state.envelope.room}.`,
  };
}

export function toggleNotebookEntry(state: ClueState, card: string): ClueState {
  const cur = state.notebookNotes[card] ?? 'none';
  const next = cur === 'none' ? 'eliminated' : cur === 'eliminated' ? 'maybe' : 'none';
  return {
    ...state,
    notebookNotes: { ...state.notebookNotes, [card]: next },
  };
}

export function stepClueAI(state: ClueState): ClueState {
  if (state.winner || state.turn !== 2) return state;
  const unknownSuspects = CLUE_SUSPECTS.filter((s) => !state.seenBy[2].includes(s));
  const unknownWeapons = CLUE_WEAPONS.filter((w) => !state.seenBy[2].includes(w));
  const unknownRooms = CLUE_ROOMS.filter((r) => !state.seenBy[2].includes(r));

  if (unknownSuspects.length === 1 && unknownWeapons.length === 1 && unknownRooms.length === 1) {
    return makeClueAccusation(state, unknownSuspects[0], unknownWeapons[0], unknownRooms[0]);
  }

  const s = unknownSuspects[Math.floor(Math.random() * unknownSuspects.length)] ?? CLUE_SUSPECTS[0];
  const w = unknownWeapons[Math.floor(Math.random() * unknownWeapons.length)] ?? CLUE_WEAPONS[0];
  const r = unknownRooms[Math.floor(Math.random() * unknownRooms.length)] ?? CLUE_ROOMS[0];
  return makeClueSuggestion(state, s, w, r);
}
