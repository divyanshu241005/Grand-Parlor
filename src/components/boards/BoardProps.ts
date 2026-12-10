export interface GameBoardProps {
  mode: 'offline' | 'online';
  playerSlot: 1 | 2;
  playerName: string;
  opponentName: string;
  remoteState: unknown;
  onSyncState: (state: unknown) => void;
  onFinish: (outcome: 'win' | 'loss' | 'draw', summary: string) => void;
  resetKey: number;
}
