export type MonopolyPlayerId = 1 | 2;

export interface MonopolySpace {
  id: number;
  name: string;
  shortName: string;
  type: 'go' | 'property' | 'railroad' | 'chance' | 'tax' | 'jail' | 'parking' | 'gotojail';
  group?: string;
  color?: string;
  price?: number;
  baseRent?: number;
  houseCost?: number;
}

export interface MonopolyPlayerState {
  id: MonopolyPlayerId;
  name: string;
  position: number;
  cash: number;
  inJail: boolean;
  jailTurns: number;
}

export interface MonopolyState {
  players: { 1: MonopolyPlayerState; 2: MonopolyPlayerState };
  owners: Record<number, MonopolyPlayerId>;
  houses: Record<number, number>; // 0..4 houses per property
  turn: MonopolyPlayerId;
  phase: 'roll' | 'decision'; // decision = buy/skip current unowned space
  lastDice: [number, number] | null;
  lastEvent: string;
  log: string[];
  winner: MonopolyPlayerId | null;
}

export const MONOPOLY_SPACES: MonopolySpace[] = [
  { id: 0, name: 'GO', shortName: 'GO +$200', type: 'go' },
  { id: 1, name: 'Mediterranean Ave', shortName: 'Med. Ave', type: 'property', group: 'brown', color: '#8B5A2B', price: 60, baseRent: 12, houseCost: 50 },
  { id: 2, name: 'Baltic Avenue', shortName: 'Baltic', type: 'property', group: 'brown', color: '#8B5A2B', price: 80, baseRent: 16, houseCost: 50 },
  { id: 3, name: 'Reading Railroad', shortName: 'Reading RR', type: 'railroad', group: 'rr', color: '#64748B', price: 200, baseRent: 50 },
  { id: 4, name: 'Oriental Avenue', shortName: 'Oriental', type: 'property', group: 'sky', color: '#5BA4CF', price: 100, baseRent: 22, houseCost: 50 },
  { id: 5, name: 'Jail / Visiting', shortName: 'Jail', type: 'jail' },
  { id: 6, name: 'St. Charles Place', shortName: 'St. Charles', type: 'property', group: 'rose', color: '#C0567B', price: 140, baseRent: 30, houseCost: 100 },
  { id: 7, name: 'Chance', shortName: 'Chance', type: 'chance' },
  { id: 8, name: 'States Avenue', shortName: 'States Ave', type: 'property', group: 'rose', color: '#C0567B', price: 160, baseRent: 34, houseCost: 100 },
  { id: 9, name: 'Pennsylvania RR', shortName: 'Penn RR', type: 'railroad', group: 'rr', color: '#64748B', price: 200, baseRent: 50 },
  { id: 10, name: 'Free Parking', shortName: 'Parking', type: 'parking' },
  { id: 11, name: 'Kentucky Avenue', shortName: 'Kentucky', type: 'property', group: 'crimson', color: '#C84B31', price: 220, baseRent: 46, houseCost: 150 },
  { id: 12, name: 'Indiana Avenue', shortName: 'Indiana', type: 'property', group: 'crimson', color: '#C84B31', price: 240, baseRent: 52, houseCost: 150 },
  { id: 13, name: 'Chance', shortName: 'Chance', type: 'chance' },
  { id: 14, name: 'Short Line RR', shortName: 'Short RR', type: 'railroad', group: 'rr', color: '#64748B', price: 200, baseRent: 50 },
  { id: 15, name: 'Go To Jail', shortName: 'To Jail', type: 'gotojail' },
  { id: 16, name: 'Atlantic Avenue', shortName: 'Atlantic', type: 'property', group: 'amber', color: '#D4A359', price: 260, baseRent: 60, houseCost: 150 },
  { id: 17, name: 'Luxury Tax', shortName: 'Tax -$100', type: 'tax' },
  { id: 18, name: 'Park Place', shortName: 'Park Pl.', type: 'property', group: 'navy', color: '#2E5A88', price: 350, baseRent: 85, houseCost: 200 },
  { id: 19, name: 'Boardwalk', shortName: 'Boardwalk', type: 'property', group: 'navy', color: '#2E5A88', price: 400, baseRent: 110, houseCost: 200 },
];

const CHANCE_CARDS = [
  { text: 'Bank dividend pays you $100.', cash: 100 },
  { text: 'Advance to GO and collect $200.', moveTo: 0, cash: 200 },
  { text: 'Parlor tournament prize: collect $150.', cash: 150 },
  { text: 'Estate repairs: pay $75.', cash: -75 },
  { text: 'Speeding fine: pay $50.', cash: -50 },
  { text: 'Advance to Boardwalk!', moveTo: 19, cash: 0 },
];

export function createInitialMonopolyState(): MonopolyState {
  return {
    players: {
      1: { id: 1, name: 'You', position: 0, cash: 1200, inJail: false, jailTurns: 0 },
      2: { id: 2, name: 'Rival', position: 0, cash: 1200, inJail: false, jailTurns: 0 },
    },
    owners: {},
    houses: {},
    turn: 1,
    phase: 'roll',
    lastDice: null,
    lastEvent: 'Roll the dice to start acquiring properties.',
    log: ['Match started with $1,200 bankroll each.'],
    winner: null,
  };
}

export function getMonopolyRent(state: MonopolyState, spaceId: number): number {
  const space = MONOPOLY_SPACES[spaceId];
  const owner = state.owners[spaceId];
  if (!space || !owner || !space.baseRent) return 0;

  if (space.type === 'railroad') {
    const ownedRRs = MONOPOLY_SPACES.filter((s) => s.type === 'railroad' && state.owners[s.id] === owner).length;
    return space.baseRent * ownedRRs;
  }

  const groupSpaces = MONOPOLY_SPACES.filter((s) => s.group && s.group === space.group);
  const hasMonopoly = groupSpaces.every((s) => state.owners[s.id] === owner);
  const h = state.houses[spaceId] ?? 0;
  const mult = hasMonopoly ? 2 : 1;
  return space.baseRent * mult + h * Math.round(space.baseRent * 1.5);
}

export function canBuildHouse(state: MonopolyState, player: MonopolyPlayerId, spaceId: number): boolean {
  const space = MONOPOLY_SPACES[spaceId];
  if (!space || space.type !== 'property' || !space.houseCost) return false;
  if (state.owners[spaceId] !== player) return false;
  if ((state.houses[spaceId] ?? 0) >= 4) return false;
  if (state.players[player].cash < space.houseCost) return false;
  const groupSpaces = MONOPOLY_SPACES.filter((s) => s.group === space.group);
  return groupSpaces.every((s) => state.owners[s.id] === player);
}

export function buildMonopolyHouse(state: MonopolyState, spaceId: number): MonopolyState {
  if (state.winner || !canBuildHouse(state, state.turn, spaceId)) return state;
  const space = MONOPOLY_SPACES[spaceId];
  const cost = space.houseCost!;
  const p = state.players[state.turn];
  const nextHouses = { ...state.houses, [spaceId]: (state.houses[spaceId] ?? 0) + 1 };
  const event = `${p.name} built house #${nextHouses[spaceId]} on ${space.name} (-$${cost})`;
  return {
    ...state,
    players: {
      ...state.players,
      [state.turn]: { ...p, cash: p.cash - cost },
    },
    houses: nextHouses,
    lastEvent: event,
    log: [event, ...state.log].slice(0, 12),
  };
}

export function rollMonopolyDice(state: MonopolyState, forcedDice?: [number, number]): MonopolyState {
  if (state.winner || state.phase !== 'roll') return state;
  const d1 = forcedDice ? forcedDice[0] : Math.floor(Math.random() * 6) + 1;
  const d2 = forcedDice ? forcedDice[1] : Math.floor(Math.random() * 6) + 1;
  const sum = d1 + d2;
  const pId = state.turn;
  const oppId: MonopolyPlayerId = pId === 1 ? 2 : 1;
  const players = { 1: { ...state.players[1] }, 2: { ...state.players[2] } };
  const p = players[pId];

  // Jail handling
  if (p.inJail) {
    if (d1 === d2 || p.jailTurns >= 1) {
      p.inJail = false;
      p.jailTurns = 0;
      if (d1 !== d2) p.cash -= 50;
    } else {
      p.jailTurns += 1;
      const ev = `${p.name} rolled ${d1}+${d2} in Jail — waits a turn.`;
      return {
        ...state,
        players,
        turn: oppId,
        lastDice: [d1, d2],
        lastEvent: ev,
        log: [ev, ...state.log].slice(0, 12),
      };
    }
  }

  let newPos = p.position + sum;
  let passedGo = false;
  if (newPos >= MONOPOLY_SPACES.length) {
    newPos -= MONOPOLY_SPACES.length;
    p.cash += 200;
    passedGo = true;
  }
  p.position = newPos;
  let space = MONOPOLY_SPACES[newPos];
  let event = `${p.name} rolled ${d1}+${d2} → ${space.name}${passedGo ? ' (+$200 GO)' : ''}`;
  let phase: 'roll' | 'decision' = 'roll';
  let nextTurn: MonopolyPlayerId = oppId;

  if (space.type === 'gotojail') {
    p.position = 5;
    p.inJail = true;
    p.jailTurns = 0;
    event = `${p.name} rolled ${d1}+${d2} — Sent straight to Jail!`;
  } else if (space.type === 'tax') {
    p.cash -= 100;
    event = `${p.name} paid $100 Luxury Tax.`;
  } else if (space.type === 'chance') {
    const card = CHANCE_CARDS[(d1 * 3 + d2 + state.log.length) % CHANCE_CARDS.length];
    p.cash += card.cash;
    if (card.moveTo !== undefined) {
      p.position = card.moveTo;
      space = MONOPOLY_SPACES[card.moveTo];
    }
    event = `${p.name} drew Chance: ${card.text}`;
  }

  // Re-evaluate property landing (including after Chance move)
  if (space.type === 'property' || space.type === 'railroad') {
    const owner = state.owners[space.id];
    if (!owner) {
      if (p.cash >= (space.price ?? 0)) {
        phase = 'decision';
        nextTurn = pId;
        event = `${event}. Available to buy for $${space.price}!`;
      } else {
        event = `${event} (insufficient funds to buy).`;
      }
    } else if (owner !== pId) {
      const rent = getMonopolyRent(state, space.id);
      p.cash -= rent;
      players[owner].cash += rent;
      event = `${p.name} landed on ${space.name} and paid $${rent} rent!`;
    }
  }

  let winner: MonopolyPlayerId | null = null;
  if (p.cash < 0) {
    winner = oppId;
    phase = 'roll';
    event = `${p.name} went bankrupt! ${players[oppId].name} wins the board.`;
  }

  return {
    ...state,
    players,
    turn: nextTurn,
    phase,
    lastDice: [d1, d2],
    lastEvent: event,
    log: [event, ...state.log].slice(0, 12),
    winner,
  };
}

export function resolveMonopolyPurchase(state: MonopolyState, buy: boolean): MonopolyState {
  if (state.winner || state.phase !== 'decision') return state;
  const pId = state.turn;
  const oppId: MonopolyPlayerId = pId === 1 ? 2 : 1;
  const players = { 1: { ...state.players[1] }, 2: { ...state.players[2] } };
  const p = players[pId];
  const space = MONOPOLY_SPACES[p.position];
  const owners = { ...state.owners };
  let event = `${p.name} passed on buying ${space.name}.`;

  if (buy && space.price && p.cash >= space.price && !owners[space.id]) {
    p.cash -= space.price;
    owners[space.id] = pId;
    event = `${p.name} purchased ${space.name} for $${space.price}!`;
  }

  return {
    ...state,
    players,
    owners,
    turn: oppId,
    phase: 'roll',
    lastEvent: event,
    log: [event, ...state.log].slice(0, 12),
  };
}

export function stepMonopolyAI(state: MonopolyState): MonopolyState {
  if (state.winner) return state;
  if (state.phase === 'decision') {
    const p = state.players[state.turn];
    const space = MONOPOLY_SPACES[p.position];
    const shouldBuy = Boolean(space.price && p.cash - space.price >= 120);
    return resolveMonopolyPurchase(state, shouldBuy);
  }
  // Build a house if AI owns a set and has surplus cash
  let working = state;
  for (const s of MONOPOLY_SPACES) {
    if (canBuildHouse(working, working.turn, s.id) && working.players[working.turn].cash > 450) {
      working = buildMonopolyHouse(working, s.id);
      break;
    }
  }
  return rollMonopolyDice(working);
}
