export type GameState = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';
export const PALETTE = {
  bgDeep: 0x111318, panel: 0x191d26, accent: 0x34d399, accentLight: 0xa7f3d0,
  textPrimary: '#f8fafc', textSecondary: '#94a3b8', textMuted: '#64748b', accentCss: '#34d399',
} as const;
export const GAME_CONSTANTS = {
  GAME_ID: 'GAME-004', TITLE: 'ECHO RUNNER', STORAGE_KEY: 'echo_runner_v1',
  FONT_FAMILY: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif",
  MONO_FAMILY: "'SF Mono', 'Fira Code', Consolas, monospace",
} as const;
export const SCENES = { BOOT: 'BootScene', PRELOAD: 'PreloadScene', MENU: 'MenuScene', GAME: 'GameScene', PAUSE: 'PauseScene', GAME_OVER: 'GameOverScene' } as const;
