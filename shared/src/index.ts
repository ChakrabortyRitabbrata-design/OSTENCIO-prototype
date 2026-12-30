import contracts from '../schemas/contracts.json' with { type: 'json' };

export const PROTOCOL_VERSION = contracts.protocolVersion;
export const APP_VERSION = contracts.appVersion;

export const API_BIND_HOST = contracts.api.bindHost;
export const API_HEALTH_PATH = contracts.api.healthPath;

export const WS_EVENTS_PATH = contracts.ws.eventsPath;
export const WS_HOST_PATH = contracts.ws.hostPath;
export const WS_AUTH_TYPE = contracts.ws.authType;

export const PIPE_MAX_MESSAGE_BYTES = contracts.pipe.maxMessageBytes;

export const ERROR_HTTP_STATUS = contracts.errorCodes;
export type ErrorCode = keyof typeof ERROR_HTTP_STATUS;

export type WallpaperType = 'video' | 'image' | 'gif' | 'web';
export type WallpaperStatus = 'ready' | 'missing' | 'error';
export type ScalingMode = 'fit' | 'fill' | 'stretch' | 'center';
export type PlaybackState = 'stopped' | 'loading' | 'playing' | 'paused' | 'error';
export type PauseReason = 'user' | 'fullscreen' | 'locked' | 'battery';
export type ThemePreference = 'system' | 'dark' | 'light';

export interface ApiErrorBody {
  code: ErrorCode;
  message: string;
  details: Record<string, unknown>;
}

export interface ApiErrorResponse {
  error: ApiErrorBody;
}

export interface HealthResponse {
  status: 'ok';
  version: string;
  protocol_version: number;
}

export interface Wallpaper {
  id: string;
  name: string;
  type: WallpaperType;
  width: number | null;
  height: number | null;
  fps: number | null;
  codec: string | null;
  duration_ms: number | null;
  has_audio: boolean;
  status: WallpaperStatus;
}

export interface ActiveAssignment {
  monitor_id: string;
  wallpaper_id: string;
  scaling: ScalingMode;
}

export interface RuntimeStatus {
  state: PlaybackState;
  pause_reasons: PauseReason[];
  muted: boolean;
  volume: number;
  active: ActiveAssignment[];
  error: ApiErrorBody | null;
}

export interface MonitorInfo {
  id: string;
  device_key: string;
  name: string | null;
  x: number;
  y: number;
  width: number;
  height: number;
  scale: number;
  refresh_hz: number | null;
  is_primary: boolean;
}

export interface AppSettings {
  theme: ThemePreference;
  start_with_windows: boolean;
  close_to_tray: boolean;
  restore_last: boolean;
  volume: number;
  muted: boolean;
  default_scaling: ScalingMode;
  pause_on_fullscreen: boolean;
}

export const SETTINGS_DEFAULTS: Readonly<AppSettings> = {
  theme: contracts.settingsDefaults.theme as ThemePreference,
  start_with_windows: contracts.settingsDefaults.start_with_windows,
  close_to_tray: contracts.settingsDefaults.close_to_tray,
  restore_last: contracts.settingsDefaults.restore_last,
  volume: contracts.settingsDefaults.volume,
  muted: contracts.settingsDefaults.muted,
  default_scaling: contracts.settingsDefaults.default_scaling as ScalingMode,
  pause_on_fullscreen: contracts.settingsDefaults.pause_on_fullscreen,
};

export interface WsEnvelope<TType extends string = string, TData = Record<string, unknown>> {
  v: number;
  type: TType;
  id: string;
  data: TData;
}

export interface WsAuthMessage {
  type: 'auth';
  data: {
    token: string;
  };
}

export type WsEventType =
  'state.changed' | 'library.changed' | 'import.progress' | 'monitors.changed' | 'error';

export type WsHostServerType =
  | 'player.load'
  | 'player.show'
  | 'player.pause'
  | 'player.resume'
  | 'player.audio'
  | 'player.scaling'
  | 'player.destroy';

export type WsHostClientType = 'player.ready' | 'player.ack' | 'player.failed' | 'player.crashed';

export type PipeRequestType =
  'hello' | 'get_layout' | 'list_monitors' | 'attach' | 'reposition' | 'detach' | 'restore_desktop';

export type PipeEventType =
  | 'explorer_restarted'
  | 'display_changed'
  | 'fullscreen_changed'
  | 'session_locked'
  | 'session_unlocked'
  | 'resumed';

export interface PipeMessage<TType extends string = string, TData = Record<string, unknown>> {
  v: number;
  type: TType;
  id: string;
  data: TData;
}

export interface BackendConnectionStatus {
  state: 'starting' | 'connected' | 'error' | 'stopped';
  port: number | null;
  version: string | null;
  protocolVersion: number | null;
  errorMessage: string | null;
}
