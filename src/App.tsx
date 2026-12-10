import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Gamepad2,
  Globe2,
  Layers,
  User,
  Cpu,
  Search,
  ChevronRight,
} from 'lucide-react';
import {
  GAME_CATALOG,
  GAME_BY_ID,
  CATEGORY_LABELS,
  type GameCategory,
  type GameId,
} from './games/catalog';
import { useMultiplayer, type OnlineMatchSession } from './hooks/useMultiplayer';
import {
  recordMatchResult,
  updateAccountProfile,
  type UserProfile,
} from './services/api';
import { GameThumbnail } from './components/GameThumbnails';
import { GameArena } from './components/GameArena';
import { OnlineLobby } from './components/OnlineLobby';
import { EmblemStudio } from './components/EmblemStudio';
import { AccountPanel } from './components/AccountPanel';

type NavTab = 'games' | 'online' | 'studio' | 'account';

interface LocalStats {
  played: number;
  wins: number;
}

const HERO_IMG = '/src/assets/images/parlor_hero_tabletop_1796944927049.jpg';
const STRATEGY_IMG = '/src/assets/images/strategy_board_craft_1796944927698.jpg';
const DICE_IMG = '/src/assets/images/dice_parlor_classic_1796944928713.jpg';

const LOCAL_STATS_KEY = 'grand_parlor_local_stats_v1';
const LOCAL_EMBLEM_KEY = 'grand_parlor_local_emblem_v1';

function loadLocalStats(): LocalStats {
  try {
    const raw = window.localStorage.getItem(LOCAL_STATS_KEY);
    if (!raw) return { played: 0, wins: 0 };
    const parsed = JSON.parse(raw);
    return {
      played: Number(parsed.played) || 0,
      wins: Number(parsed.wins) || 0,
    };
  } catch {
    return { played: 0, wins: 0 };
  }
}

export default function App() {
  const [tab, setTab] = useState<NavTab>('games');
  const [category, setCategory] = useState<GameCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Auth state: Bearer token held strictly in React memory (never localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);

  const [localStats, setLocalStats] = useState<LocalStats>(() =>
    typeof window !== 'undefined' ? loadLocalStats() : { played: 0, wins: 0 }
  );
  const [equippedEmblemSvg, setEquippedEmblemSvg] = useState<string | null>(() => {
    try {
      return typeof window !== 'undefined' ? window.localStorage.getItem(LOCAL_EMBLEM_KEY) : null;
    } catch {
      return null;
    }
  });

  // Active table state
  const [activeGame, setActiveGame] = useState<{
    gameId: GameId;
    mode: 'offline' | 'online';
    slot: 1 | 2;
    opponentName: string;
  } | null>(null);
  const [remoteState, setRemoteState] = useState<unknown>(null);

  const playerName = user?.displayName ?? 'Guest Player';

  const handleMatchFound = useCallback((session: OnlineMatchSession) => {
    setRemoteState(null);
    setActiveGame({
      gameId: session.gameId,
      mode: 'online',
      slot: session.slot,
      opponentName: session.opponentName,
    });
  }, []);

  const handleRemoteState = useCallback(
    (payload: { roomId: string; gameId: GameId; state: unknown }) => {
      setRemoteState(payload.state);
    },
    []
  );

  const multiplayer = useMultiplayer(playerName, handleMatchFound, handleRemoteState);

  // Handle ?autostart=1 or ?game=<id> query parameters
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedGame = params.get('game') as GameId | null;
    const autostart = params.get('autostart') === '1';
    if (requestedGame && GAME_BY_ID[requestedGame]) {
      setActiveGame({
        gameId: requestedGame,
        mode: 'offline',
        slot: 1,
        opponentName: 'Computer AI',
      });
    } else if (autostart) {
      setActiveGame({
        gameId: 'chess',
        mode: 'offline',
        slot: 1,
        opponentName: 'Computer AI',
      });
    }
  }, []);

  useEffect(() => {
    if (!activeGame) {
      document.body.dataset.state = 'title';
    }
  }, [activeGame]);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GAME_CATALOG.filter((g) => {
      const catOk = category === 'all' || g.category === category;
      const qOk = !q || g.name.toLowerCase().includes(q) || g.subtitle.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [category, searchQuery]);

  const startOfflineGame = useCallback(
    (gameId: GameId) => {
      if (multiplayer.activeMatch) multiplayer.leaveMatch();
      if (multiplayer.queuedGame) multiplayer.leaveQueue();
      setRemoteState(null);
      setActiveGame({
        gameId,
        mode: 'offline',
        slot: 1,
        opponentName: 'Computer AI',
      });
    },
    [multiplayer]
  );

  const queueOnlineGame = useCallback(
    (gameId: GameId) => {
      setActiveGame(null);
      setTab('online');
      multiplayer.joinQueue(gameId);
    },
    [multiplayer]
  );

  const handleMatchRecorded = useCallback(
    (gameId: GameId, outcome: 'win' | 'loss' | 'draw') => {
      setLocalStats((prev) => {
        const next = {
          played: prev.played + 1,
          wins: prev.wins + (outcome === 'win' ? 1 : 0),
        };
        try {
          window.localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota
        }
        return next;
      });
      if (authToken) {
        recordMatchResult(authToken, gameId, outcome)
          .then(({ user: updated }) => setUser(updated))
          .catch(() => {});
      }
    },
    [authToken]
  );

  const handleEquipEmblem = useCallback(
    (svg: string) => {
      setEquippedEmblemSvg(svg);
      try {
        window.localStorage.setItem(LOCAL_EMBLEM_KEY, svg);
      } catch {
        // ignore storage quota
      }
      if (authToken) {
        updateAccountProfile(authToken, { equippedEmblemSvg: svg })
          .then(({ user: updated }) => setUser(updated))
          .catch(() => {});
      }
    },
    [authToken]
  );

  // Full-focus Game Arena view when playing any of the 14 games
  if (activeGame) {
    return (
      <GameArena
        gameId={activeGame.gameId}
        mode={activeGame.mode}
        playerSlot={activeGame.slot}
        playerName={playerName}
        opponentName={activeGame.opponentName}
        opponentLeftMessage={multiplayer.activeMatch?.opponentLeftMessage}
        remoteState={remoteState}
        onSyncState={(st) => multiplayer.syncMatchState(st)}
        onSwitchToOnline={() => {
          const gid = activeGame.gameId;
          setActiveGame(null);
          setTab('online');
          multiplayer.joinQueue(gid);
        }}
        onSwitchToOffline={() => startOfflineGame(activeGame.gameId)}
        onExit={() => {
          if (multiplayer.activeMatch) multiplayer.leaveMatch();
          setActiveGame(null);
        }}
        onMatchRecorded={handleMatchRecorded}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#16191D] text-[#F5F1E8] flex flex-col">
      {/* Top Bar: strict 3-zone contract on desktop, compact 52px app bar on mobile */}
      <header className="sticky top-0 z-30 h-[52px] md:h-16 bg-[#16191D]/95 backdrop-blur-md border-b border-[#252B33]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setTab('games');
            }}
            className="font-display text-lg md:text-xl font-semibold tracking-tight text-[#F5F1E8] whitespace-nowrap shrink-0"
          >
            Grand Parlor
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A8B0BA]"
          >
            {(
              [
                { id: 'games', label: 'Games' },
                { id: 'online', label: 'Online Lobby' },
                { id: 'studio', label: 'Crest Studio' },
                { id: 'account', label: 'Account' },
              ] as { id: NavTab; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  tab === item.id
                    ? 'border-[#D4A359] text-[#F5F1E8]'
                    : 'border-transparent hover:text-[#F5F1E8]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => startOfflineGame('chess')}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#D4A359] text-[#16191D] text-xs font-semibold hover:bg-[#E0B572] transition-colors whitespace-nowrap shrink-0"
            >
              Quick Play
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main id="top" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-12">
        {tab === 'games' && (
          <div className="space-y-10">
            {/* Editorial Tabletop Hero Banner */}
            <section className="relative rounded-3xl overflow-hidden border border-[#2C333D] bg-[#1A1E23] min-h-[300px] md:min-h-[360px] flex items-center">
              <img
                src={HERO_IMG}
                alt="Walnut and ivory chess board beside emerald felt backgammon table"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-right"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[#16191D]/82 md:bg-transparent md:bg-gradient-to-r md:from-[#16191D] md:via-[#16191D]/90 md:to-[#16191D]/25"
              />
              <div className="relative z-10 max-w-xl p-6 sm:p-10 space-y-5">
                <p className="text-xs text-[#D4A359] font-medium">
                  Android · iOS · Desktop Tabletop Suite
                </p>
                <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#F5F1E8] leading-[1.1] tracking-tight text-balance">
                  Fourteen classic board games in one parlor
                </h1>
                <p className="text-sm sm:text-base text-[#C5CCD6] leading-relaxed">
                  Play Chess, Sudoku, Monopoly, Clue, Ludo, Backgammon, Checkers, and seven more timeless tabletop classics offline against computer AI or online against random players.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    data-start="true"
                    onClick={() => startOfflineGame('chess')}
                    className="min-h-[48px] px-6 py-3 rounded-xl bg-[#D4A359] text-[#16191D] text-sm font-semibold hover:bg-[#E0B572] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <Cpu className="w-4 h-4" />
                    Play Offline vs Computer
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('online')}
                    className="min-h-[48px] px-5 py-3 rounded-xl bg-[#1D2127]/90 border border-[#363E4A] text-[#F5F1E8] text-sm font-medium hover:border-[#D4A359] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <Globe2 className="w-4 h-4 text-[#D4A359]" />
                    Find Random Opponent
                  </button>
                </div>
                <div className="pt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A8B0BA] font-mono tabular-nums">
                  <span>14 games</span>
                  <span aria-hidden="true" className="text-[#6B7480]">·</span>
                  <span>{multiplayer.stats.onlinePlayers} online</span>
                  <span aria-hidden="true" className="text-[#6B7480]">·</span>
                  <span>
                    {user ? `${user.stats.wins} wins` : `${localStats.wins} local wins`}
                  </span>
                </div>
              </div>
            </section>

            {/* Filter Toolbar + All 14 Games Vault */}
            <section aria-labelledby="vault-heading" className="space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h2 id="vault-heading" className="font-display text-2xl sm:text-3xl font-semibold text-[#F5F1E8]">
                    The Complete 14-Game Vault
                  </h2>
                  <p className="text-sm text-[#A8B0BA] mt-1">
                    Every title supports instant offline computer matches and live online matchmaking.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#8D96A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <label htmlFor="vault-search" className="sr-only">Search 14 games</label>
                    <input
                      id="vault-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search games..."
                      className="w-full sm:w-52 min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl bg-[#1D2127] border border-[#2C333D] text-sm text-[#F5F1E8] placeholder:text-[#6B7480] focus:outline-none focus:border-[#D4A359]"
                    />
                  </div>

                  <div
                    role="tablist"
                    aria-label="Filter games by category"
                    className="flex flex-wrap items-center gap-1 p-1 bg-[#1D2127] border border-[#2C333D] rounded-xl"
                  >
                    {(Object.keys(CATEGORY_LABELS) as GameCategory[]).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={category === cat}
                        onClick={() => setCategory(cat)}
                        className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          category === cat
                            ? 'bg-[#D4A359] text-[#16191D] font-semibold'
                            : 'text-[#A8B0BA] hover:text-[#F5F1E8]'
                        }`}
                      >
                        {CATEGORY_LABELS[cat]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {filteredGames.length === 0 ? (
                <div className="bg-[#1D2127] border border-[#2C333D] rounded-2xl p-10 text-center">
                  <p className="text-base font-medium text-[#F5F1E8]">No games match &ldquo;{searchQuery}&rdquo;.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setCategory('all');
                    }}
                    className="mt-3 px-4 py-2 rounded-xl bg-[#D4A359] text-[#16191D] text-xs font-semibold"
                  >
                    Show All 14 Games
                  </button>
                </div>
              ) : (
                <div
                  data-testid="game-vault-grid"
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                >
                  {filteredGames.map((game) => (
                    <article
                      key={game.id}
                      className="bg-[#1D2127] border border-[#2C333D] hover:border-[#495362] rounded-2xl overflow-hidden flex flex-col justify-between transition-colors"
                    >
                      <div>
                        <div className="aspect-[16/10] w-full bg-[#13161A] border-b border-[#252B33] overflow-hidden">
                          <GameThumbnail gameId={game.id} />
                        </div>
                        <div className="p-4">
                          <h3 className="font-display text-lg font-semibold text-[#F5F1E8] leading-snug">
                            {game.name}
                          </h3>
                          <div className="mt-1 flex items-center gap-1.5 text-xs text-[#8D96A3]">
                            <span>{game.difficulty}</span>
                            <span aria-hidden="true">·</span>
                            <span>{game.players}</span>
                            <span aria-hidden="true">·</span>
                            <span>{game.duration}</span>
                          </div>
                          <p className="mt-2.5 text-xs text-[#B5BDC8] leading-relaxed">
                            {game.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="px-4 pb-4 pt-1 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startOfflineGame(game.id)}
                          aria-label={`Play ${game.name} offline vs Computer`}
                          className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-[#D4A359] text-[#16191D] text-xs font-semibold hover:bg-[#E0B572] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          <Cpu className="w-3.5 h-3.5" />
                          Offline AI
                        </button>
                        <button
                          type="button"
                          onClick={() => queueOnlineGame(game.id)}
                          aria-label={`Play ${game.name} online against random opponent`}
                          className="min-h-[42px] px-3 py-2 rounded-xl border border-[#2C333D] bg-[#16191D] hover:border-[#D4A359] text-xs font-medium text-[#E5E0D5] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          <Globe2 className="w-3.5 h-3.5 text-[#D4A359]" />
                          Online
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Curated Parlor Highlights (2-Column Editorial Split) */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              <div className="bg-[#1D2127] border border-[#2C333D] rounded-2xl overflow-hidden flex flex-col">
                <div className="h-48 w-full bg-[#13161A] overflow-hidden">
                  <img
                    src={STRATEGY_IMG}
                    alt="Handcrafted wooden chess knights and reversi discs on walnut board"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#D4A359]">Master Classics</p>
                    <h3 className="mt-1 font-display text-xl font-semibold text-[#F5F1E8]">
                      Custom Editable Layer Crests
                    </h3>
                    <p className="mt-2 text-sm text-[#A8B0BA]">
                      Design your club avatar with toggleable SVG layers, live editable banner titles, color themes, and Nano Banana 3 layered SVG generation.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('studio')}
                    className="self-start min-h-[44px] px-4 py-2 rounded-xl border border-[#2C333D] bg-[#16191D] hover:border-[#D4A359] text-xs font-semibold text-[#F5F1E8] inline-flex items-center gap-1.5"
                  >
                    Open Crest Studio
                    <ChevronRight className="w-4 h-4 text-[#D4A359]" />
                  </button>
                </div>
              </div>

              <div className="bg-[#1D2127] border border-[#2C333D] rounded-2xl overflow-hidden flex flex-col">
                <div className="h-48 w-full bg-[#13161A] overflow-hidden">
                  <img
                    src={DICE_IMG}
                    alt="Vintage bone dice, colorful wooden ludo pawns, and brass compass on green felt"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#D4A359]">Account Control</p>
                    <h3 className="mt-1 font-display text-xl font-semibold text-[#F5F1E8]">
                      Sign in with Gmail, Instagram, Facebook, or Email
                    </h3>
                    <p className="mt-2 text-sm text-[#A8B0BA]">
                      Link multiple social or email IDs to track wins across all 14 tabletop boards, and delete your account permanently whenever you choose.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('account')}
                    className="self-start min-h-[44px] px-4 py-2 rounded-xl border border-[#2C333D] bg-[#16191D] hover:border-[#D4A359] text-xs font-semibold text-[#F5F1E8] inline-flex items-center gap-1.5"
                  >
                    Manage Player Account
                    <ChevronRight className="w-4 h-4 text-[#D4A359]" />
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {tab === 'online' && (
          <OnlineLobby
            connected={multiplayer.connected}
            stats={multiplayer.stats}
            queuedGame={multiplayer.queuedGame}
            playerName={playerName}
            onJoinQueue={multiplayer.joinQueue}
            onLeaveQueue={multiplayer.leaveQueue}
            onPlayOffline={startOfflineGame}
          />
        )}

        {tab === 'studio' && (
          <EmblemStudio
            equippedSvg={user?.equippedEmblemSvg ?? equippedEmblemSvg}
            onEquipEmblem={handleEquipEmblem}
          />
        )}

        {tab === 'account' && (
          <AccountPanel
            user={user}
            token={authToken}
            equippedEmblemSvg={equippedEmblemSvg}
            onAuthChange={(tok, nextUser) => {
              setAuthToken(tok);
              setUser(nextUser);
              if (!nextUser) {
                setEquippedEmblemSvg(null);
                try {
                  window.localStorage.removeItem(LOCAL_EMBLEM_KEY);
                } catch {
                  // ignore
                }
              }
            }}
            onOpenStudio={() => setTab('studio')}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (iOS & Android thumb-zone navigation, <= 15% sticky total with header) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#16191D]/95 backdrop-blur-md border-t border-[#252B33] pb-safe"
      >
        <div className="grid grid-cols-4 h-[60px] items-center">
          {(
            [
              { id: 'games', label: 'Games', Icon: Gamepad2 },
              { id: 'online', label: 'Online', Icon: Globe2 },
              { id: 'studio', label: 'Studio', Icon: Layers },
              { id: 'account', label: 'Account', Icon: User },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-[#D4A359]' : 'text-[#8D96A3]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium tracking-tight">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
