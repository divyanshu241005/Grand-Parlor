import { useEffect, useRef, useState } from 'react';
import { Dices, Home, Search, Gavel } from 'lucide-react';
import type { GameBoardProps } from './BoardProps';
import {
  MONOPOLY_SPACES,
  createInitialMonopolyState,
  rollMonopolyDice,
  resolveMonopolyPurchase,
  canBuildHouse,
  buildMonopolyHouse,
  stepMonopolyAI,
  getMonopolyRent,
  type MonopolyState,
} from '../../games/engines/monopoly';
import {
  CLUE_SUSPECTS,
  CLUE_WEAPONS,
  CLUE_ROOMS,
  createInitialClueState,
  makeClueSuggestion,
  makeClueAccusation,
  toggleNotebookEntry,
  stepClueAI,
  type ClueState,
} from '../../games/engines/clue';
import { playCapture, playDiceRoll, playVictory, playWoodClick } from '../../games/sound';

// ============================================================================
// 13. MONOPOLY BOARD (20-Space Parlor Property Ring)
// ============================================================================
// Map space IDs 0..19 around a 6x6 perimeter grid
const PERIMETER_COORDS: [number, number][] = [
  [5, 5], [5, 4], [5, 3], [5, 2], [5, 1], [5, 0], // bottom 0..5 (GO -> Jail)
  [4, 0], [3, 0], [2, 0], [1, 0],                 // left 6..9
  [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], // top 10..15 (Parking -> GoToJail)
  [1, 5], [2, 5], [3, 5], [4, 5],                 // right 16..19
];

export function MonopolyBoard({
  mode,
  playerSlot,
  opponentName,
  remoteState,
  onSyncState,
  onFinish,
  resetKey,
}: GameBoardProps) {
  const [state, setState] = useState<MonopolyState>(createInitialMonopolyState);
  const finishedRef = useRef(false);

  const myId: 1 | 2 = mode === 'offline' ? 1 : playerSlot;
  const isMyTurn = !state.winner && state.turn === myId;

  useEffect(() => {
    setState(createInitialMonopolyState());
    finishedRef.current = false;
  }, [resetKey]);

  useEffect(() => {
    if (mode === 'online' && remoteState) setState(remoteState as MonopolyState);
  }, [mode, remoteState]);

  useEffect(() => {
    if (state.winner && !finishedRef.current) {
      finishedRef.current = true;
      playVictory();
      onFinish(state.winner === myId ? 'win' : 'loss', state.lastEvent);
    }
  }, [state.winner, state.lastEvent, myId, onFinish]);

  useEffect(() => {
    if (mode !== 'offline' || state.winner || state.turn !== 2) return;
    const t = window.setTimeout(() => {
      playDiceRoll();
      setState((prev) => stepMonopolyAI(prev));
    }, 680);
    return () => window.clearTimeout(t);
  }, [mode, state]);

  const currentSpace = MONOPOLY_SPACES[state.players[state.turn].position];
  const buildableSpaces = MONOPOLY_SPACES.filter((s) => canBuildHouse(state, myId, s.id));

  function handleRoll() {
    if (!isMyTurn || state.phase !== 'roll') return;
    playDiceRoll();
    const next = rollMonopolyDice(state);
    setState(next);
    if (mode === 'online') onSyncState(next);
  }

  function handleBuy(buy: boolean) {
    if (!isMyTurn || state.phase !== 'decision') return;
    if (buy) playCapture();
    else playWoodClick();
    const next = resolveMonopolyPurchase(state, buy);
    setState(next);
    if (mode === 'online') onSyncState(next);
  }

  function handleBuild(spaceId: number) {
    if (!isMyTurn) return;
    playCapture();
    const next = buildMonopolyHouse(state, spaceId);
    setState(next);
    if (mode === 'online') onSyncState(next);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8">
        <div className="w-full max-w-[580px] mx-auto aspect-square bg-[#143326] border-4 border-[#5C4430] rounded-2xl p-2 shadow-2xl grid grid-cols-6 grid-rows-6 gap-1 relative">
          {MONOPOLY_SPACES.map((space, idx) => {
            const [r, c] = PERIMETER_COORDS[idx];
            const owner = state.owners[space.id];
            const hCount = state.houses[space.id] ?? 0;
            const p1Here = state.players[1].position === space.id;
            const p2Here = state.players[2].position === space.id;
            return (
              <div
                key={space.id}
                style={{ gridRow: r + 1, gridColumn: c + 1 }}
                className={`rounded-lg bg-[#1D4031] border text-[10px] flex flex-col justify-between overflow-hidden p-1 ${
                  owner === 1
                    ? 'border-[#D4A359]'
                    : owner === 2
                    ? 'border-[#C84B31]'
                    : 'border-[#2D5A45]'
                }`}
              >
                {space.color && (
                  <div className="h-2 -mx-1 -mt-1 mb-0.5" style={{ backgroundColor: space.color }} />
                )}
                <div className="font-semibold text-[#F5F1E8] leading-tight truncate">
                  {space.shortName}
                </div>
                <div className="flex items-center justify-between text-[9px] font-mono text-[#B7D4C3]">
                  <span>{space.price ? `$${space.price}` : ''}</span>
                  {hCount > 0 && <span className="text-[#D4A359]">H{hCount}</span>}
                </div>
                <div className="flex items-center gap-1 min-h-[14px]">
                  {p1Here && <span className="w-3.5 h-3.5 rounded-full bg-[#D4A359] border border-[#16191D]" title="Player 1" />}
                  {p2Here && <span className="w-3.5 h-3.5 rounded-full bg-[#C84B31] border border-white" title="Player 2" />}
                </div>
              </div>
            );
          })}

          {/* Center Tabletop Well */}
          <div className="col-start-2 col-end-6 row-start-2 row-end-6 bg-[#10261D] rounded-xl border border-[#2D5A45] p-3 sm:p-4 flex flex-col justify-between">
            <div>
              <p className="font-display text-lg font-semibold text-[#D4A359]">Grand Monopoly</p>
              <p className="text-xs text-[#E5E0D5] mt-1 leading-relaxed">{state.lastEvent}</p>
            </div>

            {state.lastDice && (
              <div className="flex items-center gap-2 font-mono">
                <span className="w-9 h-9 rounded-lg bg-[#F5F1E8] text-[#16191D] font-bold flex items-center justify-center">
                  {state.lastDice[0]}
                </span>
                <span className="w-9 h-9 rounded-lg bg-[#F5F1E8] text-[#16191D] font-bold flex items-center justify-center">
                  {state.lastDice[1]}
                </span>
              </div>
            )}

            <div className="space-y-2">
              {isMyTurn && state.phase === 'roll' && (
                <button
                  type="button"
                  onClick={handleRoll}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#D4A359] text-[#16191D] font-semibold text-xs sm:text-sm hover:bg-[#E0B572] inline-flex items-center justify-center gap-2"
                >
                  <Dices className="w-4 h-4" />
                  Roll Dice
                </button>
              )}

              {isMyTurn && state.phase === 'decision' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleBuy(true)}
                    className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#3E8E68] text-white font-semibold text-xs hover:bg-[#49A579]"
                  >
                    Buy ${currentSpace.price}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBuy(false)}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-[#1D2127] border border-[#2C333D] text-[#E5E0D5] text-xs"
                  >
                    Pass
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <aside className="lg:col-span-4 bg-[#1D2127] border border-[#2C333D] rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-2 gap-3 font-mono tabular-nums">
          <div className="p-3 rounded-xl bg-[#16191D] border border-[#D4A359]/40">
            <span className="text-xs text-[#D4A359] block">You (Gold)</span>
            <span className="text-xl font-semibold text-[#F5F1E8]">${state.players[1].cash}</span>
          </div>
          <div className="p-3 rounded-xl bg-[#16191D] border border-[#C84B31]/40">
            <span className="text-xs text-[#E07A5F] block">{opponentName}</span>
            <span className="text-xl font-semibold text-[#F5F1E8]">${state.players[2].cash}</span>
          </div>
        </div>

        {isMyTurn && buildableSpaces.length > 0 && (
          <div className="pt-3 border-t border-[#2C333D] space-y-2">
            <p className="text-xs font-medium text-[#D4A359] flex items-center gap-1.5">
              <Home className="w-3.5 h-3.5" />
              Develop Color Set (Build House)
            </p>
            <div className="space-y-1.5">
              {buildableSpaces.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleBuild(s.id)}
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#16191D] border border-[#2C333D] hover:border-[#D4A359] text-xs text-left flex justify-between text-[#F5F1E8]"
                >
                  <span>{s.name}</span>
                  <span className="font-mono text-[#D4A359]">-${s.houseCost}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-[#2C333D]">
          <p className="text-xs font-medium text-[#A8B0BA] mb-2">Owned Deeds & Rent</p>
          <div className="max-h-36 overflow-y-auto space-y-1 text-xs">
            {Object.entries(state.owners).length === 0 ? (
              <p className="text-[#6B7480]">No properties purchased yet.</p>
            ) : (
              Object.entries(state.owners).map(([sid, owner]) => {
                const sp = MONOPOLY_SPACES[Number(sid)];
                return (
                  <div key={sid} className="flex justify-between font-mono text-[#D5CFC2]">
                    <span className={owner === 1 ? 'text-[#D4A359]' : 'text-[#E07A5F]'}>
                      {sp.name}
                    </span>
                    <span>Rent ${getMonopolyRent(state, sp.id)}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}

// ============================================================================
// 14. CLUE (CLUEDO) MANSION DEDUCTION BOARD
// ============================================================================
export function ClueBoard({
  mode,
  playerSlot,
  opponentName,
  remoteState,
  onSyncState,
  onFinish,
  resetKey,
}: GameBoardProps) {
  const [state, setState] = useState<ClueState>(() => createInitialClueState(Date.now()));
  const [suspect, setSuspect] = useState<string>(CLUE_SUSPECTS[0]);
  const [weapon, setWeapon] = useState<string>(CLUE_WEAPONS[0]);
  const [room, setRoom] = useState<string>(CLUE_ROOMS[0]);
  const finishedRef = useRef(false);

  const myId: 1 | 2 = mode === 'offline' ? 1 : playerSlot;
  const isMyTurn = !state.winner && state.turn === myId;

  useEffect(() => {
    setState(createInitialClueState(Date.now() + resetKey * 997));
    finishedRef.current = false;
  }, [resetKey]);

  useEffect(() => {
    if (mode === 'online' && remoteState) setState(remoteState as ClueState);
  }, [mode, remoteState]);

  useEffect(() => {
    if (state.winner && !finishedRef.current) {
      finishedRef.current = true;
      playVictory();
      onFinish(state.winner === myId ? 'win' : 'loss', state.statusText);
    }
  }, [state.winner, state.statusText, myId, onFinish]);

  useEffect(() => {
    if (mode !== 'offline' || state.winner || state.turn !== 2) return;
    const t = window.setTimeout(() => {
      playWoodClick();
      setState((prev) => stepClueAI(prev));
    }, 700);
    return () => window.clearTimeout(t);
  }, [mode, state]);

  function handleSuggest() {
    if (!isMyTurn) return;
    playWoodClick();
    const next = makeClueSuggestion(state, suspect, weapon, room);
    setState(next);
    if (mode === 'online') onSyncState(next);
  }

  function handleAccuse() {
    if (!isMyTurn) return;
    playCapture();
    const next = makeClueAccusation(state, suspect, weapon, room);
    setState(next);
    if (mode === 'online') onSyncState(next);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Mansion Floorplan & Theory Builder */}
      <div className="lg:col-span-7 space-y-5">
        <div className="bg-[#23191B] border border-[#5A3434] rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-semibold text-[#F5F1E8]">Tudor Mansion Rooms</h2>
            <span className="text-xs text-[#C8B2B0]">Tap a room to investigate</span>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {CLUE_ROOMS.map((rm) => {
              const selectedRoom = room === rm;
              const p1In = state.positions[1] === rm;
              const p2In = state.positions[2] === rm;
              const eliminated = state.seenBy[myId].includes(rm);
              return (
                <button
                  key={rm}
                  type="button"
                  onClick={() => setRoom(rm)}
                  className={`min-h-[76px] p-3 rounded-xl border text-left flex flex-col justify-between transition-colors ${
                    selectedRoom
                      ? 'bg-[#3D2527] border-[#D4A359]'
                      : 'bg-[#1A1315] border-[#3C2729] hover:border-[#C96A5B]'
                  }`}
                >
                  <span className={`text-xs font-semibold ${eliminated ? 'line-through text-[#8D96A3]' : 'text-[#F5F1E8]'}`}>
                    {rm}
                  </span>
                  <div className="flex items-center gap-1.5 text-[10px] font-mono">
                    {p1In && <span className="text-[#D4A359]">● You</span>}
                    {p2In && <span className="text-[#6BA3BE]">● {opponentName.slice(0, 6)}</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-[#1D2127] border border-[#2C333D] rounded-2xl p-5 space-y-4">
          <p className="text-sm text-[#F5F1E8] font-medium">{state.statusText}</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="clue-suspect" className="block text-xs text-[#A8B0BA] mb-1">Suspect</label>
              <select
                id="clue-suspect"
                value={suspect}
                onChange={(e) => setSuspect(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#16191D] border border-[#2C333D] text-sm text-[#F5F1E8]"
              >
                {CLUE_SUSPECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="clue-weapon" className="block text-xs text-[#A8B0BA] mb-1">Weapon</label>
              <select
                id="clue-weapon"
                value={weapon}
                onChange={(e) => setWeapon(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#16191D] border border-[#2C333D] text-sm text-[#F5F1E8]"
              >
                {CLUE_WEAPONS.map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="clue-room" className="block text-xs text-[#A8B0BA] mb-1">Room</label>
              <select
                id="clue-room"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#16191D] border border-[#2C333D] text-sm text-[#F5F1E8]"
              >
                {CLUE_ROOMS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={!isMyTurn}
              onClick={handleSuggest}
              className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#D4A359] text-[#16191D] font-semibold text-sm hover:bg-[#E0B572] disabled:opacity-45 inline-flex items-center justify-center gap-2"
            >
              <Search className="w-4 h-4" />
              Test Suggestion
            </button>
            <button
              type="button"
              disabled={!isMyTurn}
              onClick={handleAccuse}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#8C2F2B] text-[#F5F1E8] font-semibold text-sm hover:bg-[#A63A35] disabled:opacity-45 inline-flex items-center justify-center gap-2"
            >
              <Gavel className="w-4 h-4" />
              Final Accusation
            </button>
          </div>
        </div>
      </div>

      {/* Detective Notebook & Your Dealt Evidence */}
      <aside className="lg:col-span-5 bg-[#1D2127] border border-[#2C333D] rounded-2xl p-5 space-y-4">
        <div>
          <h3 className="font-display text-base font-semibold text-[#F5F1E8]">
            Detective Notebook
          </h3>
          <p className="text-xs text-[#8D96A3] mt-0.5">
            Your dealt cards and refutations are automatically crossed out. Tap any clue to mark notes.
          </p>
        </div>

        <div className="space-y-3 text-xs">
          {[
            { label: 'Suspects', items: CLUE_SUSPECTS },
            { label: 'Weapons', items: CLUE_WEAPONS },
            { label: 'Rooms', items: CLUE_ROOMS },
          ].map((group) => (
            <div key={group.label}>
              <p className="text-[#D4A359] font-medium mb-1.5">{group.label}</p>
              <div className="grid grid-cols-2 gap-1.5">
                {group.items.map((item) => {
                  const known = state.seenBy[myId].includes(item);
                  const note = known ? 'eliminated' : state.notebookNotes[item] ?? 'none';
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => !known && setState((s) => toggleNotebookEntry(s, item))}
                      className={`px-2.5 py-1.5 rounded-lg border text-left truncate transition-colors ${
                        note === 'eliminated'
                          ? 'bg-[#16191D] border-[#262C34] text-[#6B7480] line-through'
                          : note === 'maybe'
                          ? 'bg-[#2C2518] border-[#D4A359] text-[#F5F1E8]'
                          : 'bg-[#16191D] border-[#2C333D] text-[#E5E0D5]'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {state.history.length > 0 && (
          <div className="pt-3 border-t border-[#2C333D] space-y-1.5 max-h-36 overflow-y-auto text-xs text-[#A8B0BA]">
            {state.history.map((h, i) => (
              <p key={i}>
                <span className="text-[#F5F1E8]">{h.by === myId ? 'You' : opponentName}</span>: {h.suspect}, {h.weapon}, {h.room} —{' '}
                {h.refutedBy
                  ? h.by === myId
                    ? `Revealed "${h.revealedCard}"`
                    : 'Refuted'
                  : 'Unrefuted!'}
              </p>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
